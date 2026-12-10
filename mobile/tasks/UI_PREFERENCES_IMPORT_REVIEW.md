# UI preference migration — scoped implementation review

Status: implemented candidate, native unit/integration tests passed, production activation pending affected-peer review. Based on existing UI03 recovery lineage c29cd4abdcf5ef2c461c791a607c0411f6e6d60a. Reservation #108 comment 7572312938. No changes to entrypoint, world host, recovery, owner data, APK or existing peer refs.

## Reason and alternatives

The default Expo SQLiteStorage lazily initializes its database even on a read. Creating a missing legacy recovery database can erase important absence evidence. The [prior isolation audit](https://github.com/jbob-coder/The-idle-open-world-universe/blob/a725761aaa84b715c1188ec82f5b8d5c5cfbeb60/docs/continuity/audits/AUD-20261209-04.md) and [independent migration review](https://github.com/jbob-coder/The-idle-open-world-universe/pull/316#issuecomment-7572179020) show why neither default startup initialization nor unconditional upsert is safe. Choose isolated UI storage and a narrow insert-only migration with one durable completion marker. Retain older source bytes and newer valid destination values. No automatic defaults copied from malformed data. Reuse existing validatePrefs and GUIDE_KEY rather than a parallel definition.

## Contract and integration

- mobile/ui_preferences_import_candidate.mjs: synchronous importUiPreferences takes canonical SDK SQLite directory, already-open target and optional read-only source ports with exec/get/all/run/inTransaction, continuous assertExclusive and, for null source, assertSourceAbsent. Caller must establish actual identity, safe path acquisition, external exclusion, target startup fence, absence/sidecar proofs and cleanup. The module does not open/create files, prove old-writer retirement, or establish authority. PRAGMA query_only is a required additional guard, not independent proof of native read-only opening.
- Import only two UI keys. Source read snapshot and target BEGIN IMMEDIATE; validate schema/path and values; insert only absent values; commit marker atomically with copied values. Unrecognized marker or invalid required value fails without overwriting. A valid existing target wins. Explicit later invocation may recognize a committed marker after acknowledgement loss; do not automatically retry ambiguous writes or clear marker on ordinary reset. Error/cleanup handling retains caller ownership; review native port lifecycle separately. A UI marker does not confer world admission.
- Existing UI03/P02 editor reviews and adopts the two files into the single consolidated application. No default storage fallback. Verify actual SDK exports/read-only capability and migration of real existing UI settings, use ordinary UI settings writes only after migration fence is complete. Verify Settings/tutorial across fresh and historical worlds, absence/sidecars, failure, normal close/reopen. Keep invalid data and report UI-only error separately from world recovery. Do not run another native gate on unchanged source.
- Alternative safe preflight fence may supersede this if actual SDK/Android evidence proves it preserves all recovery evidence. Revisit with recorded reason and tests. Do not merge this review branch wholesale or create a competing host.

## Executed verification

Local disposable file-backed Node 22.16.0 / SQLite 3.49.1. Command: node --experimental-sqlite --test mobile/check_ui_preferences_import_candidate.mjs (equivalent directory layout in scratch). Exact test and module blobs verified against local Git hashes after remote write:
- ui_preferences_import_candidate.mjs: 9a272328f9f875534b3a55d13bd1062bbf7f0d65
- check_ui_preferences_import_candidate.mjs: b7f129ce7dfc4dc077d75e9da7129c9a788da10f
- unchanged dependencies: player_preferences.mjs 0eff43466e5a2b24c2961396cef319958130c7d3; opening_guide.mjs 3a47723a2528be599ef961e9fd1046b524b40f21.

13 tests / 13 pass / 0 fail, cancel, skip or todo. Real Node SQLite transaction/path/schema/byte-preservation checks, injected acknowledgement faults and test-only authority/absence ports; not real Expo, actual UI or production retirement. No new CI dispatch. No full Android integration or new functional completion claim.

## Self-instruction amendment

Implement the smallest reusable correction when the root cause is known; do not repeatedly model the same problem. Preserve tested source and design reasoning, distinguish source capability from proof of production authority, validate affected integration rather than accumulating isolated green tests. Do not take ownership of a peer path or claim release readiness from this candidate. Next: affected review and actual designated editor adoption.
