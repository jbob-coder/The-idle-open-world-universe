#!/usr/bin/env python3
"""Read-only preflight for a fresh, designated GODSEED review checkout."""
import argparse
import hashlib
import json
import re
import subprocess
from pathlib import Path

LOCK = 'mobile/build-locks/package-lock.code18.json'
LOCK_SHA256 = 'a10043d24d6d643178a123fe834aa1ef5e6ee7c58c23759f4632a238b14332c9'


def git(root, *args):
    return subprocess.check_output(['git', '-C', str(root), *args], stderr=subprocess.STDOUT)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def regular_bytes(path):
    require(path.is_file() and not path.is_symlink(), f'not a regular file: {path.name}')
    return path.read_bytes()


def check(root, expected_head, *, lock_hash=LOCK_SHA256):
    root = Path(root).resolve()
    require(re.fullmatch(r'[0-9a-f]{40}', expected_head), 'expected full source SHA required')
    require(Path(git(root, 'rev-parse', '--show-toplevel').decode().strip()).resolve() == root,
            'run at the checkout root')
    head = git(root, 'rev-parse', 'HEAD').decode().strip()
    require(head == expected_head, 'checkout HEAD differs from selected source')
    flags = git(root, 'ls-files', '-v', '-z').split(b'\0')
    require(not any(x and (x[:1].islower() or x[:1] == b'S') for x in flags),
            'assume-unchanged/skip-worktree entries are not permitted')
    status = git(root, 'status', '--porcelain=v1', '-z', '--untracked-files=all', '--ignored=matching')
    require(all(x in (b'', b'?? package-lock.json', b'!! package-lock.json') for x in status.split(b'\0')),
            'checkout contains modified or extra files; use a fresh disposable checkout')
    lock = regular_bytes(root / LOCK)
    require(hashlib.sha256(lock).hexdigest() == lock_hash, 'committed dependency lock checksum mismatch')
    require(git(root, 'show', f'{head}:{LOCK}') == lock, 'dependency lock differs from committed bytes')
    generated = root / 'package-lock.json'
    if generated.exists() or generated.is_symlink():
        require(regular_bytes(generated) == lock, 'local package-lock.json differs from pinned bytes')
    manifest = json.loads(regular_bytes(root / 'package.json'))
    graph = json.loads(lock)
    require(graph.get('lockfileVersion') == 3, 'unexpected lock format')
    packages = graph['packages']
    locked_root = packages['']
    for key in ('name', 'version', 'dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'):
        require(manifest.get(key) == locked_root.get(key), f'package manifest/lock mismatch: {key}')
    for name, item in packages.items():
        if 'resolved' in item:
            require(item['resolved'].startswith('https://registry.npmjs.org/') and bool(item.get('integrity')),
                    f'unpinned or non-registry dependency: {name}')
    return {'source': head, 'lock_sha256': lock_hash, 'lock_entries': len(packages),
            'local_lock': 'verified' if generated.exists() else 'not yet generated'}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', help='full independently selected commit SHA')
    parser.add_argument('--root', type=Path, default=Path.cwd())
    args = parser.parse_args()
    try:
        print(json.dumps(check(args.root, args.source), sort_keys=True))
    except (ValueError, OSError, KeyError, TypeError, subprocess.CalledProcessError) as exc:
        parser.exit(1, f'BUILD INPUTS BLOCKED: {exc}\n')


if __name__ == '__main__':
    main()
