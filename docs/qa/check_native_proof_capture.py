#!/usr/bin/env python3
"""Review-only supplement to existing P02 Capture runtime diagnostics step.

Run after the existing scope extractor: python3 docs/qa/check_native_proof_capture.py godseed-android-evidence
Append stdout to existing startup-diagnostic.txt; keep the original scope lines.
Only two fixed menu XML files and exact app-owned bounded proof labels are read.
No APK, device, database or evidence file writes. A label is not native proof.
"""
import re
import sys
import tempfile
import xml.etree.ElementTree as ET
from pathlib import Path

PACKAGE = 'com.godseed.p02review'
FILES = ('menu/01-main-menu-first-denied.xml', 'menu/01-main-menu.xml')
PATTERN = re.compile(r'Native identity proof: first-denied=(?:none|read-failed|unverified|changed); last=(?:not-checked|read-failed|unverified|changed|verified); retained=(?:yes|no)')


def capture(root):
    lines = []
    for name in FILES:
        try:
            tree = ET.parse(root / name)
        except (ET.ParseError, OSError):
            continue
        values = set()
        for node in tree.iter('node'):
            if node.get('package') != PACKAGE:
                continue
            for field in ('text', 'content-desc'):
                value = node.get(field, '')
                if PATTERN.fullmatch(value):
                    values.add(value)
        if len(values) > 1:
            lines.append(name + ': CONFLICTING_NATIVE_PROOF_LABELS')
        elif values:
            lines.append(name + ': ' + next(iter(values)))
    return lines or ['UNKNOWN: no bounded native identity proof label captured']


def self_test():
    denied = 'Native identity proof: first-denied=unverified; last=unverified; retained=no'
    restored = 'Native identity proof: first-denied=unverified; last=verified; retained=no'
    verified = 'Native identity proof: first-denied=none; last=verified; retained=yes'
    unknown = ['UNKNOWN: no bounded native identity proof label captured']
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        (root / 'menu').mkdir()

        def put(name, pairs):
            tree = ET.Element('hierarchy')
            for package, value in pairs:
                ET.SubElement(tree, 'node', {'package': package, 'text': value, 'content-desc': value})
            ET.ElementTree(tree).write(root / name, encoding='utf-8')

        assert capture(root) == unknown
        put(FILES[0], [(PACKAGE, denied)])
        put(FILES[1], [(PACKAGE, restored)])
        assert capture(root) == [FILES[0] + ': ' + denied, FILES[1] + ': ' + restored]
        put(FILES[1], [(PACKAGE, verified), (PACKAGE, verified)])
        assert capture(root)[1] == FILES[1] + ': ' + verified
        put(FILES[1], [(PACKAGE, verified), (PACKAGE, restored)])
        assert capture(root)[1] == FILES[1] + ': CONFLICTING_NATIVE_PROOF_LABELS'
        put(FILES[1], [('foreign.app', verified)])
        assert capture(root) == [FILES[0] + ': ' + denied]
        put(FILES[1], [(PACKAGE, verified + ' /PRIVATE/PATH')])
        assert capture(root) == [FILES[0] + ': ' + denied]
        (root / FILES[0]).write_text('<broken')
        assert capture(root) == unknown
        put(FILES[1], [(PACKAGE, 'Native identity proof: first-denied=changed; last=verified; retained=no')])
        assert capture(root) == [FILES[1] + ': Native identity proof: first-denied=changed; last=verified; retained=no']
    print('8/8 XML fixture cases passed; no Android execution')


if __name__ == '__main__':
    if sys.argv[1:] == ['--self-test']:
        self_test()
    elif len(sys.argv) == 2:
        print('\n'.join(capture(Path(sys.argv[1]))))
    else:
        raise SystemExit('Usage: check_native_proof_capture.py EVIDENCE_ROOT | --self-test')
