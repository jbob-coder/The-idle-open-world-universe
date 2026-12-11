#!/usr/bin/env python3
"""Offline P02 handoff preflight; no installation, ADB or signing operations.
Expected source and APK digest must come from independent approved evidence.
Build reports are consistency checks, not authenticated attestations.
"""
import argparse
import hashlib
import json
import re
import tempfile
import zipfile
from pathlib import Path

PACKAGE = 'com.godseed.p02review'
APK = 'Godseed-preview-arm64.apk'
LOCK = 'package-lock.json'
ALLOWED = ({'arm64-v8a'}, {'arm64-v8a', 'x86_64'})


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def verify(folder, source, approved_digest, device_abis):
    require(re.fullmatch(r'[0-9a-f]{40}', source), 'expected-source-format')
    require(re.fullmatch(r'[0-9a-f]{64}', approved_digest), 'expected-digest-format')
    require(bool(device_abis), 'device-abi-missing')
    lines = (folder / 'build-environment.txt').read_text().splitlines()
    require(bool(lines) and lines[0] == source, 'checkout-source-mismatch')
    sums = {}
    for line in (folder / 'SHA256SUMS').read_text().splitlines():
        match = re.fullmatch(r'([0-9a-f]{64})  (Godseed-preview-arm64\.apk|package-lock\.json)', line)
        require(match is not None, 'checksum-report-format')
        value, name = match.groups()
        require(name not in sums, 'duplicate-checksum')
        sums[name] = value
    require(set(sums) == {APK, LOCK}, 'missing-checksum')
    actual = digest(folder / APK)
    require(actual == approved_digest == sums[APK], 'apk-digest-mismatch')
    require(digest(folder / LOCK) == sums[LOCK], 'lock-digest-mismatch')
    package_lines = [line for line in (folder / 'apk-info.txt').read_text().splitlines()
                     if line.startswith('package:')]
    require(len(package_lines) == 1 and package_lines[0].startswith("package: name='" + PACKAGE + "' "), 'reported-package-mismatch')
    with zipfile.ZipFile(folder / APK) as archive:
        entries = archive.infolist()
        names = [entry.filename for entry in entries]
        require(len(names) == len(set(names)), 'duplicate-zip-entry')
        require('AndroidManifest.xml' in names and 'assets/index.android.bundle' in names, 'missing-runtime-entry')
        abis = set()
        for entry in entries:
            if entry.filename.startswith('lib/') and not entry.is_dir():
                match = re.fullmatch(r'lib/([^/]+)/[^/]+\.so', entry.filename)
                require(match is not None and entry.file_size > 0, 'unexpected-native-entry')
                abis.add(match.group(1))
        require(abis in ALLOWED, 'unsupported-apk-abi-set')
        require(bool(abis.intersection(device_abis)), 'no-compatible-device-abi')
    return {'result': 'offline-preflight-pass', 'source': source, 'apk_sha256': actual,
            'apk_bytes': (folder / APK).stat().st_size, 'archive_abis': sorted(abis),
            'compatible_abis': sorted(abis.intersection(device_abis)),
            'signature_verified': False, 'manifest_verified': False, 'installed': False}


def self_test():
    source = 'a' * 40
    cases = [('dual', None), ('arm64', None), ('source', 'checkout-source-mismatch'),
             ('digest', 'apk-digest-mismatch'), ('tampered', 'apk-digest-mismatch'),
             ('lock', 'lock-digest-mismatch'), ('duplicate-sum', 'duplicate-checksum'),
             ('package', 'reported-package-mismatch'), ('unsupported', 'unsupported-apk-abi-set'),
             ('incompatible', 'no-compatible-device-abi'), ('missing-bundle', 'missing-runtime-entry'),
             ('duplicate-entry', 'duplicate-zip-entry'), ('empty-lib', 'unexpected-native-entry'),
             ('empty-device', 'device-abi-missing')]
    import warnings
    for case, expected in cases:
        with tempfile.TemporaryDirectory(prefix='p02-apk-fixture-') as directory:
            folder = Path(directory)
            abis = ['arm64-v8a'] if case in ('arm64', 'incompatible') else ['arm64-v8a', 'x86_64']
            if case == 'unsupported':
                abis = ['armeabi-v7a']
            with warnings.catch_warnings():
                warnings.simplefilter('ignore', UserWarning)
                with zipfile.ZipFile(folder / APK, 'w') as archive:
                    archive.writestr('AndroidManifest.xml', b'fixture-not-android')
                    if case != 'missing-bundle':
                        archive.writestr('assets/index.android.bundle', b'fixture')
                    for abi in abis:
                        archive.writestr('lib/' + abi + '/libfixture.so', b'' if case == 'empty-lib' else b'fixture-not-elf')
                    if case == 'duplicate-entry':
                        archive.writestr('AndroidManifest.xml', b'duplicate')
            (folder / LOCK).write_text('{}')
            approved = digest(folder / APK)
            report = f'{approved}  {APK}\n{digest(folder / LOCK)}  {LOCK}\n'
            if case == 'duplicate-sum':
                report += f'{approved}  {APK}\n'
            (folder / 'SHA256SUMS').write_text(report)
            (folder / 'build-environment.txt').write_text(('b'*40 if case == 'source' else source) + '\nv22\n')
            (folder / 'apk-info.txt').write_text("package: name='" + ('foreign.app' if case == 'package' else PACKAGE) + "' versionCode='1'\n")
            if case == 'tampered':
                with (folder / APK).open('ab') as stream:
                    stream.write(b'tampered')
            if case == 'lock':
                (folder / LOCK).write_text('changed')
            device = set() if case == 'empty-device' else {'arm64-v8a'} if case == 'arm64' else {'x86_64'}
            try:
                verify(folder, source, 'b'*64 if case == 'digest' else approved, device)
                outcome = None
            except ValueError as error:
                outcome = str(error)
            require(outcome == expected, f'{case}: {outcome} != {expected}')
            print('PASS', case)
    print(f'{len(cases)}/{len(cases)} synthetic archive preflight cases passed; not Android')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--self-test', action='store_true')
    parser.add_argument('--folder', type=Path)
    parser.add_argument('--source')
    parser.add_argument('--apk-sha256')
    parser.add_argument('--device-abis', help='comma-separated verified device ABI list')
    args = parser.parse_args()
    if args.self_test:
        self_test()
    else:
        if not all((args.folder, args.source, args.apk_sha256, args.device_abis)):
            parser.error('all four preflight inputs are required')
        try:
            print(json.dumps(verify(args.folder, args.source, args.apk_sha256, set(args.device_abis.split(','))), sort_keys=True))
        except (OSError, ValueError, zipfile.BadZipFile) as error:
            raise SystemExit('REFUSED: ' + str(error))
