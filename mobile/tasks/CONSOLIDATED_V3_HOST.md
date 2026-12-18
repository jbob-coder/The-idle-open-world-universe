# Consolidated V3 B2 review host

PR [#291](https://github.com/jbob-coder/The-idle-open-world-universe/pull/291). Base #283 d462053cfac09583791e06d23bbc61237168a62d. Exact test source 26e224bf56fe8adc5bfc00b81db40e486983dccc. Reservation #108 comment 7359065004.

## Integration

- #285 bound legacy recovery and #275 durable proof binding; four exact source/test blobs.
- #286 migrated gameplay host, tests and task record; exact three blobs. Minimal union in atomic_profile_migration_candidate.mjs retains #282 profile completion and adds the exact two-line transaction-only row reader. Union blob f1da6fff8d774f3db614d3a5b6e69e76f77183ce.
- #280/#278 exact 28 disjoint non-workflow files from common #247 comparison, including B2 opening, session and training corrections, health validation and pinned lock. No previous branch overwritten.
- New end-to-end native regression with actual file SQLite and independent test KV in both world modes: lost acknowledgement, exact bound recovery, profileless save migration, V2 creation and status, fenced action, normal close and reopen. Old receipt history preserved.

## Verification

[Native run 46973121523](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/46973121523), job 143793084097. Exact source plus nine blob pins and lock restoration. Existing full B2 inventory and V3 suite, standalone checks and terminal smokes. **Verified from official logs:** Node22.23.5, 489/489 native tests, zero failures/skips, 10.33s suite; standalone 48+21+20 = 89/89, both terminal smokes passed. Both named end-to-end cases (legacy and clock) passed, and the code18 lock restoration succeeded. These use actual disposable SQLite databases, not Expo or physical-device tests.

## Release boundaries

Review-only V3 host is not yet connected to the active app. The live entrypoint remains legacy V1; current code has legacy age-dependent fixture state. Actual platform old-host exclusion and legacy KV conditional port, same-mode world identity, process-death recovery, NPC no-age migration and age-independent attributes are separate gates. No new real saves, release approval, package install, Android export, signed APK or device claim. Request independent 01/04 review of combined current head. Do not adopt branch-only verification workflow into the release lane.
