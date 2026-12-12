#!/usr/bin/env python3
"""Offline coordinate safety characterization; no ADB calls.
Pass exact check_p02_android_review.py and check_menu_render.py paths to run.
"""
import ast
import hashlib
import re
import sys
import types
import xml.etree.ElementTree as ET
from pathlib import Path


def blob(data):
    return hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()


def functions(source, names):
    tree = ast.parse(source)
    return '\n\n'.join(ast.get_source_segment(source, n) for n in tree.body
                       if isinstance(n, ast.FunctionDef) and n.name in names)


def run(p02, common):
    bounds_src = functions(common, {'require', 'bounds', 'contains', 'find_button'})
    p02_src = functions(p02, {'matching', 'button', 'locate', 'press', 'enter'})
    old = '            return menu.bounds(node)'
    tail = '    raise AssertionError(name+": "+str(last))'
    new = '            box = menu.bounds(node)'
    guard = ('        else:\n'
             '            menu.require(menu.contains((0, 0, *screen.size), box), "Target outside verified display")\n'
             '            return box\n')
    assert p02_src.count(old) == p02_src.count(tail) == 1
    corrected = p02_src.replace(old, new).replace(tail, guard+tail)
    cases = [('button inside', 'button', '[10,10][80,80]', True),
             ('button right overflow', 'button', '[1070,20][1200,90]', False),
             ('button bottom overflow', 'button', '[10,2330][80,2400]', False),
             ('button wholly outside', 'button', '[1100,20][1200,90]', False),
             ('edit inside', 'edit', '[20,40][100,90]', True),
             ('edit outside', 'edit', '[10,2400][80,2500]', False),
             ('empty bounds', 'button', '[10,10][10,80]', False),
             ('exact edge', 'button', '[1000,2300][1080,2340]', True)]
    for label, body in [('original', p02_src), ('proposed', corrected)]:
        passed = 0
        for case, kind, rect, allowed in cases:
            taps = []; commands = []; swipes = []
            common_ns = {'re': re, 'PACKAGE': 'com.godseed.p02review'}
            exec(bounds_src, common_ns)
            menu = types.SimpleNamespace(**{k: common_ns[k] for k in ['require','bounds','contains','find_button']}, tap=taps.append, adb=lambda *a: commands.append(a))
            root = ET.Element('hierarchy')
            ET.SubElement(root, 'node', {'package': common_ns['PACKAGE'], 'text': 'target', 'class': 'android.widget.Button' if kind=='button' else 'android.widget.EditText', 'enabled':'true', 'clickable':'true', 'bounds':rect})
            scope = {'menu':menu, 'PACKAGE':common_ns['PACKAGE'], 'capture':lambda *a: (root, types.SimpleNamespace(size=(1080,2340))), 'time': types.SimpleNamespace(sleep=lambda *a: None), 'swipe':lambda:swipes.append(True)}
            exec(body,scope)
            try:
                if kind=='button': scope['press'](None,'fixture','target',scrolling=case!='empty bounds')
                else: scope['enter'](None,'fixture','target','fixture')
                accepted = True
            except AssertionError:
                accepted = False
            ok = accepted == allowed and bool(taps) == allowed and (kind!='edit' or bool(commands)==allowed) and not swipes
            passed += ok
            print(label, case, 'PASS' if ok else 'FAIL', 'taps', len(taps), 'commands', len(commands), 'swipes', len(swipes))
        print(label, f'{passed}/{len(cases)}')
        assert passed == (8 if label=='proposed' else 4)


if __name__ == '__main__':
    p, c = [Path(s).read_bytes() for s in sys.argv[1:]]
    assert blob(p) == '4b232b4ff93c97c26aa6c8df8789e3df110aee3a'
    assert blob(c) == 'e730d1b7a678f45b0f5d31d74e75202b89118c8a'
    run(p.decode(), c.decode())
