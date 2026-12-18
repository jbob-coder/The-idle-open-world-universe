#!/usr/bin/env bash
# Restore the dependency graph verified by the code18 preview without Actions artifacts.
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
source="$root/mobile/build-locks/package-lock.code18.json"
target="$root/package-lock.json"
sha=a10043d24d6d643178a123fe834aa1ef5e6ee7c58c23759f4632a238b14332c9
check() { printf '%s  %s\n' "$sha" "$1" | sha256sum --check --status; }

if ! check "$source"; then
  echo "The committed code18 dependency lock failed its checksum." >&2
  exit 1
fi
if [[ ! -e "$target" && ! -L "$target" ]]; then
  (set -o noclobber; cat "$source" > "$target")
fi
if [[ ! -f "$target" || -L "$target" ]] || ! check "$target"; then
  echo "Existing package-lock.json differs from the verified lock; it was not overwritten." >&2
  exit 1
fi
printf '%s\n' 'Verified code18 dependency lock ready for npm ci.'
