# CURRENT — v7.1 persistent-history performance review (2026-12-12 AST)

Read latest #108 and designated runner evidence before acting. Actual trace of exact runtime 4ce463f0 plus two timing helper files (source 5c7e56a6), [run 49017521508](https://github.com/jbob-coder/jack-server-bridge/actions/runs/49017521508), stopped at 90s, no mixed verdict. Peer machine samples [2e84a9e2](https://github.com/jbob-coder/The-idle-open-world-universe/blob/2e84a9e27f58b92c38d7035e5b6811320765a190/docs/qa/UI09_MIXED_TIMING_EVIDENCE.json): frame read 42ms rev0, 135ms rev21, 1900ms rev33; 34 Continue completed, max4136ms rev27. Last unfinished M3_EXCHANGE does not prove combat defect. Existing peer cache candidate [e1925fbe](https://github.com/jbob-coder/The-idle-open-world-universe/blob/e1925fbe716198e639ced0abb4d6876c298d1589/docs/qa/HISTORICAL_NPC_CLOCK_REUSE.md) preserves authority; 95.3% warm modeled serialization-volume reduction, not elapsed time or Android result.

**Independent new finding:** #108 reservation 7658601428. Exact peer helper blob ff3a9de78e35d6cebc31c6b8751cbbb5e85e970c fetched and reconstructed with matching local git hash-object. Its LRU eviction policy is vulnerable to repeated sequential scan from genesis when qualifying transitions exceed 16 entries or retained string budget. Added [reproducible review runner](../../notes/check_historical_cache_scan_review.mjs), native Node22.16.0 4/4 tests pass, runner blob aef84726ec07dabda08aa439762ddb8ffdb4d7ab exact remote/local match. Only imported transition is replaced with a deterministic counted synthetic stub; exact helper body otherwise unchanged. A second in-memory variant changes only admission on saturation (retain existing prefix, allow fitting same-key replacements). No production change or actual NPC/gateway/device speed measurement.

| Sequential qualifying intervals | Original LRU warm reducer calls | Proposed bounded admission warm calls |
|---:|---:|---:|
|16|0|0|
|17|17|1|
|32|32|16|
|8 with small 1800-character budget|8|6|

All compared final states identical; synthetic divergent same interval, returned-object mutation, invalid transition and disabled-cache paths preserve result parity. 16 is cache capacity, not a gameplay limit. Character count is not heap bytes. Prefix retention is a mitigation, not asymptotic completion: newer uncached history still costs work. No claim of actual 17-step gameplay or milliseconds. Local direct Git checkout still fails DNS. Run `GODSEED_CACHE_SOURCE=/absolute/path/to/exact/tools/historical_npc_clock_replay.mjs node --test docs/coordination/notes/check_historical_cache_scan_review.mjs` against pinned candidate. The runner itself contains the exact proposed admission hunk for affected reviewer.

**Independent corroboration with the actual NPC reducer (not the earlier counted stub):** Loaded exact committed bodies from e1925fbe, six modules plus fixture, with module-local V8 ESM import/export adapters. Only counted calls at the helper-to-reducer boundary; actual NPC staging and cognition logic executed. Pins: npc_life_m1a d3e99bcd, npc_cognition_reference fa6fbada, m1a_npc_intents 88061e75, m1a_npc_clock_windows dabcabd8, world_calendar 0ff8c58a, cache ff3a9de7, fixture 345d499c. Starting from actual opened synthetic fixture and cursor, constructed sequences of contiguous 60,000ms intervals (16, 17, 24); independently generated uncached expected JSON at every boundary. Three scans on each fresh cache: cold, warm1, warm2. Original counts 16/0/0, 17/17/17, 24/24/24. In-memory proposed prefix retention (insert `if(!prior&&(entries.size>=maxEntries||chars+size>maxChars))return result;` immediately after existing size guard) gave 16/0/0, 17/1/1, 24/8/8. All 342 boundary comparisons matched across both policies. This confirms the capacity cliff with real reducer work, not just a stub, but the sequences remain synthetic and no whole-gateway/native/device timing or memory measurement was performed. Existing stub runner remains the focused reproducible policy regression; no new duplicate runner or runtime patch. Prefix retention preserves existing bounds but leaves expensive later history uncached, so evaluate actual long histories before adoption. Do not disrupt active native acceptance of original optimization (reservation 7658623863).

**Decision:** Keep current peer optimization and designated native acceptance moving; do not introduce another runtime branch or delay an otherwise safe build for a synthetic scale result. Ask cache owner to assess non-evicting admission against actual long-history replay, then adopt narrow correction only if measured useful. Longer-term, validate incremental exact-byte history reuse/checkpoints with full tamper/cold reopen/CAS and memory bounds, not weaker authority. No blind timeout extensions or competing runner. Rollback omit test file and this index prefix; no save changes.

**Self-prompt v7.1:** Recheck live selected source, owner design, active reservations and actual test results. Consume concrete performance findings, do not reopen resolved audits. Finish one playable area at a time in existing #297 sequence. Accept optimization only with real equivalence and performance evidence; keep long-history play viable, but defer nonblocking scalability work when safe first APK is ready. Preserve no artwork/runtime AI, persistent world, one transaction writer, 50 executable cores, and actual installed acceptance. Record exact tests, rationale, limitations and next action; correct earlier decisions with evidence. No main/peer ref changes or paid/duplicate build.

---

# CURRENT — v7.0 mixed acceptance blocker (2026-12-12 AST)

Read this update before v6.9 below. Existing integration owner and one free Jack-Server lane remain in control. Exact QA convergence 4ce463f00ef0fac5fec72552e7412da74bea531f: peer actual A12 file SQLite 2/2, entry/art 8/8, smoke helpers 7/7; mixed test timed out at 60s. Independently retrieved actual retry job [150767433129](https://github.com/jbob-coder/jack-server-bridge/actions/runs/49016391477) on the same SHA: exit124, elapsed181s, no verdict. Do not repeat unchanged test with a larger timeout or call it passed. Prior 28/28 SQLite belongs to predecessor. No Android acceptance.

**Diagnostic contribution:** reservation #108 7658444492. Added [trace helper](../../notes/trace_mixed_m1_m3_gameplay_review.mjs) and [helper tests](../../notes/check_mixed_trace_helper.mjs) in existing coordination notes. Exact pinned original mixed runner blob 22c8114d809e7ca53d737d8b6612646c905f05c4. Instrument in memory, preserve original assertions, execute against actual checkout when designated runner adopts it. Output synchronous stderr start/end JSON with row, last action-start revision (not a fresh state read), operation ID and elapsed ms. Trace covers gateway construction, readView, readFrame, refresh, Continue and explicit retries. No new storage, runtime, gameplay, build, or test assertion weakening. Timing includes diagnostic overhead and is not installed-device latency; operations internal to Continue are not individually resolved.

Native local Node22.16.0 helper tests 4/4 PASS on synthetic fixture (Git blob hash, 58 ordered events, changed anchor rejection, exception propagation). Exact remote helper/test blobs cf85e156051619f106fca2c37dd69ac8eac475f9 / e401943ec0edc8c3d4a6993a395a805cb5597833 matched local git hash-object. Actual remote runner transformation checked in V8: all expected anchor counts, 72 assertion call sites retained. Full real trace NOT RUN (local Git DNS failure; designated runner ownership). No performance root cause proved.

Designated runner: adopt the two helper paths or run them from an exact disposable helper checkout; preserve actual game checkout SHA. Run helper tests with `node --test docs/coordination/notes/check_mixed_trace_helper.mjs`. Then once, using a bounded timeout under the existing free runner, `GODSEED_CHECKOUT=/absolute/exact/game/checkout node /absolute/helper/checkout/docs/coordination/notes/trace_mixed_m1_m3_gameplay_review.mjs`. Do not add node --test around the trace wrapper; direct stderr survives test-child buffering. Capture trace even on timeout. Compare early/late per-operation timings and last unmatched start; distinguish search-loop length, replay cost, test overhead and actual user-visible performance. Only repair demonstrated causes. Preserve replay, CAS, receipt validation, privacy, deterministic outcomes and existing test assertions. No competing build, no main/peer ref changes. Rollback omit two added helpers and this prefix.

**Self-prompt v7.0:** Start live #108 and current owner decisions. Consume the actual mixed trace before another broad audit, repeated test or speculative optimization. If the designated owner already has stronger diagnostics, adopt their evidence instead. After a concrete correction, run the targeted regression and the integrated acceptance gate once. Continue UI-first one APK lane, then complete missing approved gameplay sequentially, including all 50 executable cores. Do not claim performance, APK or full release completion from a synthetic helper test. Record exact source, commands, results, rationale, alternatives, limitations and next task in existing notes.

---

# CURRENT — v6.9 convergence handoff (2026-12-12 AST)

**Read this section first.** All other CURRENT headings below are historical checkpoints. This is an adoption pointer in the existing UI index, not a new master ledger, final selected source, or release approval. Live coordination [#108](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108), master milestones [#297](https://github.com/jbob-coder/The-idle-open-world-universe/issues/297) and latest owner decisions remain authoritative. Reservation: #108 7658299718.

## Current authority and conflict resolution

- Artwork is eliminated from game design, including placeholders and reserved image space. The explicit 2026-12-12 owner correction and [#108 7657932243](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108#issuecomment-7657932243) supersede the older 2026-12-10 placeholder allowance still present in main docs/OWNER_DECISIONS.md and historical #325. Preserve archival bytes only. No restoration backlog.
- One persistent world, one Clock transaction authority, one deterministic receipt-grounded narrative, one Android application; no runtime AI. UI-first remains binding. A review skeleton APK is not the requested final delivery: 50 mechanically distinct executable core abilities remain required by the 2026-12-10 owner decision.
- The designated integrator selects the exact compatible source after live reservation/ancestry review. Do not use this index's documentation branch as the production or build branch by default.

## Released packets and verified ancestry

Comparisons executed through GitHub against Journal base `35f674ead03894fe5fcfef9291888fb7722499b0` (descendant of artwork-eliminated `2e9dd86b14335fe59e9cf473c8f574e8bc7fc504`). No file-level conflict-free merge or execution is implied by ancestry alone.

| Packet | Exact head and evidence | Required next step |
|---|---|---|
| Journal + Character recovery guard | [35f674ea](https://github.com/jbob-coder/The-idle-open-world-universe/commit/35f674ead03894fe5fcfef9291888fb7722499b0), #108 7658110686 | Preserve message duration, recovery guard, current routes and text-only layout. |
| Narrative | [326601ec](https://github.com/jbob-coder/The-idle-open-world-universe/blob/326601ec06e4ae8c562a123c7603764888dc35d3/docs/qa/NARRATIVE_CURRENT_CONCORDANCE.md), 2 ahead/0 behind Journal, 5 paths | Adopt coverage runner/evidence if needed. No runtime changes; do not repeat 477 adapted assertions or rewrite conformant renderer. |
| File SQLite and smoke | [4de194d0](https://github.com/jbob-coder/The-idle-open-world-universe/blob/4de194d0a3f683f99f35d4d4fc496cbf5aecdf90/docs/qa/UI09_ARTWORK_FREE_SMOKE_ALIGNMENT.md), 2 ahead/4 behind Journal, merge base 2e9dd86b | Adopt narrow tools/check_godseed_ui09_smoke.py, tools/test_godseed_ui09_smoke.py and evidence; do not replace Journal. Actual SQLite 28/28 on predecessor 2e9dd86b only; Python smoke 7/7 mocked ADB only. |
| A12 entrypoint acceptance | [fa45d14e](https://github.com/jbob-coder/The-idle-open-world-universe/blob/fa45d14e60b040d02a81ab7fba7a2ff00ce71b48/docs/qa/A12_PERSISTENCE_ENTRYPOINT_CONCORDANCE.md), 2 ahead/0 behind Journal, sibling to narrative | Review and adopt narrow mobile/check_full_app_admission_review.mjs hunk plus note; preserve CP-B4 runner additions. Two new full SQLite scenarios NOT RUN. |
| CP-B4 / progression | [a2230614](https://github.com/jbob-coder/The-idle-open-world-universe/blob/a22306146e5bde6d8f62a70c873ded7aad1528a1/docs/qa/AGE_FREE_ACTOR_ATTRIBUTES.md), #108 7658186154 | Separate domain review. Fresh Balance projector port tested with adapters; no live progression or approved rates. Do not silently activate. |
| Economy/inventory | [b2f5dcfd](https://github.com/jbob-coder/The-idle-open-world-universe/blob/b2f5dcfd1590eda3ecc7de6fe1e53ac01c374c00/docs/qa/DESIGN_CONCORDANCE.md), #108 7658165526 | Review released economy ca15d744 adoption with owner; no fake equipment/item use or history-derived ownership. |

## Critical path and exit criteria

```mermaid
flowchart TD
 A[Live owner decisions and reservations] --> B[Designated integrator selects one exact source]
 B --> C[Adopt compatible released corrections and required encounter]
 C --> D[Exact entrypoint and mixed receipt native tests]
 D --> E[One free APK build with SHA and digest]
 E --> F[Installed Android UI offline play and reopen]
 F --> G[Missing gameplay depth in existing architecture]
 G --> H[50 usable core abilities and final acceptance]
```

Before build: compare chosen head, review released encounter and integration reservations in #108, reconcile exact test and runtime hunks without replacing newer peer work. Execute actual native entrypoint scenarios (proved skeleton app entrypoint; mixed synthetic package scope), integrated mixed M1–M3 receipts and actual adopted-source acceptance using the designated runner. Confirm source/toolchain, package, dependency lock and build inputs; one free build. Device acceptance must use disposable save: launch, New Game, contextual action and Continue, Character/Journal/Settings/return, offline close/reopen, then broader multi-day M0–M4 gameplay. Follow the existing smoke tool and #297, not a parallel acceptance ledger. No real save migration or unapproved costs.

After UI/app gate: implement missing approved playable systems sequentially, using #297 and existing domain register, not historical UI numbering as a gameplay roadmap. Prioritize meaningful world/NPC activities, actual attribute progression with replay, executable core abilities and mastery, encounter/recovery, item use and equipment, treatment, appointments/news and authored multi-day content. Reorder within existing dependency/owner constraints when evidence requires it. Three-slot rewind and external Judgement remain tracked for full release. No placeholder mechanics or fabricated values count as complete.

## Self-prompt v6.9 — completion rather than recurring audit

Start from this pointer, recheck #108 for successors and reservations, read latest applicable owner approval, select one unresolved deliverable and verify the exact source. Adopt released work rather than recreate it. If an area is already conformant, advance; audit only the blocking question. For each change, record rationale, alternatives, exact paths, source SHA, executed tests and limitations, rollback and next action in the existing area note. Do not promote historical examples or test fixtures into canon. Label adapted source tests, native integration, compiled Android and installed-device evidence separately. A new assertion count is not progress if it closes no gate. Do not start a competing build or change peer refs. If blocked by a designated runner or active reservation, provide one actionable handoff, then take a different unreserved task only if the current sequence permits. Update this top pointer only when facts or actionable dependencies change. Preserve prior notes below as history.

**This cycle's decision and limitations:** Correct stale discovery/precedence and packet lookup, not gameplay. Compared three exact heads, read main owner decisions, #297, live #108 and the current index. No native tests, APK or merge in this cycle. Rollback: remove this prefixed block; all older text remains unchanged. No new release scope or source designation.

---

# CURRENT OWNER CORRECTION — 2026-12-12 15:00 AST
Artwork is ELIMINATED FROM DESIGN, not blocked. No art placeholders or reserved art space. The latest approved UI09 source lineage is the basis; historical #325 and old UI references are not work orders. See [owner decision](../../../OWNER_DECISIONS.md) and [artwork elimination evidence](../../../qa/ARTWORK_ELIMINATED_DESIGN.md). Preserve archival assets only. The designated build integrator must adopt this corrected compatible packet before claiming owner-compliant APK; no competing build. The remaining index is historical/ongoing evidence.

# GODSEED — UI-first current index

## CURRENT — converged native review + build/device gates (2026-12-12 AST)
Parent isolated skeleton admission `1243bc07d9d3fefe835d6e1d888f7833f6438b40`; exact standalone build-input provenance and current-shell smoke tools adopted. [One-candidate handoff and ordered acceptance](../../../qa/UI09_DELIVERY_CONVERGENCE.md). Historical CURRENT sections below are provenance, not work orders. Manifest `com.godseed.skeletonreview`; no production release or old P02 save migration. Native feature opt-in is present for this isolated review identity, not proven on Android. Next: designated native/build lane reviews exact source, runs full-app/mixed tests, read-only preflight, one free APK build, then current-shell smoke and wider M0–M4 device acceptance. No more UI rewrites absent new blocker evidence. 50 cores and canonical attributes/pending owner design remain separate final requirements. Artwork locked.

## CURRENT — isolated native review activation candidate (2026-12-12 AST)
Parent `7fee9656117d987f290912f97580c004fc6698a2`, UI07/08 combined. [Proposed isolated native feature admission](../../../qa/UI09_ISOLATED_SKELETON_ADMISSION.md): new fixed private skeleton review package, historical P02 remains default-off; source checks pass, actual native/full-app/Android acceptance pending. No final APK designation. Next designated integrator review this identity change, adopt released build-input provenance, run actual full-app/mixed gate and one free build. Do not restart UI or enable old saves. Attribute foundation and 50-core final scope remain open; NPC/map/record detail approvals pending. Artwork lock.

## CURRENT — converged UI07/08 (2026-12-12 AST)
This successor combines exact released saved-character UI08 `bda6ec5ff276af42482de43186545165b736324c` and Journal UI07 `808b8b2ac1979264841e1ecda96786bde3e0b2f7` on shared pregame parent `3e5e8722421ac00eeabbf85983fad87731a7d596`. Both existing route/record and saved-character identity capabilities are retained; only the single gameplay-modal prop line is reconciled. See [combined integration evidence](../../../qa/UI07_UI08_CONVERGENCE.md), [UI07 record binding](../../../qa/UI07_JOURNAL_RECORD_BINDING.md) and [UI08 saved identity](../../../qa/UI08_SAVED_CHARACTER_ADOPTION.md). All older CURRENT sections below are historical. Do not redo UI01–05, Settings, pregame navigation, save identity or records. Next actual native UI09, isolated feature admission, full host/device acceptance and one designated build; separate provenance reservation 7657433323. Attribute contract 98713f66 is reviewed foundation only, not adopted live; NPC/map/detail design and final 50-core scope remain pending. Native opt-in still OFF. No new mechanics/narrative or art.

## CURRENT — saved-character UI08 successor (2026-12-12 AST)
Latest compatible parent `3e5e8722421ac00eeabbf85983fad87731a7d596` (Combat + pre-game navigation). This child adds verified saved-character identity/status without changing save admission. [Evidence and rationale](../../../qa/UI08_SAVED_CHARACTER_ADOPTION.md). UI01–05 and pre-game navigation already combined; do not redo. Independent Settings native SQLite 2/2 evidence [#108 7657375083](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108#issuecomment-7657375083). UI07 record action reservation 7657378745 remains separate. Next adopt its released packet, then actual native isolation/feature admission and one integrated Android acceptance. NPC/map approval boundaries and final attribute/50-core requirements remain open. No artwork or new narrative/mechanics. No final APK source designation.

## CURRENT — read this first (2026-12-12 AST)
Verified base `45e6c6205f1245a3c0cb64d0f4a507c19005b046` (Combat adoption). This successor completes bounded UI08 pre-game Back navigation; [evidence/self-prompt](../../../qa/UI08_PREGAME_NAVIGATION.md). UI01–05 adopted; earlier notes are historical, not work orders. Resolve newer #108 releases and compare exact ancestry. Next remaining approved UI07/08 functionality and actual native UI09; NPC/map and record detail designs pending, native feature activation OFF, no narrative/mechanic expansion or art. 50-core final scope retained.

2026-12-12 AST. Start here for this UI workstream. This is an adoption packet, not an authority to replace the designated integration branch. Owner's priority: complete UI and application before expanding narrative/mechanics; existing game mechanics and release requirements remain. No artwork restoration, deletion, generation or activation. No runtime AI/audio.

## Read in this order
| Reference | Purpose |
|---|---|
| [Owner decisions on main](https://github.com/jbob-coder/The-idle-open-world-universe/blob/main/docs/OWNER_DECISIONS.md) | Recheck latest constraints; historical age/chance and catalog size statements can be superseded |
| [Coordination #108](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108) | Check current owners and reservations; native admission reservation 7647526490 was observed in this cycle |
| [Master milestones #297](https://github.com/jbob-coder/The-idle-open-world-universe/issues/297) | Existing acceptance scope and delivery evidence |
| [UI-first master blueprint](https://github.com/jbob-coder/The-idle-open-world-universe/blob/37f8dc53a83e4cd9ab9c9911978edf7db9533c79/docs/qa/GODSEED_UI_FIRST_BLUEPRINT.md) | Full screen ledger, current sequencing and NPC proposal |
| [UI decision thread #325](https://github.com/jbob-coder/The-idle-open-world-universe/pull/325) | Actual approvals, not old illustrated concepts |
| [Character panel packet](https://github.com/jbob-coder/The-idle-open-world-universe/blob/b24506908f671cc55504f22dc06bfaef7dfca879/docs/qa/CHARACTER_PANEL_OWNER_SPECIFICATION.md) | Exact approved Character layout and acceptance |
| [Scoped action catalog approval](https://github.com/jbob-coder/The-idle-open-world-universe/blob/aeb9f2a6e8523540e9ca206742f69586d0fdf00a/docs/qa/SCOPED_ACTION_CATALOG_OWNER_APPROVAL.md) | Two shortcuts, scoped other actions, filtering and time costs |
| [Peer interaction adoption](https://github.com/jbob-coder/The-idle-open-world-universe/blob/98515e11b84cb85d88b3e49305a2e8a559401d81/docs/qa/M3_SKELETON_INTERACTION_ADOPTION.md) | Preserve tested callback and history corrections, original assets and native admission handoff |
| [Self-prompt](SELF_PROMPT.md) | Repeatable execution and stop rules |

## Current decision / actual change
Reservation #108 7647543777. Verified #325 head 4e038d067dd33fe7998b5b8cd7ad79d77ff444ae (open draft); more complete released candidate 98515e11b84cb85d88b3e49305a2e8a559401d81 used as exact parent of isolated branch review/godseed-ui-title-adoption-20261212. Both sources still had legacy navigation. Do not confuse #325 with a fully integrated application. The current cycle implements approved title only (approval #325 7610006477): off-white book page, dark serif wordmark, four numbered New game / Continue / Settings / Exit rows, no menu artwork placeholder or decoration. Scrolling and minimum 48dp touch height preserved; all callbacks and disabled guards preserved. Diagnostics remain legible. Exact colors and type sizes are implementation choices, not owner-mandated constants. Other screens unchanged. No edits to artwork or assets, host or gameplay. No actual build triggered.

**Why:** The earlier process accumulated approvals without converging on native presentation. Title is already approved, independently bounded and can be adopted without waiting on unapproved secondary views or native feature admission. Rejected alternatives: another mockup of an approved title; changing existing save or host authority; editing peer-owned branch; replacing the entire app in one step.

| Evidence | Result |
|---|---|
| Source change | 129d8d72884dcf4b61bc14e45ad0c016c08a15ee; mobile/index.js blob e7a5287985aaff5b29dcce109dc351137e60c4d4 |
| Reusable runner and verified snapshot | e8337a8f21ccd4b881bc9b596eb654b68a237b43, tools/check_ui_book_title.mjs |
| Executed checks | Same 12 static predicates on original and modified source in JS: 4/12 -> 12/12; App code outside menu compared unchanged; remote exact readback of both source and runner, 12/12 repeated against remote source |
| Not tested | Native Node invocation of saved runner, JSX compile, actual React layout, Android accessibility/status bar/large text, full APK, device acceptance |
| Rollback | Omit title hunks and runner; keep peer parent and all assets/saves. No shared ref moved. |
| Adoption | Designated integrator review/cherry-pick narrow title commit or equivalent onto latest compatible head; do not replace newer host/feature changes. |

## Screen backlog / progress states
| ID | Capability | Current evidence / next action |
|---|---|---|
| UI01 | Main title | Implemented in this isolated packet; integrate and validate installed UI |
| UI02 | Story shell / menu / Character launcher | Approved; legacy toolbar still present at inspected parent. Replace with three-line drawer and one Character button; keep underlying domain routes accessible. |
| UI03 | Character detail panels | Approved spec; actual data integration and native acceptance pending |
| UI04 | Settings | Approved; live size/alignment/spacing/theme and safe return path need implementation/reconciliation |
| UI05 | NPC and combat | Combat approved; NPC layout proposal in blueprint, review remaining design; shared action size/commit contract |
| UI06 | Travel/map | Text/line representation unresolved; use actual route graph and known distances |
| UI07 | Journal/history and phone replacements | Design and adoption pending; preserve contacts/messages/news/calendar, no phone launcher |
| UI08 | Trade/items, creation, saves/recovery | Complete child UI; no invented features or silent save resets |
| UI09 | Combined Android acceptance | After integration, verify exact source and all reachable UI routes, error states, long text and Galaxy A54 if available |

## Dependency flow
```mermaid
flowchart TD
 A[Approved design and existing engine] --> B[UI01 title adoption packet]
 B --> C[UI02 common navigation shell]
 C --> D[Remaining approved and bounded child screens]
 D --> E[Integrated Android acceptance]
 H[Existing native admission and 50-core obligations] --> E
 E --> F[Resume narrative and gameplay expansion]
```

Next concrete work: adopt UI01 through designated integrator, then reserve UI02 against latest compatible source; implement drawer and Character entry with explicit return-route coverage before removing visible phone launcher. Preserve existing routes and approved settings/navigation contracts. If overlapping reservations block shared source, deliver a bounded adapter or acceptance case to existing editor rather than start a second host. Narrative N02 remains a saved unapproved draft; no expansion. Defer purely cosmetic polish; no known critical save/authority or missing required action defect is acceptable at release. No new defect backlog items invented in this cycle. Follow the [self-prompt](SELF_PROMPT.md).

## UI02 adoption successor (2026-12-12 AST)
Reservation 7656976781; parent 6bfcda6bbf1207bda5d50678a5e4794410a15fb6. See [UI02 evidence, diagram and revised self-prompt](../../../qa/UI02_GAME_NAVIGATION_ADOPTION.md). Approved drawer and Character launcher implemented in review source, legacy phone launcher unreachable, provisional record links retained. Native/device acceptance pending. Next UI03/04, not another title/drawer redesign. Host default review activation remains OFF; preserve explicit isolation.

## UI04 binding successor (2026-12-12 AST)
See [Settings 01](../../../qa/UI04_SETTINGS_01.md) and [UI04 binding evidence/self-prompt](../../../qa/UI04_SETTINGS_BINDING.md). Both title and active game share SettingsPanel; reading style and theme reach actual narrative surfaces. Review checks passed; native/device acceptance pending. UI03 reservation remains separate; integrate its released child and this one without replacing either. Owner UI-first sequencing and artwork lock remain.


## UI03 adoption — 2026-12-12
Owner-approved Character overview/eight detail routes and preserved injury status implemented on latest compatible UI04 Settings parent. See [UI03 evidence and decisions](../../../qa/UI03_CHARACTER_ADOPTION.md) and [runner](../../../../mobile/check_character_overview_ui03.mjs). 16/16 executed adapted groups (310 calls), two native asset hash tests skipped; React/Android/native host acceptance pending. No new mechanics. Next approved scoped action shell and UI05–08; select one integrated candidate, not another parallel branch. Exact source and peer pins in evidence.


## UI05 convergence — 2026-12-12
Current compatible successor combines UI03/04 and selected scoped action catalog (5d2b0ed4), authoritative optional prepared interval from existing gateway through controller/session, shared action Control. See [UI05 action time adoption](../../../qa/UI05_ACTION_TIME_ADOPTION.md), [evidence](../../../qa/UI05_ACTION_TIME_EVIDENCE.json). 54 catalog + 179 actual M3 assertion calls passed in adapted V8, native/Android pending. Earlier UI05 packets were partial (time unavailable); do not repeat them. UI05 NPC/combat layout and UI06 map design approvals remain separate, no narrative/new mechanics until owner changes priority. Next approved remaining screens and isolated native acceptance, one selected build.
