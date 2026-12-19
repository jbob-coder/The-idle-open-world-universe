"""Strict acceptance for a pinned, flat Node 22 TAP test suite.
Not an authenticity proof: require trusted checkout, exit status and captured log.
CLI: python3 check_native_tap.py LOG EXPECTED_COUNT EXIT_CODE
Self-test: python3 check_native_tap.py --self-test (uses actual Node CLI).
"""
import argparse
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

MAX_LOG = 4 * 1024 * 1024
COUNTERS = ('tests', 'suites', 'pass', 'fail', 'cancelled', 'skipped', 'todo')


def verify(raw, expected, exit_code):
    if type(expected) is not int or expected < 1:
        raise ValueError('expected count must be positive')
    if exit_code != 0:
        raise ValueError('nonzero suite exit')
    if len(raw) > MAX_LOG:
        raise ValueError('log exceeds limit')
    lines = raw.decode('utf-8', errors='strict').splitlines()
    if not lines or lines[0] != 'TAP version 13' or len(lines) < 10:
        raise ValueError('missing TAP header or footer')
    footer = lines[-8:]
    counts = {}
    for key, line in zip(COUNTERS, footer):
        match = re.fullmatch(r'# ' + key + r' ([0-9]+)', line)
        if not match:
            raise ValueError('missing or malformed ' + key)
        counts[key] = int(match[1])
    if not re.fullmatch(r'# duration_ms [0-9]+(?:\.[0-9]+)?', footer[-1]):
        raise ValueError('missing duration footer')
    if lines[-9] != f'1..{expected}':
        raise ValueError('unexpected plan')
    if counts != dict(tests=expected, suites=0, **{'pass': expected}, fail=0,
                      cancelled=0, skipped=0, todo=0):
        raise ValueError('incomplete or nonpassing test totals')
    body = lines[1:-9]
    if any(re.match(r'^(?:TAP version |1\.\.|# (?:tests|suites|pass|fail|cancelled|skipped|todo|duration_ms) )', x) for x in body):
        raise ValueError('duplicate header, plan or summary')
    results = [x for x in body if re.match(r'^(?:not )?ok\b', x)]
    if len(results) != expected:
        raise ValueError('result count mismatch')
    for index, line in enumerate(results, 1):
        if not line.startswith(f'ok {index} - ') or re.search(r'\s#\s*(?:SKIP|TODO)\b', line, re.I):
            raise ValueError('invalid, skipped or failed result')
    return counts


def read_log(path):
    with open(path, 'rb') as stream:
        return stream.read(MAX_LOG + 1)


class TestAcceptance(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        variants = {
            'pass': "test('a',()=>{});test('b',()=>{});",
            'skip': "test('a',()=>{});test.skip('b',()=>{});",
            'todo': "test('a',()=>{});test.todo('b');",
            'empty': '',
            'fail': "test('a',()=>{});test('b',()=>{throw Error('failed');});",
        }
        cls.logs = {}
        with tempfile.TemporaryDirectory(prefix='godseed-tap-') as root:
            for name, source in variants.items():
                p = Path(root) / (name + '.mjs')
                p.write_text("import test from 'node:test';\n" + source + '\n')
                result = subprocess.run(['node', '--test', '--test-reporter=tap', str(p)],
                                        stdout=subprocess.PIPE, stderr=subprocess.STDOUT, check=False)
                cls.logs[name] = (result.stdout, result.returncode)

    def test_pass(self):
        raw, rc = self.logs['pass']
        self.assertEqual(verify(raw, 2, rc)['pass'], 2)

    def test_skip_zero_exit(self):
        raw, rc = self.logs['skip']
        self.assertEqual(rc, 0)
        with self.assertRaises(ValueError): verify(raw, 2, rc)

    def test_todo_zero_exit(self):
        raw, rc = self.logs['todo']
        self.assertEqual(rc, 0)
        with self.assertRaises(ValueError): verify(raw, 2, rc)

    def test_empty_file_false_green(self):
        raw, rc = self.logs['empty']
        self.assertEqual(rc, 0)
        with self.assertRaises(ValueError): verify(raw, 2, rc)

    def test_failed_suite(self):
        raw, rc = self.logs['fail']
        self.assertNotEqual(rc, 0)
        with self.assertRaises(ValueError): verify(raw, 2, rc)

    def test_count_mismatch(self):
        with self.assertRaises(ValueError): verify(self.logs['pass'][0], 29, 0)

    def test_missing_footer(self):
        with self.assertRaises(ValueError): verify(b'\n'.join(self.logs['pass'][0].splitlines()[:-1]), 2, 0)

    def test_duplicate_summary(self):
        raw = self.logs['pass'][0].replace(b'1..2\n', b'# pass 2\n1..2\n')
        with self.assertRaises(ValueError): verify(raw, 2, 0)

    def test_missing_result(self):
        raw = self.logs['pass'][0].replace(b'ok 2 - b', b'# absent result')
        with self.assertRaises(ValueError): verify(raw, 2, 0)

    def test_nonzero_exit_even_with_pass_log(self):
        with self.assertRaises(ValueError): verify(self.logs['pass'][0], 2, 125)

    def test_invalid_encoding(self):
        with self.assertRaises(ValueError): verify(b'\xff', 2, 0)

    def test_invalid_expected(self):
        with self.assertRaises(ValueError): verify(self.logs['pass'][0], 0, 0)

    def test_oversized_log(self):
        with self.assertRaises(ValueError): verify(b' ' * (MAX_LOG + 1), 2, 0)


if __name__ == '__main__':
    if sys.argv[1:] == ['--self-test']:
        unittest.main(argv=[sys.argv[0]], verbosity=2)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('log')
    parser.add_argument('expected_count', type=int)
    parser.add_argument('exit_code', type=int)
    args = parser.parse_args()
    try:
        counts = verify(read_log(args.log), args.expected_count, args.exit_code)
    except (OSError, ValueError) as error:
        print('REJECTED:', error, file=sys.stderr)
        sys.exit(1)
    print(f"ACCEPTED: {counts['pass']}/{counts['tests']} flat TAP tests; no skipped/todo/cancelled/failed")
