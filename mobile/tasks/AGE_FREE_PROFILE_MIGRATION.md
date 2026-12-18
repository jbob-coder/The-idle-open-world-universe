# Age-free profile transition — candidate and blocking dependencies
2026-12-01; source #247 exact 8a85d21b35a32fbf9fafa2b255b96cc13e626794; authority #249 exact 2bb74cc4c71441e7c662c672cab034a1c1434937 (no age or aging, meteor impact awakening, no serum). This work is non-live; not an approval or save migration.

## Actual dependency audit
| Source / blob | Conflict or boundary | Required action after review |
|---|---|---|
| mobile/character_draft.mjs / 71ae8c7faecc7da7ad912b7aa587a18046feb29b | age stage; v1 exact eight fields; v1 validation and new game admission require age | versioned v2 seven fields, separate legacy reader from new creation/attach admission; no v1 writer |
| mobile/CharacterPanels.js / 68407630da3e4f3dbcce060681aceb80698b69a8 | age input/review/status, hardcoded identity step indices, age-derived baseline | remove age stage/display; derive step navigation from IDs; unavailable baseline until non-age policy approved |
| mobile/index.js / f7d625ef8281a6fc791f513dfc69f56544958589 | saved characters display starting age, open/create/attach pipeline | remove display; validate new profile before database open; preserve recovery guards |
| mobile/initial_human_attributes.mjs / ca0ac719cb0e5482c4cee817a5fddbde1a195001 | age bands, age seeded hash, provisional age-five flag | retire live age-based projection; reviewed independent baseline required; do not carry age-derived values as proxy |
| mobile/preview_store.mjs / 53baa004f44da5402ed0c42888fa9ec5496ff4ab | separate canonical JSON + SHA256 profile row, world checkpoint separate, exact validator, version 1/2 databases | version dispatch, validated CAS migration of profile bytes/digest only, preserve world checkpoint bytes/revision/history, no profile synthesis |
| mobile/saved_previews.mjs / d4a2e8a506952383162100066975b1c2b9a0393e | read-only menu receives whole profile | return age-free scoped projection; menu must not migrate or clear journal |
| mobile/native_preview_store.js / c954fa1898bd0633b2881cdd2b06e2654a79ae2b | Expo SQLite adapter | same transactional semantics as Node; test normal close/reopen, failures and recovery, no destructive operations |
| data/npcs/m1a_synthetic.json / b26c80dc296bbb6821b511a49d97a2e076ad08e5 | birth_civil and FIX-H-BIRTH history bundled in active preview fixture | 02/01 trace initialization validators and persisted fields; version replacement preserving actual qualification/residence/work facts, no birth or age proxies |
| #244/#246/#248 | inactive natural Balance candidate depends on birth and age40 plateau | do not integrate or enable age-based reward; retain unrelated receipt fixes and redesign policy without age |

## Candidate conversion
mobile/age_free_profile_candidate.mjs uses exact old validator and non-age stage validators for v2. It accepts validated old or new profile or null, returns an independent seven-field v2 object, preserves name/alias/background/custom/allocation/alignment, discards structured age, never computes attributes, rejects unexpected fields and malformed input. No app or storage import. User-authored free text is preserved verbatim; it may contain age references. This candidate therefore does not certify free-text content or full no-age compliance. Review non-destructive handling of free text before live migration; do not silently rewrite user prose or retain explicit age as a gameplay mechanism. Historical source records are not active gameplay state. No new birth or age-derived proxy.

## Verification
Exact test source 19b687a04173734a7d34cd83b9e9e9146767146f; code blob 2ac32b153bbef9c0f3e956b7c9d131646b9fce6f and test blob e8dbb1c7a783f8733c535ffc1d678f4b2904a1b1. Executed committed source with V8 import/test/assert adapter: 5/5 groups, 56/56 assertions (4 baseline, 5 preservation, 16 age invariance/no proxy, 5 idempotence/null/legacy, 26 malformed rejection). Actual Node command `node --test mobile/check_age_free_profile_candidate.mjs` NOT RUN here; SQLite, native/device and APK NOT RUN. No real saves accessed. No live age removal claimed.

## Proposed migration gate for 01/04
1. Validate existing database identity, version, journal, profile checksum, canonical bytes, world checkpoint and receipt replay. Refuse corrupt/unknown input, leave it untouched. Never treat a missing profile as a new world. Resolve pending actions before profile migration.
2. In an approved write transaction with expected original profile bytes/digest, convert using accepted v2 schema and write only the profile row and required version marker. On failure rollback; no partial update, world tick, RNG, receipt, reset or erase. Keep old validators for historical reads only. Explicitly review retention/backup handling: a legacy copy containing age cannot be active gameplay data; no silent deletion or promises of secure erasure.
3. Verify v2 digest/bytes, unchanged world identity/revision/receipts and pending journal, exact repeated migration result; normal close/reopen through both adapters. Prevent old-version downgrade/writer from overwriting v2. If unavailable, expose recovery-required state rather than generate a profile.
4. Coordinate NPC fixture/validation and actual stored state, age-free starting attributes/eligibility and meteor-impact chronology separately. Do not invent timing, range, chance or canonical HP. No runtime AI.
5. Adopt reviewed compatible code in a coordinated build, no duplicate APK. Tests: new/attach admission, corrupt digest, stale CAS, injected failure/rollback, unchanged checkpoint hash, duplicate migration, old DB v1 no profile, NPC date removal and no age-derived UI. H1 #250 remains independently review-gated.

Next executable increment: review and implement versioned profile storage admission/migration on synthetic SQLite databases before connecting UI; 02/01 own NPC birth-state migration. No forced termination, real save manipulation, shared branch changes or spending.
