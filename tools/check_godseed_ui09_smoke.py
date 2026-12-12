#!/usr/bin/env python3
"""Current text-only UI smoke. Run only on an explicitly disposable fresh emulator.
No install, clear, uninstall, forced stop, real save import or package guessing.
"""
import argparse
import hashlib
import json
import re
import subprocess
import time
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta
from pathlib import Path


def require(ok, message):
    if not ok:
        raise AssertionError(message)


def identity(serial, package, sha):
    require(re.fullmatch(r'emulator-[0-9]+', serial), 'Explicit emulator serial required')
    require(package == 'com.godseed.skeletonreview', 'Exact isolated skeleton review package required')
    require(re.fullmatch(r'[a-f0-9]{64}', sha), 'Exact APK SHA256 required')


def nodes(tree, package, label, kind=None, enabled=None):
    return [n for n in tree.iter('node') if n.get('package') == package and
            label in (n.get('text'), n.get('content-desc')) and
            (kind is None or n.get('class') == kind) and
            (enabled is None or n.get('enabled') == str(enabled).lower()) and
            (kind != 'android.widget.Button' or enabled is False or n.get('clickable') == 'true')]


def clock(tree, package):
    values = set()
    for n in tree.iter('node'):
        if n.get('package') != package:
            continue
        for label in (n.get('text', ''), n.get('content-desc', '')):
            if re.fullmatch(r'\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}', label):
                values.add(label)
    require(len(values) == 1, 'Story must expose one consistent fictional clock')
    return datetime.fromisoformat(values.pop())


def assert_artwork_free(tree, package):
    for n in tree.iter('node'):
        if n.get('package') != package:
            continue
        for label in (n.get('text', ''), n.get('content-desc', '')):
            require(not re.search(r'(?:location|regional map) artwork|artwork remains disabled|artwork.{0,30}quarantined|art(?:work)? placeholder|icon slot', label, re.I),
                    'Obsolete artwork UI: '+label)


def center(node):
    match = re.fullmatch(r'\[(\d+),(\d+)\]\[(\d+),(\d+)\]', node.get('bounds', ''))
    require(match, 'Missing native bounds')
    x, y, right, bottom = map(int, match.groups())
    require(right > x and bottom > y, 'Empty native bounds')
    return str((x+right)//2), str((y+bottom)//2)


class Device:
    def __init__(self, serial, package, out):
        self.serial, self.package, self.out = serial, package, out
        self.seq = 0

    def adb(self, *args, binary=False):
        return subprocess.check_output(['adb', '-s', self.serial, *args], text=not binary, timeout=45)

    def capture(self, label):
        self.seq += 1
        stem = self.out / f'{self.seq:04d}-{label}'
        remote = '/data/local/tmp/godseed-ui09-smoke.xml'
        self.adb('shell', 'uiautomator', 'dump', remote)
        raw = self.adb('exec-out', 'cat', remote, binary=True)
        stem.with_suffix('.xml').write_bytes(raw)
        stem.with_suffix('.png').write_bytes(self.adb('exec-out', 'screencap', '-p', binary=True))
        tree = ET.fromstring(raw)
        require(any(n.get('package') == self.package for n in tree.iter('node')), 'Wrong foreground package')
        assert_artwork_free(tree, self.package)
        return tree

    def wait(self, label, predicate, attempts=12):
        for _ in range(attempts):
            tree = self.capture(label)
            if predicate(tree):
                return tree
            time.sleep(.5)
        raise AssertionError('Timed out: '+label)

    def has(self, tree, label):
        return bool(nodes(tree, self.package, label))

    def press(self, label, scroll=False, kind='android.widget.Button'):
        # Search from the current viewport in both directions; never guess a target.
        # The reverse budget covers the first leg plus the same distance above it.
        legs = ((1, 12), (-1, 24)) if scroll else ((0, 11),)
        for direction, moves in legs:
            for attempt in range(moves+1):
                tree = self.capture('locate')
                found = nodes(tree, self.package, label, kind, True)
                require(len(found) <= 1, 'Ambiguous native control: '+label)
                if found:
                    self.adb('shell', 'input', 'tap', *center(found[0]))
                    return
                if attempt == moves:
                    break
                if not scroll:
                    time.sleep(.5)
                    continue
                boxes = [n for n in tree.iter('node') if n.get('package') == self.package and n.get('class') == 'android.widget.ScrollView']
                require(len(boxes) == 1, 'Unique scroll viewport required: '+label)
                center(boxes[0])  # Validate native bounds before any gesture.
                x, y, r, b = map(int, re.findall(r'\d+', boxes[0].get('bounds', '')))
                top, bottom = y+(b-y)//5, y+(b-y)*4//5
                require(top < bottom, 'Scroll viewport too small: '+label)
                start, end = (bottom, top) if direction == 1 else (top, bottom)
                self.adb('shell', 'input', 'swipe', str((x+r)//2), str(start), str((x+r)//2), str(end), '400')
        raise AssertionError('Missing control: '+label)

    def back(self):
        self.adb('shell', 'input', 'keyevent', 'KEYCODE_BACK')

    def launch(self):
        self.adb('shell', 'am', 'start', '-W', '-n', self.package+'/.MainActivity')

    def verify_apk(self, expected):
        require(self.adb('shell', 'getprop', 'ro.kernel.qemu').strip() == '1', 'Not an emulator')
        paths = self.adb('shell', 'pm', 'path', self.package).splitlines()
        require(len(paths) == 1 and paths[0].startswith('package:/'), 'Expected one installed APK, not split or absent')
        raw = self.adb('exec-out', 'cat', paths[0][8:], binary=True)
        require(hashlib.sha256(raw).hexdigest() == expected, 'Installed APK hash mismatch')

    def story(self, label, expected=None):
        def predicate(tree):
            if not self.has(tree, '☰ Menu') or not self.has(tree, 'Character'):
                return False
            return expected is None or clock(tree, self.package) == expected
        return self.wait(label, predicate)


def scenario(d):
    d.launch()
    title = d.wait('fresh-title', lambda t: d.has(t, 'New game'))
    require(bool(nodes(title, d.package, 'New game', 'android.widget.Button', True)), 'New Game unavailable')
    require(not nodes(title, d.package, 'Continue', 'android.widget.Button', True), 'Save already exists; abort without reset')
    require(len(nodes(title, d.package, 'Continue', 'android.widget.Button', False)) == 1, 'Fresh title requires one disabled Continue')
    d.press('Settings')
    for label in ('24', 'Left', 'Wide', 'Paper', 'Return to title'):
        d.press(label, scroll=True)
    d.wait('title-back', lambda t: d.has(t, 'New game'))
    d.press('New game'); d.press('Name', kind='android.widget.EditText')
    d.adb('shell', 'input', 'text', 'UI09%sReview')
    d.press('Continue', scroll=True); d.press('No alias', scroll=True)
    d.press('Choose: Raised around machinery', scroll=True); d.press('Continue', scroll=True)
    d.press('Science and research · 0', scroll=True)
    for _ in range(6):
        d.press('Add Scientific knowledge', scroll=True)
    d.press('Continue', scroll=True); d.press('Hero', scroll=True); d.press('Continue', scroll=True)
    review = d.wait('review', lambda t: d.has(t, 'Start preview'))
    require(not d.has(review, 'Age'), 'Age exposed in review')
    d.press('Start preview', scroll=True)
    for _ in range(20):
        t = d.capture('introduction')
        if d.has(t, 'Character'):
            break
        if d.has(t, 'Introduction'):
            d.press('Continue', scroll=True)
        else:
            time.sleep(.5)
    else:
        raise AssertionError('Story never opened')
    t = d.story('initial-story'); before = clock(t, d.package)
    require(not d.has(t, 'Phone') and not d.has(t, 'Status'), 'Removed launchers exposed')
    d.press('Other actions', scroll=True); d.press('Search available actions', kind='android.widget.EditText')
    d.adb('shell', 'input', 'text', 'Wait%shere')
    d.press('Wait here', scroll=True)
    d.story('selection-no-time', before)
    d.press('Continue', scroll=True)
    after = before+timedelta(seconds=5); d.story('wait-committed', after)
    d.press('Character'); d.wait('character', lambda t: d.has(t, 'CHARACTER') and d.has(t, 'Close')); d.press('Close')
    d.story('character-back', after)
    d.press('☰ Menu'); d.press('Journal'); d.wait('journal', lambda t: d.has(t, 'Journal') and d.has(t, 'Close')); d.press('Close')
    d.story('journal-back', after)
    d.press('☰ Menu'); d.press('Return to title'); d.press('Confirm return to title')
    d.wait('closed-title', lambda t: bool(nodes(t, d.package, 'Continue', 'android.widget.Button', True)))
    d.press('Exit'); d.launch(); d.press('Continue'); d.story('reopened', after)
    d.press('☰ Menu'); d.press('Return to title'); d.press('Confirm return to title')
    d.wait('final-title', lambda t: bool(nodes(t, d.package, 'Continue', 'android.widget.Button', True)))
    return {'before': before.isoformat(), 'after': after.isoformat(), 'scope': 'UI smoke only; not full gameplay or release acceptance'}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--serial', required=True); p.add_argument('--package', required=True)
    p.add_argument('--apk-sha256', required=True); p.add_argument('--source-sha', required=True)
    p.add_argument('--output', type=Path, required=True); p.add_argument('--disposable-fresh-emulator', action='store_true', required=True)
    a = p.parse_args(); identity(a.serial, a.package, a.apk_sha256)
    require(re.fullmatch(r'[a-f0-9]{40}', a.source_sha), 'Exact source SHA required')
    a.output.mkdir(parents=True, exist_ok=False)
    d = Device(a.serial, a.package, a.output)
    result = {'result': 'failed', 'source_sha_declared': a.source_sha, 'apk_sha256': a.apk_sha256, 'package': a.package}
    try:
        d.verify_apk(a.apk_sha256); result.update(scenario(d)); result['result'] = 'passed'
    except Exception as e:
        result['error'] = str(e); raise
    finally:
        (a.output/'result.json').write_text(json.dumps(result, indent=2)+'\n')


if __name__ == '__main__':
    main()
