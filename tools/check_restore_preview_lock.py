#!/usr/bin/env python3
"""Run against the actual archived #159 build, not a fabricated test ZIP."""
import hashlib
import json
from pathlib import Path
import sys
import tempfile
import unittest
import zipfile

from restore_preview_lock import LOCK_SHA256, restore

ARCHIVE = Path(sys.argv.pop(1)).resolve()


class LockRecoveryTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.root = Path(self.directory.name)
        with zipfile.ZipFile(ARCHIVE) as z:
            self.manifest = json.loads(z.read('package-lock.json'))['packages']['']
        self.write_manifest()
        self.target = self.root / 'package-lock.json'

    def write_manifest(self):
        (self.root / 'package.json').write_text(json.dumps(self.manifest))

    def test_restore_exact_bytes_and_repeat(self):
        self.assertEqual(restore(ARCHIVE, self.root), 'restored verified lockfile')
        self.assertEqual(hashlib.sha256(self.target.read_bytes()).hexdigest(), LOCK_SHA256)
        self.assertEqual(restore(ARCHIVE, self.root), 'already verified')

    def test_manifest_change_rejected(self):
        self.manifest['dependencies']['expo'] = '0.0.0'
        self.write_manifest()
        with self.assertRaisesRegex(ValueError, 'manifest differs'):
            restore(ARCHIVE, self.root)
        self.assertFalse(self.target.exists())

    def test_preserve_conflicting_lock(self):
        self.target.write_bytes(b'original bytes')
        with self.assertRaisesRegex(ValueError, 'refusing to replace'):
            restore(ARCHIVE, self.root)
        self.assertEqual(self.target.read_bytes(), b'original bytes')

    def test_tampered_archive_rejected(self):
        corrupt = self.root / 'corrupt.zip'
        raw = bytearray(ARCHIVE.read_bytes())
        raw[-1] ^= 1
        corrupt.write_bytes(raw)
        with self.assertRaisesRegex(ValueError, 'artifact bytes'):
            restore(corrupt, self.root)
        self.assertFalse(self.target.exists())

    def test_missing_archive_rejected(self):
        with self.assertRaises(FileNotFoundError):
            restore(self.root / 'missing.zip', self.root)
        self.assertFalse(self.target.exists())

    def test_symlink_lock_rejected(self):
        other = self.root / 'other'
        other.write_bytes(b'keep')
        self.target.symlink_to(other)
        with self.assertRaisesRegex(ValueError, 'symbolic-link'):
            restore(ARCHIVE, self.root)
        self.assertEqual(other.read_bytes(), b'keep')


if __name__ == '__main__':
    unittest.main()
