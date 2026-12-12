# CURRENT amendment — GS-QUEST-001 independent contract review (2026-12-12 AST)

Responds to requested independent review of [451b7063](https://github.com/jbob-coder/The-idle-open-world-universe/blob/451b7063a178aafc479ff5ab136e59bcaa8abeb2/mobile/tasks/CHAPTERS_AND_QUEST_JOURNAL.md), #108 7659022194; own review reservation 7659094337. Conditional engineering concurrence with one review appointment, same Clock/CAS, no reward and scoped Journal; implementation approval and fixture consent policy remain with affected owners. Do not implement a second timer/quest writer or change current APK gate.

Actual source inspected on combined 4594f6eb: gateway 48f63002, calendar 0ff8c58a, cognition fa6fbada, ordinary conversation 4b149f2e, age-free fixture 345d499c. FIX-W at LOC-0003 is an existing synthetic NPC, not new canon. Actual name/relationship disclosure precedes known-contact access. Current conversationWindow aligns a request to next 5000ms window relative to world opening, then consumes another 5000ms. Ordinary TALK has no quest deadline. Work reservation produces actual refusal through cognition. No future occupancy booking is provided by this fixture.

Executed 17/17 adapted V8 checks using actual calendar, cognition, conversation/replay and fetched fixture, constructed scoped NPC/greeting and supplied workReserved/allocations. Example proposed window [opening+60000, opening+120000) ms (synthetic only). Request at +59999 aligns to +60000 and resolves +65000; +110000 resolves +115000; +110001 aligns +115000 and resolves exactly +120000; +115000 also resolves +120000; +120000 resolves +125000. Ordinary conversation succeeds in all nonworking examples; working example refuses. Replay results agree; foreign epoch/recipient and future greeting denied. Saved equivalent native runner tools/check_quest_conversation_boundary_review.mjs, commit 3a9153b622e94cbbc1e2fd8511bfd6cf671f0846, exact readback blob 6736b70e59bf4129e32c14bb1ad287d68fd7af49. Node native runner NOT RUN (local Git DNS failure, Node22.16.0 available). No actual appointment, gateway CAS, SQLite, app, NPC clock execution or Android in this cycle.

Required clarifications before coding Q01–Q08:
1. Define separate authored appointment action vs ordinary TALK; use actual aligned encounter start and resolution, not tap time or request time. Explicitly decide whether pre-window request that aligns exactly to opening is eligible. Recommend require prepared appointment action with request >= window start, actual occupancy inside window and resolution < end; ordinary early TALK never completes appointment. Add Q03/Q06 exact-start, start-1ms alignment, end-10000, end-9999, end-5000, exact-end cases. If work wins, retain scheduled state unless explicit authored closure; no forced NPC participation.
2. Resolve expiry as part of every committed interval (not UI, real time, or separate writer); if end reaches deadline, expire once, then no completion or reward. Distinguish offer acceptance deadline from attendance deadline; for first slice avoid extra deadline unless explicitly reviewed. Record terminal transition identity and evidence in same CAS, reconstruct every interval from pinned definition; do not trust persisted quest head. Existing NPC fixed 5s windows have max 360 per stage and no external appointment reservation; do not claim booked availability or introduce mandatory NPC schedule. Explicitly test actual available/refused outcomes under Clock, not just injected work flag.
3. Add exact instance identity/definition version, known NPC/place and consent receipt binding, accepted window and terminal outcome to reviewed replay contract; reject unknown versions, future/foreign receipt, forged state, replayed command, stale revisions, duplicate completions and reschedule without consent. Reuse existing scope and preserve old save format with version-gated absence. Show only consented/public facts; current Journal navigation supersedes historical phone wording. Verify successful actual gateway+file SQLite close/reopen on same integrated source before Android. No new reward, core, or canonical schedule here.

Next self-prompt: hand reviewer evidence to GS-QUEST-001 owner, who owns design reconciliation/implementation. Do not treat this as appointment tests or product completion. Latest coordination reports Contact Bias final roster HOLD (ordinary M3 unchanged by core metadata, e5e644b), interrupted work review 860d70ff detached only; Echo retirement d55da33c still lacks native-input exclusion. Preserve one APK lane and avoid more audits of unchanged source. Rollback omit reviewer runner and this note.

---

# CURRENT amendment — first-play instructions corrected (2026-12-12 AST)

Reservation #108 7659035698, own completion-index branch from e8742a02. Actual current combined review 4594f6eb (not designated APK) has identical original four source/test blobs and two dependencies to this branch. The first-run introduction and tutorial still explicitly told the player to check/use the removed phone UI. Actual mobile/index.js a6d585d4 displays Character and a Journal destination in Menu; passive navigation has no clock/action writer. Latest owner phone-free decision supersedes old phone copy. Corrected only two strings: common location introduction and guide instructions now name Character, Menu > Journal; Continue still commits choices. Retain existing reading-only page IDs, guide preference key, selection, movement validation and time behavior. No change to receipt renderer, state, saves, art, App, routes or gameplay rules. Alternative rejected: restore phone or add tutorial systems to compensate for outdated text. Nonblocking copy: do not delay/rebuild an already selected APK solely for this.

Exact source/test commit cd2e21952ccfec4a9c84f26d4dc7f3cc046892e3; four changed blobs read back:
- mobile/b2_introduction.mjs cf603651ec38c9cddd65d9cedff0f17c9b4fd9ac
- mobile/opening_guide.mjs 957ea2d73e7a3c160eadfb7c8fdea90a4484ddb2
- mobile/check_b2_introduction.mjs 186c46c6d5d8f972088338df94b9dc33878d85ba
- mobile/check_opening_guide.mjs b92c0307164310f3fdbaf8ecfe9f01064a23a9f9

Actual existing two runners plus two new regression groups executed with fetched source in V8 (ESM/test/assert adapters, JSON clone for plain fixture, actual StreetHop functions and actual extracted OPENING literal): baseline 25/27 groups, 161 assertion calls, both new tests fail; corrected 27/27 groups, 182 assertion calls. Reverse each string substitution restores original exact source. Native Node runner, React Native render, Android, actual save and APK NOT RUN. Command for designated integration: `node --test mobile/check_b2_introduction.mjs mobile/check_opening_guide.mjs`. Rollback omit four paths/hunks only, no save migration.

Other live progress: retirement owner released d55da33c (#108 7659002522), removed Echo review implementation from own branch, but legacy pinned pilot data unchanged; release-input exclusion gate below still unresolved until current native input/pins corrected. Contact Bias value review, interrupted work and quest design have separate owners (7659012152, 7659014200, 7659008890); do not duplicate. Quest proposal 451b7063 is documentation, not implemented. No new skill accepted merely from design register. Next: designated integrator may adopt two copy hunks and runners on compatible source, complete pending actual native/integrity/Android gates; move to first unreserved mandatory capability, not more conformant UI audits. Preserve earlier records and no competing build.

---

# CURRENT amendment — excluded core release inputs, 2026-12-12 AST

Latest explicit owner correction relayed in [#108 7658945358](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108#issuecomment-7658945358): eliminate/ban Echo Census (AB-00002); no further development, adoption, activation or renaming to evade removal. Preserve history and existing saves. Evaluate fun, practical text-RPG use and implementation complexity before further ability designs. Thermal Relay and other unadmitted candidates require value review, not automatic activation. 50 distinct executable cores remains current delivery scope.

New combined candidate [4594f6eb](https://github.com/jbob-coder/The-idle-open-world-universe/blob/4594f6eb2780ff0e7ec2a971edca197c404b7bc1/docs/qa/M1_ENTRANCE_CURRENT_ADOPTION.md) contains compatible economy/custody, UX and entrance changes; peer 32 adapted assertions, not actual native/SQLite/Android acceptance. Not designated APK.

## Concrete exclusion gate
Reservation 7658968658. Inspected exact native composition ab581741c3bdfaed66f540860bd7b83d3821bd69 on combined 4594f6eb. Its three actual imported JSON inputs match this branch byte-for-byte by Git blob identity:
- Catalog 3b21da26985707e284441ca394f5f8b7b0904dfd includes AB-00001, AB-00002, AB-00003.
- Mastery policy ff99ff77703f577031f61bd735cb1f78329ce9e9 includes AB-00002 and its N01/N02/N03 techniques.
- Scene 097a939fe2badf8bb19f6556ddbb32cc732bfabe binds only AB-00001. Existing awakening factory maps all catalog cores into its acquisition registry; its particular authored scene is restricted to AB-00001. Thus active native input exclusion is not met, but Echo playability or installed APK inclusion is NOT demonstrated.

Saved independent static Node runner [tools/check_owner_excluded_core_release_inputs.mjs](../../../../tools/check_owner_excluded_core_release_inputs.mjs), commit cbaf71ff86e9431b4f96aef6ffafdfde368e0972, readback blob acdd26089b266f4780cbee7a19ed935222199303. Executed the exact check function in V8 against actual fetched native source and three JSON bodies: 1/3 conditions met, 2/3 fail (catalog and policy); scene passes. Synthetic filtered inputs 3/3, demonstrating the test distinguishes excluded IDs, not demonstrating a corrected runtime. Initial control harness used unavailable structuredClone; corrected to JSON roundtrip and reran. Native Node runner NOT RUN; run `node --test tools/check_owner_excluded_core_release_inputs.mjs` on corrected candidate. Scope: direct native JSON imports, not a full dependency/bundle scan, not semantic detection of renamed ability, not proof of admission for other cores or 50-core readiness. Intentionally red on current inputs; do not add to a passing claim.

## Resolution / next self-prompt
Do not alter retirement owner's branch or adopt Echo packet 4aab89387. The retirement/design owner and designated integrator must reconcile active catalog and policy, canonical SHA-256 pins in mobile/skeleton_feature_review.mjs and Git blob pins in tools/b2_verified_ability_page.mjs together; a deletion alone will break current digest checks. Keep historical definitions/readers as necessary for non-destructive save compatibility; no resurrection under another name. Review the allowed admission set; don't auto-approve AB-00003 merely because the filtered control passes. After reviewed correction execute exclusion runner plus actual acquisition/status/replay, affected entrypoint and file SQLite checks; confirm actual bundle and installed device as applicable. Adopt into one exact candidate; no competing APK. No runtime, existing policy, catalog, scene, save, build or peer refs changed here. Rollback omit this independent runner and note. Proceed to missing gameplay rather than repeat unchanged exclusion checks.

---

# CURRENT — completion gate handoff (2026-12-12 15:59 AST coordination snapshot)

Documentation-only reservation #108 7658848000; isolated parent b613fb5a19e5ab600ea28d4787ecad717cfcc232. Not the selected APK source or a new ledger. Recheck live [#108](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108) and [#297](https://github.com/jbob-coder/The-idle-open-world-universe/issues/297) before execution. Existing CURRENT sections below retain historical evidence, not current work orders.

## Read first: design precedence
- Read main [owner decisions](https://github.com/jbob-coder/The-idle-open-world-universe/blob/main/docs/OWNER_DECISIONS.md), plus the newer explicit artwork elimination decision [review source 2e9dd86b](https://github.com/jbob-coder/The-idle-open-world-universe/blob/2e9dd86b14335fe59e9cf473c8f574e8bc7fc504/docs/OWNER_DECISIONS.md) and live #108. Main blob ff81735a still ends at Dec 10 placeholder allowance; candidate blob b7347b1d contains Dec 12 superseding elimination. No art slots or future restoration backlog; preserve archive bytes. Root README blob 40c1747f on parent contains historical age/chance/preselection and 10,000-ability claims; not current requirements. #297 historical phone/consumed-fragment wording must likewise be read against newer authority.
- One Clock/writer, no active age or runtime AI, one acquired core, guaranteed eligible activation; current APK target 50 distinct executable cores (not 10,000, not merely catalog names). Retained inert meteorite custody replaces deletion interpretation (released corrected packet below); no new balance or mechanics established here. Preserve phone-free latest UI, text-only authored receipts and actual NPC/world rules.
- Use existing [area concordance](../../../qa/GODSEED_DESIGN_CONCORDANCE.md), [self-prompt](SELF_PROMPT.md), #326 domain register and #297 milestone ledger. Do not create another backlog. Archive older references; designated integrator should reconcile active startup wording after adoption without erasing provenance.

## Latest packets (observed #108, exact evidence pointers)
| Scope | Evidence and action |
|---|---|
| Optimized native M1–M3 | Existing reported run 49018240158, source 44d6cf0756639f4f744109663ca374abcfc5f798, 1/1, 60 commits, 59.4s. No repeat on unchanged source; not final APK. |
| Warm-cache adversarial | [b613fb5a runner](https://github.com/jbob-coder/The-idle-open-world-universe/blob/b613fb5a19e5ab600ea28d4787ecad717cfcc232/tools/check_warm_encounter_cache_integrity.mjs), released 7658763436; actual native runner NOT RUN in this audit. Active warm-cache/scroll adoption reservation [7658780768](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108#issuecomment-7658780768) owns execution. |
| Economy and retained custody | [5e3780cd](https://github.com/jbob-coder/The-idle-open-world-universe/blob/5e3780cd926200f715a5d24f82aa218285fe322d/docs/qa/ECONOMY_INVENTORY_CURRENT_CONVERGENCE.md), released 7658788293; reported 28/28 adapted V8, not gateway/native. Adopt exact compatible hunks; retain private provenance, finite stock, inert ownership. |
| Character scale and recovery UX | [8c320355](https://github.com/jbob-coder/The-idle-open-world-universe/blob/8c3203556144754169950b402928c19d3608f0f1/docs/qa/PLAYER_FLOW_APK_ACCEPTANCE.md), released 7658785026; reported 25+11 adapted assertions, not rendered Android. |
| CP-B4, entrance, host, entrypoint/SQLite | Separate reservations; follow live coordination and earlier exact index entries below; do not infer activation or bypass unresolved genesis/replay or single-writer gates. |
| M4 / 50-core delivery | Exact converged source not designated by this audit. Installed Android D01–D12 and 50 real executable cores not evidenced here. A smaller internal APK is not final delivery. |

## Warm-cache test review (static findings, not demonstrated runtime defects)
Inspected actual runner blob c50983743f8bb214c7e3d2e0d5db153d1c23d2f6 and gateway blob 73dad6c97def01efd4c541c618a66b89e0d721ff at parent. Seven corruptions, alternate valid branch, lost CAS, exact duplicate and cold reopen are useful. However:
1. The only identity mutation of world envelope is epoch_id; no explicit root.world_id or world.world_id mutation. Receipt actor mutation is not player head impersonation. Gateway read() checks both world IDs and player actor; add explicit negative cases when claiming that coverage.
2. Duplicate REST_HOME checks receipt idempotency and unchanged persisted bytes, not a reward-bearing action with observed credits/ownership/mastery. Keep this test scoped; verify real reward once under the converged economy/acquisition gateway, without inventing a new mechanic.
3. denied() catches any error. It does not distinguish expected integrity denial from unrelated exceptions. submit() currently calls read() before available-choice lookup, so hard-coded WAIT-2 is not proof of a defect; nevertheless capture an actual legal prepared choice and use a positive control on a disposable branch, verify the denial category where stable and bytes unchanged. Do not weaken existing corruption or recovery assertions.
4. Cache-hit behavior inferred from warmed reads, not directly measured by this runner. Existing helper tests cover cache reuse; only instrument exact path if a new measured problem requires it.
These are evidence-scope gaps, not proof the optimized engine is broken. No runtime/test files changed. Ask the active runner owner to incorporate verified fixture-only adjustments as needed; do not dispatch duplicate tests.

## Next ordered gate
One designated integrator: reconcile latest released and required packets on exact source; run affected native integrity/entrypoint/file SQLite and changed integrated mixed receipt test once; one free APK build with exact source and SHA-256; authorized disposable Android D01–D12. After app gate, advance missing world/NPC, economy/item interactions, actual replay-safe attributes, ability breadth, mastery, encounters/health, narrative/records and full-release persistence under #297. Close gates with exact evidence, not assertions accumulated across incompatible heads. No competing build, runtime edit, user-save operation or source designation in this documentation cycle.

---

# CURRENT — mixed gameplay acceptance PASSED (2026-12-12 AST)

Actual Jack-Server run 49018240158 on optimized 44d6cf0: unchanged mixed scenario 1/1, 60 committed actions, 59.4s; historical reducer33 checks, gateway29/29, NPC audit5/5, trace helper4/4. Same rev32 readView1886→135ms; rev27 Continue4136→1457ms. Cold open4.73s and late replay growth/capacity remain, no Android claim. [Current evidence/self-prompt](../../../qa/UI09_CURRENT_ACCEPTANCE_CONVERGENCE.md) · [Before/after timing JSON](../../../qa/UI09_MIXED_TIMING_EVIDENCE.json). Adopt compatible approved corrections through designated integrator; exact final gateway affected SQLite/entrypoint + one APK/device acceptance, then missing approved gameplay depth. Preserve latest artwork elimination and 50 executable cores. Older CURRENT blocks below historical.

# CURRENT — historical clock optimization v6.1 (2026-12-12 AST)

Exact reviewed cache adoption 44d6cf0, actual native verification run 49018240158 initiated; result pending at preparation. Existing measured baseline and owner artwork elimination apply. Known LRU capacity thrash beyond 16 long intervals; no claim final scalability. See [current acceptance evidence and self-prompt](../../../qa/UI09_CURRENT_ACCEPTANCE_CONVERGENCE.md). Preserve designated one APK lane and latest compatible design; older CURRENT blocks below are historical.

# CURRENT — measured mixed gameplay performance (2026-12-12 AST)

Actual trace run 49017521508 completed (diagnostic exit124 at 90s, helper4/4 PASS). Frame read 42ms→1900ms across action-start revisions0→33; 34 Continue operations completed, last unfinished M3_EXCHANGE at revision34. Mixed acceptance NOT passed. Peer deterministic historical clock memoization reservation 7658523526; measure before/after on same workload, preserve all assertions and authority. [Evidence and self-prompt](../../../qa/UI09_CURRENT_ACCEPTANCE_CONVERGENCE.md) · [Timing samples](../../../qa/UI09_MIXED_TIMING_EVIDENCE.json). No repeated old UI audits, blind timeout increase or competing APK. Earlier CURRENT blocks below are historical.

# CURRENT — mixed acceptance diagnosis v6.0 (2026-12-12 AST)

Two actual mixed-test timeouts on 4ce463f0 (60s and 181s elapsed). Entry/art 8/8, A12 2/2, smoke helpers 7/7 remain passed. Actual bounded trace on unchanged runtime 5c7e56a6: run 49017521508, result pending at preparation. Peer historical NPC transition memoization reservation 7658523526; no competing runtime work. See [current evidence and self-prompt](../../../qa/UI09_CURRENT_ACCEPTANCE_CONVERGENCE.md). Preserve newest owner artwork-elimination direction, one selected build lane, 50-core final scope; prior CURRENT blocks below historical.

# CURRENT — executed acceptance convergence (2026-12-12 AST)

Read latest #108 before choosing work. The following v6.9 index remains the authority/ancestry record; the current QA convergence is 4ce463f00ef0fac5fec72552e7412da74bea531f, with actual receipt [UI09_CURRENT_ACCEPTANCE_CONVERGENCE.md](../../../qa/UI09_CURRENT_ACCEPTANCE_CONVERGENCE.md). Two new file SQLite entrypoint tests, eight dependency/art checks and seven Python helper tests passed; mixed scenario timed out at 60s and bounded retry was dispatched, no mixed verdict yet. No source selection/build approval implied. Do not restart older audits. Preserve latest artwork-elimination and one designated build lane.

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
