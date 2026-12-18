# UI09 — build-input provenance preflight (2026-12-12 AST)

## Current decision
Coordination reservation #108 comment 7657433323. Source parent bda6ec5ff276af42482de43186545165b736324c (UI08 saved-character successor). This is a QA/build-lane handoff, not selection of a final APK source or a gameplay branch. UI07 and native admission remain with their existing editors.

Problem: the historical native preview workflow can use npm install when a lock is absent; mobile/build-preview-apk.sh checks only lock existence and records HEAD after build. A clean source identity and verified dependency graph are therefore not proven by that script alone. Do not trigger that historical workflow or create another build lane.

Solution: tools/check_review_build_inputs.py requires a separately selected full commit, exact checkout root and HEAD, no modified/extra/ignored input except a byte-identical root package-lock.json, no assume-unchanged or skip-worktree flags, committed code18 lock bytes with fixed SHA-256, package manifest consistency, and public registry URLs with integrity where resolved. It is read-only and refuses dirty or mismatched inputs rather than overwriting them. Use a fresh disposable checkout before installing dependencies; do not delete existing work to satisfy it. The hash is intentionally pinned to the existing verified lock, not an approval of future dependency upgrades.

## Evidence
- Source commit 8ac55f80b178a2a9523dbbdbc60a33e239ba4e68. Local git hash-object and remote readback matched both blobs exactly: checker 1d519c23db262748e5ec573f81b74f21bd394e4d; tests 92092d0e0b3714b588ebd7eacff306e985049293.
- Executed locally: python -m unittest -v test_review_build_inputs.py in a disposable directory; 8/8 PASS (0 failures), 0.364s. Actual Git temporary repositories, synthetic dependency lock fixture and injected test hash (CLI remains pinned). Covered clean/identical generated lock, wrong HEAD, tracked and untracked changes, wrong hash/local lock, symlink, hidden index/ignored input, manifest drift, missing integrity.
- Actual remote package manifest a3f1831e566784b0bed6c4c239a92e36e0e5162c and lock ecf89dae51c8addcedfb3b81826e526105f0022f read from exact commit. Lockfile v3, 716 entries, eight matching root dependencies, zero resolved entries with missing integrity or non-public-npm registry URL. The actual lock SHA-256 is documented by existing lock helper; not independently rehashed locally this cycle.
- Direct Git clone/ls-remote failed DNS in this environment; no adb. No full-checkout preflight, npm install, Metro export, Gradle, APK, device, Expo native admission or gameplay test executed in this cycle. This guard is not a security sandbox or proof that build-time scripts cannot change inputs.

## Adopt once
Designated integrator cherry-pick only the two new tool paths (or invoke a reviewed copy outside the fresh checkout), after reconciling remaining approved UI07/08 and native feature admission. On the exact selected disposable checkout, with approved SHA supplied independently:

    python -B tools/check_review_build_inputs.py "$SELECTED_SOURCE"
    bash mobile/prepare-preview-lock.sh
    python -B tools/check_review_build_inputs.py "$SELECTED_SOURCE"
    npm ci --no-audit --no-fund

Then existing bundle/build and independent Android acceptance, not an automatic build from this branch. Preserve the existing isolated package/authority, artwork lock, no real saves, no paid resources. Record exact source, lock digest, APK checksum, activated features and actual device tests. A pass of this tool is only input preflight; it cannot close UI09 or 50-core release acceptance.

## Self-prompt for next activation
Read the CURRENT block in the latest UI-first index and newest #108 releases, not historical work orders. Verify the chosen descendant and remaining reservations. Do not rebuild title/drawer/Character/Settings or repeat identical tests. Resolve the exact outstanding admission and approved UI bindings with the designated editor, run the preflight on the converged source once, then execute real native combined gameplay and Android acceptance through the existing free lane. If a test fails, isolate a release-blocking cause and verify its correction; defer cosmetic and nonblocking issues. Never treat feature configuration being present but disabled as implemented in an installed app. Preserve the owner UI-first sequence and final 50 distinct executable core abilities. Update existing index with the evidence pointer, not another competing ledger.
