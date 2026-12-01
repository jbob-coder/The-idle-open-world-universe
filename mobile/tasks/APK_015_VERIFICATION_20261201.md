# Godseed 0.1.5 APK verification — 2026-12-01

Status: APK assembled and independently verified; physical-device installation remains untested.

Source: `1d4b0ebd24c9c32fc2e597322feb9fc430b3c501`, build branch `build/godseed-owner-playtest-015`, PR #213. Workflow commit `3457fbfaf15219b833c188dc4b381978e594cb32`; run [46727830895](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/46727830895). The workflow checks out the pinned application source and applies only app name/version metadata for `Godseed Playtest` 0.1.5, Android versionCode 6.

The application/test source matches independently reviewed repair `8b5d691633469fdcc590acda4d4fc19a7bdb130e`; only handoff documentation differs. Reviewer `apk_build_review` accepted that runtime change and ran the six-file focused native/SQLite suite: 64/64 passed. Foreign pending world/epoch/actor records remain unchanged and cannot be read, overwritten, cleared or automatically resubmitted. Both valid preview modes and saved-prose replay remain supported.

Coordinator verification on Node v24.22.3: the latest workflow's complete 40-file test command passed 318/318, no failures/skips/cancellations. Remote build completed successfully: source hashes, native tests, standalone cognition/journal/durable checks, both terminal smoke modes, exact recovered dependency lock, Android export, native assembly, signing verification and artifact upload all passed.

Expected package `com.godseed.preview`, ARM64 only, embedded JavaScript, valid APK v2 signature and signer SHA-256 `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c`. Exact previously built dependency lock SHA-256 `a10043d24d6d643178a123fe834aa1ef5e6ee7c58c23759f4632a238b14332c9`. The prior 0.1.4 APK and signer were independently rechecked using checksum-verified official Android build-tools 36.0.0.

This is a development-signed owner playtest, not a store release or completion of the full game. Preserve installed saves: update the existing package; never uninstall, clear storage or force a downgrade to work around a rejected install. Physical Galaxy A54 installation, startup, offline play, saved-world continuation and readability remain device checks. No force-stop, process termination or real-save mutation was performed during this verification.

## Verified artifact

- Actions artifact `15531966427`, `godseed-playtest-0.1.5-1d4b0eb-arm64`.
- ZIP SHA-256: `15a957612ba1fbd92c16b5e75c0c44e29006da9b3bdb6665e41446162448b076`.
- APK: `Godseed-Playtest-0.1.5-1d4b0eb-arm64.apk`, 22,755,819 bytes.
- APK SHA-256: `db0b4ea99ef848a37cc7365c17ac2e62b55bb845e159de010aa6b228db20ec85`.
- Downloaded APK independently passes official `apksigner verify --verbose --print-certs`; APK v2 signature valid and expected prior signer unchanged.
- Official `aapt dump badging` confirms package `com.godseed.preview`, versionName `0.1.5`, versionCode `6`, minimum SDK 24 and target SDK 36.
- APK ZIP integrity passes, native ABI set is exactly `arm64-v8a`, and `assets/index.android.bundle` exists at 1,329,688 bytes.
- Artifact checksum manifest, source metadata, environment source and locked dependency hash match the pinned build.

This closes the APK build/delivery gate for this bounded playtest. It does not close the full-game task, authoritative player progression, broader authored content, map registration, future content migration or physical-device acceptance.

Independent artifact reviewer `apk_build_review` accepted the downloaded APK after rerunning official signature/package tools and checksum validation. Confirmed 641 unique ZIP entries, 15 ARM64-only native libraries, embedded JavaScript and source equivalence to the reviewed runtime. No blocking findings; device tests remain unperformed.
