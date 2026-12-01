#!/usr/bin/env python3
"""Recover the exact npm lock from the verified Godseed #159 build artifact."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import tempfile
import zipfile

ARCHIVE_SHA256 = '510127ceceab6bcdc0280d102d3a09f72f4c835f61f6048bae0281ef92c2aa91'
LOCK_SHA256 = 'a10043d24d6d643178a123fe834aa1ef5e6ee7c58c23759f4632a238b14332c9'
ARCHIVE_SIZE = 12316794
LOCK_SIZE = 338266
SOURCE = 'a2507b8ba35ac6cfe2b32db28d2abcfddfec2d19'


def restore(archive: Path, root: Path) -> str:
    with archive.open('rb') as stream:
        raw = stream.read(ARCHIVE_SIZE + 1)
    if len(raw) != ARCHIVE_SIZE or hashlib.sha256(raw).hexdigest() != ARCHIVE_SHA256:
        raise ValueError('unexpected build artifact bytes')
    # Read only the verified member, never extract arbitrary archive paths.
    import io
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        info = z.getinfo('package-lock.json')
        if info.file_size != LOCK_SIZE:
            raise ValueError('unexpected lockfile size')
        lock = z.read(info)
        if z.read('build-environment.txt').decode().splitlines()[0] != SOURCE:
            raise ValueError('unexpected artifact source')
    if len(lock) != LOCK_SIZE or hashlib.sha256(lock).hexdigest() != LOCK_SHA256:
        raise ValueError('unexpected lockfile bytes')
    manifest = json.loads((root / 'package.json').read_bytes())
    resolved = json.loads(lock)
    if resolved.get('lockfileVersion') != 3:
        raise ValueError('unexpected lockfile version')
    locked = resolved['packages']['']
    for key in ('name', 'version', 'dependencies', 'devDependencies',
                'optionalDependencies', 'peerDependencies'):
        if manifest.get(key) != locked.get(key):
            raise ValueError('package manifest differs from verified lock: ' + key)
    # Do not replace any existing lock, even if the build caller asks twice.
    target = root / 'package-lock.json'
    if target.is_symlink():
        raise ValueError('refusing symbolic-link lockfile')
    if target.exists():
        if target.is_file() and target.read_bytes() == lock:
            return 'already verified'
        raise ValueError('refusing to replace existing lockfile')
    # A same-filesystem hard link publishes a complete file without clobbering.
    with tempfile.NamedTemporaryFile(dir=root, prefix='.verified-lock-', delete=False) as f:
        temporary = Path(f.name)
        try:
            f.write(lock)
            f.flush()
            os.fsync(f.fileno())
            os.link(temporary, target)
        finally:
            temporary.unlink(missing_ok=True)
    return 'restored verified lockfile'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive', type=Path)
    parser.add_argument('--root', type=Path, default=Path.cwd())
    args = parser.parse_args()
    try:
        print(restore(args.archive, args.root))
    except (OSError, ValueError, KeyError, zipfile.BadZipFile) as err:
        parser.exit(1, f'lock recovery failed: {err}\n')


if __name__ == '__main__':
    main()
