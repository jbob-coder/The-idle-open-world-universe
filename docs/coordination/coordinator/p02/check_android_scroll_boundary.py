#!/usr/bin/env python3
"""Compare actual P02 capture/locate/swipe source with a fail-closed retry.
No ADB or device interaction; XML, screen and sleep ports are injected.
Run: python3 check_android_scroll_boundary.py <exact P02 script or excerpt>
"""
import ast
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from types import SimpleNamespace

PACKAGE = 'com.godseed.p02review'
NAMES = ('capture', 'swipe', 'locate')
OLD = '        try:\n            tree, screen = capture(out, name)\n'
NEW = '        tree, screen = capture(out, name)\n        try:\n'


def run(source):
    functions = {n.name: ast.get_source_segment(source, n)
                 for n in ast.parse(source).body if isinstance(n, ast.FunctionDef)}
    body = '\n\n'.join(functions[n] for n in NAMES)
    assert body.count(OLD) == 1, 'reviewed retry source changed'
    def require(ok, message):
        if not ok:
            raise AssertionError(message)
    def matching(tree, label):
        return [n for n in tree.iter('node') if n.get('package') == PACKAGE and n.get('text') == label]
    def button(tree, label):
        nodes = matching(tree, label)
        require(len(nodes) == 1, 'missing or ambiguous button')
        return nodes[0]
    def frame(kind):
        tree = ET.Element('hierarchy')
        ET.SubElement(tree, 'node', package='foreign.app' if kind == 'foreign' else PACKAGE,
                      text='Target' if kind == 'target' else 'Other')
        return tree, SimpleNamespace(size=(720, 1280) if kind == 'geometry' else (1080, 2340))
    def execute(code, frames, scrolling=True):
        calls = []; captures = []
        def capture_port(*args):
            idx = min(len(captures), len(frames)-1)
            state = frames[idx]; captures.append(state)
            return frame(state)
        def adb(*args):
            calls.append(args)
        menu = SimpleNamespace(capture=capture_port, require=require,
                               bounds=lambda node: (10, 20, 30, 40), adb=adb)
        ns = dict(menu=menu, PACKAGE=PACKAGE, time=SimpleNamespace(sleep=lambda _: None),
                  matching=matching, button=button)
        exec(compile(code, '<pinned QA functions>', 'exec'), ns)
        error = None; result = None
        try:
            result = ns['locate'](None, 'fixture', 'Target', scrolling=scrolling)
        except AssertionError as exc:
            error = str(exc)
        return SimpleNamespace(calls=calls, captures=captures, result=result, error=error)
    cases = [
        ('foreign foreground, no input', ['foreign'], True, lambda x: not x.calls and bool(x.error)),
        ('wrong geometry, no input', ['geometry'], True, lambda x: not x.calls and bool(x.error)),
        ('target loss then foreign, no input', ['missing','foreign'], True, lambda x: not x.calls and bool(x.error)),
        ('target loss then geometry, no input', ['missing','geometry'], True, lambda x: not x.calls and bool(x.error)),
        ('valid target found immediately', ['target'], True, lambda x: x.result == (10,20,30,40) and not x.calls),
        ('valid scrolling retry still works', ['missing','missing','target'], True, lambda x: x.result == (10,20,30,40) and len(x.calls)==1),
        ('non-scrolling missing target stays input-free', ['missing'], False, lambda x: not x.calls and bool(x.error)),
        ('valid missing target bounded at twelve attempts', ['missing'], True, lambda x: len(x.captures)==12 and bool(x.error)),
    ]
    totals = {}
    for name, code in [('original',body),('corrected',body.replace(OLD,NEW))]:
        passed = 0
        for label, frames, scroll, predicate in cases:
            result = execute(code, frames, scroll)
            ok = predicate(result); passed += ok
            print(f'{name}: {"PASS" if ok else "FAIL"} {label}; swipes={len(result.calls)}, captures={len(result.captures)}')
        totals[name] = passed
        print(f'{name}: {passed}/{len(cases)}')
    assert totals == {'original':4, 'corrected':8}, totals

if __name__ == '__main__':
    run(Path(sys.argv[1]).read_text())
