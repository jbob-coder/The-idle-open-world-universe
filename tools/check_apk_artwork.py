#!/usr/bin/env python3
"""Read-only APK archive check; not a renderer or proof of no runtime AI."""
import argparse
import hashlib
import json
import re
import zipfile
from pathlib import Path

MANIFEST_BLOB = 'de41628164212b046d5c2aa7db3fa96f0d123f15'
MANIFEST_PATH = 'quarantine/godseed-artwork/2026-12-10/MANIFEST.json'


def blob_hash(data):
    return hashlib.sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest()


def normalized(name):
    return re.sub(r'[^a-z0-9]', '', name.lower())


def load_manifest(path):
    data = Path(path).read_bytes()
    if blob_hash(data) != MANIFEST_BLOB:
        raise ValueError('archive manifest differs from reviewed Git blob')
    result = json.loads(data)
    if result['schema'] != 1 or len(result['assets']) != 15:
        raise ValueError('unexpected archive manifest schema')
    return result


def scan(apk, manifest):
    """Return findings; read candidate bytes only at known archived sizes."""
    assets = manifest['assets']
    external = manifest['external_map']
    by_size = {}
    for asset in assets:
        by_size.setdefault(asset['bytes'], set()).add(asset['git_blob'])
    markers = [normalized(a['original']) for a in assets]
    markers += [normalized(external['file']), 'quarantinegodseedartwork']
    findings = []
    with zipfile.ZipFile(apk) as archive:
        entries = archive.infolist()
        names = [e.filename for e in entries]
        if len(set(names)) != len(names):
            findings.append('duplicate ZIP entry names')
        for required in ('AndroidManifest.xml', 'assets/index.android.bundle'):
            if names.count(required) != 1 or not archive.getinfo(required).file_size:
                findings.append('missing, duplicate or empty entry: ' + required)
        checked = 0
        for entry in entries:
            if entry.is_dir():
                continue
            name = normalized(entry.filename)
            if any(marker in name for marker in markers):
                findings.append('archived path marker: ' + entry.filename)
            if entry.file_size not in by_size and entry.file_size != external['bytes']:
                continue
            checked += 1
            sha1 = hashlib.sha1(b'blob ' + str(entry.file_size).encode() + b'\0')
            sha256 = hashlib.sha256()
            with archive.open(entry) as stream:
                for chunk in iter(lambda: stream.read(65536), b''):
                    sha1.update(chunk)
                    sha256.update(chunk)
            if sha1.hexdigest() in by_size.get(entry.file_size, ()):
                findings.append('archived Git blob: ' + entry.filename)
            if entry.file_size == external['bytes'] and sha256.hexdigest() == external['sha256']:
                findings.append('archived external map bytes: ' + entry.filename)
    return {'entries': len(entries), 'size_matched_entries': checked, 'findings': findings}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk', type=Path)
    parser.add_argument('--manifest', type=Path, default=Path(__file__).resolve().parents[1] / MANIFEST_PATH)
    args = parser.parse_args()
    try:
        result = scan(args.apk, load_manifest(args.manifest))
    except (OSError, ValueError, KeyError, TypeError, RuntimeError, zipfile.BadZipFile) as exc:
        parser.exit(1, 'APK artwork gate failed: ' + str(exc) + '\n')
    print(json.dumps(result, indent=2))
    return int(bool(result['findings']))


if __name__ == '__main__':
    raise SystemExit(main())
