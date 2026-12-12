import hashlib
import tempfile
import unittest
import warnings
import zipfile
from pathlib import Path
from check_apk_artwork import blob_hash, load_manifest, scan

ART = b'archived art bytes'
MAP = b'external map bytes here'
MANIFEST = {'assets': [{'original': 'mobile/assets/ui/old-art.webp',
                        'bytes': len(ART), 'git_blob': blob_hash(ART)}],
            'external_map': {'file': 'old-map.png', 'bytes': len(MAP),
                             'sha256': hashlib.sha256(MAP).hexdigest()}}


class ArchiveTests(unittest.TestCase):
    def check(self, extra=(), base=True):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'review.apk'
            with warnings.catch_warnings(), zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as z:
                warnings.simplefilter('ignore', UserWarning)
                if base:
                    z.writestr('AndroidManifest.xml', b'manifest')
                    z.writestr('assets/index.android.bundle', b'bundle')
                for name, data in extra:
                    z.writestr(name, data)
            before = path.read_bytes()
            result = scan(path, MANIFEST)
            self.assertEqual(path.read_bytes(), before)
            return result['findings']

    def test_clean_platform_resources(self):
        self.assertEqual(self.check([('res/mipmap/icon.png', b'platform')]), [])

    def test_renamed_exact_art(self):
        self.assertIn('archived Git blob: assets/opaque.bin', self.check([('assets/opaque.bin', ART)]))

    def test_renamed_exact_map(self):
        self.assertIn('archived external map bytes: res/raw/x', self.check([('res/raw/x', MAP)]))

    def test_flattened_transformed_path(self):
        name = 'res/drawable-mdpi/mobile_assets_ui_oldart.webp'
        self.assertIn('archived path marker: ' + name, self.check([(name, b'changed')]))

    def test_same_size_unrelated_bytes(self):
        self.assertEqual(self.check([('assets/data.bin', b'x' * len(ART))]), [])

    def test_missing_bundle(self):
        self.assertTrue(any('index.android.bundle' in x for x in self.check(base=False)))

    def test_duplicate_entry(self):
        self.assertIn('duplicate ZIP entry names', self.check([('AndroidManifest.xml', b'duplicate')]))

    def test_manifest_pin(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'manifest.json'
            path.write_text('{}')
            with self.assertRaises(ValueError):
                load_manifest(path)


if __name__ == '__main__':
    unittest.main()
