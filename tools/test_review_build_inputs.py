import hashlib
import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from check_review_build_inputs import LOCK, check


class Inputs(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.git('init', '-q')
        self.git('config', 'user.name', 'Fixture')
        self.git('config', 'user.email', 'fixture@example.invalid')
        self.manifest = {'name': 'fixture', 'version': '1.0.0', 'dependencies': {'x': '1.0.0'}}
        self.graph = {'lockfileVersion': 3, 'packages': {'': self.manifest,
                      'node_modules/x': {'resolved': 'https://registry.npmjs.org/x/-/x.tgz', 'integrity': 'sha512-fixture'}}}
        (self.root / LOCK).parent.mkdir(parents=True)
        self.commit()

    def git(self, *args):
        return subprocess.check_output(['git', '-C', str(self.root), *args]).decode().strip()

    def commit(self):
        (self.root / 'package.json').write_text(json.dumps(self.manifest))
        self.lock = json.dumps(self.graph).encode()
        (self.root / LOCK).write_bytes(self.lock)
        self.git('add', '.')
        self.git('commit', '-qm', 'fixture', '--allow-empty')
        self.head = self.git('rev-parse', 'HEAD')
        self.hash = hashlib.sha256(self.lock).hexdigest()

    def verify(self, head=None, digest=None):
        return check(self.root, head or self.head, lock_hash=digest or self.hash)

    def test_fresh_and_exact_generated_lock(self):
        self.assertEqual(self.verify()['local_lock'], 'not yet generated')
        (self.root / 'package-lock.json').write_bytes(self.lock)
        self.assertEqual(self.verify()['local_lock'], 'verified')

    def test_wrong_source(self):
        with self.assertRaisesRegex(ValueError, 'HEAD differs'):
            self.verify('0' * 40)

    def test_dirty_tracked_and_extra(self):
        (self.root / 'package.json').write_text('{}')
        with self.assertRaisesRegex(ValueError, 'modified or extra'):
            self.verify()
        self.git('checkout', '--', 'package.json')
        (self.root / 'extra.js').write_text('extra')
        with self.assertRaisesRegex(ValueError, 'modified or extra'):
            self.verify()

    def test_wrong_pin_and_local_lock(self):
        with self.assertRaisesRegex(ValueError, 'checksum mismatch'):
            self.verify(digest='0' * 64)
        (self.root / 'package-lock.json').write_bytes(b'wrong')
        with self.assertRaisesRegex(ValueError, 'differs from pinned'):
            self.verify()

    def test_symlink_lock(self):
        (self.root / 'package-lock.json').symlink_to(self.root / LOCK)
        with self.assertRaisesRegex(ValueError, 'not a regular file'):
            self.verify()

    def test_hidden_index_and_ignored_input(self):
        self.git('update-index', '--assume-unchanged', 'package.json')
        with self.assertRaisesRegex(ValueError, 'assume-unchanged'):
            self.verify()
        self.git('update-index', '--no-assume-unchanged', 'package.json')
        (self.root / '.git/info/exclude').write_text('ignored.js\n')
        (self.root / 'ignored.js').write_text('extra')
        with self.assertRaisesRegex(ValueError, 'modified or extra'):
            self.verify()

    def test_manifest_drift(self):
        self.manifest = {**self.manifest, 'dependencies': {'x': '2.0.0'}}
        self.commit()
        with self.assertRaisesRegex(ValueError, 'manifest/lock mismatch'):
            self.verify()

    def test_unpinned_dependency(self):
        self.graph['packages']['node_modules/x'].pop('integrity')
        self.commit()
        with self.assertRaisesRegex(ValueError, 'unpinned or non-registry'):
            self.verify()


if __name__ == '__main__':
    unittest.main()
