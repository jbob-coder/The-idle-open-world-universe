# GODSEED — Native feature admission completion gate (2026-12-12 AST)

Status: evidence + adoption-ready test extension; no runtime modification, no claimed native pass. This note supersedes only the *next action* of earlier audit [7608406699](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108#issuecomment-7608406699), not its evidence. One authoritative build; no new gameplay branch.

## Start here (avoid duplicate discovery)
- Latest owner decisions: main/docs/OWNER_DECISIONS.md, current 50-core target and indefinite artwork lock.
- Existing continuity index: PR #316, docs/continuity/STATE.json at 3920e9ee2f44d70890efc443afa15f3f915a35bc. Not present on the examined gameplay candidate: use pinned #316 reference until adoption. Index owner should link this note; do not create a competing STATE.
- Master ledger #297; reservations/checkpoints #108; named skeleton #325 (4e038d067dd33fe7998b5b8cd7ad79d77ff444ae).
- Examined integrated interaction packet 98515e11b84cb85d88b3e49305a2e8a559401d81, parent 6f1d056c, released #108 7647452140. It is a candidate, not a selected/released build. Prior APK ed5fa6a7 is not the current source.
- Preserve #319 native directory/retirement proof, M3 encounter and quarantine, character busy safety, Dayframe and staged action navigation. No new assets or art restoration.

## Actual boundary evidence
Executed exact native_platform_composition_candidate.js factory with injected platform/menu ports and exact fresh_clock_initialization_candidate.mjs initializer with injected precondition ports, stopping at its real gateway invocation **before any database mutation**. V8 captured all three calls. None included economyReview, awakeningReview, healthReview or encounterReview (0/4 explicit flags at each). This is 3/3 successful captures / 0/3 fully enabled boundaries, not native acceptance. No installed APK, real save or SQLite touched. Distinguish omissions from reviewed intentional historical defaults.

Source reads on the same SHA:
- mobile/native_platform_composition_candidate.js constructs both platform and menu inspection with synthetic fixture references but no feature config.
- mobile/platform_composition_candidate.mjs:8,97,130 — fresh and reopen pass no feature config to unified host.
- mobile/unified_preview_host_candidate.mjs:68–75,104 — epoch selects fixture, opts are reused by initialization, inspection, admission; feature config absent.
- mobile/fresh_clock_initialization_candidate.mjs — revision-zero gateway construction and its readback opts omit config.
- mobile/migrated_gameplay_candidate.mjs:15–27 — live gateway and replay validation share gatewayFor; feature config absent.
- mobile/atomic_profile_migration_candidate.mjs:36 — independent persisted checkpoint validation calls gateway without config.
- mobile/native_menu_inspection_candidate.mjs:47 and migrated_v4_slot_inspection_candidate.mjs:18–27,81,134–136 — read-only snapshot route needs same configuration.
- tools/m1a_demo_gateway.mjs:47–87 — opt-in flags default false/null/null/null. Initial economy, awakening, health, encounter roots are conditional. Encounter requires reviewed health. Synthetic fresh fixtures are not owner-approved live content.

## Decision: one selected configuration, not four disconnected feature toggles
Existing shared-host designated editor should adopt reviewed M1–M3 domain implementations and a single explicit, versioned, deterministic configuration bound to the admitted mode/epoch/content identity. Carry it through fresh genesis, validation, live execution/CAS, terminal proof and snapshot/menu/reopen. Use the reviewed content and identity chosen by affected domain owners. Do not blindly enable flags against historical E1 or existing roots; prove compatibility or fail closed non-destructively. No implicit migration, reset, second writer, or silent fallback. Do not confuse disposable fixture bindings with shipping content. This is a proposed engineering decision subject to independent peer review; revise on stronger evidence. No shared source edits in this cycle because no current exact cross-domain editor reservation/transfer was established.

Flow:
```mermaid
flowchart TD
  A[One reviewed content configuration] --> B[Native composition]
  B --> C[Fresh genesis and verification]
  B --> D[Unified host and CAS replay]
  B --> E[Read-only menu inspection]
  C --> F[Same canonical world and receipt history]
  D --> F
  E --> F
  F --> G[Normal close and cold reopen]
  G --> H[One exact-head Android APK]
```

## Patch-ready addition to the existing native acceptance runner
Extend mobile/check_full_app_admission_review.mjs, which already has real disposable Node SQLite setup(t,withKv), profile, native factory, openExistingMigratedPreview and record() helpers. Its existing WAIT test verifies a basic Clock world, not enabled features. Do not fork the harness or run another unchanged baseline CI job. Add the following test after the designated editor has integrated the reviewed config; it is expected to fail on the inspected candidate. The snippet is a proposed test, not executed here.

```js
test('fresh feature-enabled Clock survives one commit and cold reopen',async t=>{
 const f=setup(t,false),platform=f.platform(),activeRef={current:null};
 const opened=await openFreshMigratedPreview({platform,activeRef,profile,inspectAll:platform.inspectAll});
 assert.equal(opened.status,'open');
 const initial=f.record(),root=JSON.parse(initial.bytes);
 const required=['economy','awakening','health','encounter'];
 const checkRoots=record=>{
  const world=JSON.parse(record.bytes).world;
  assert.deepEqual(required.filter(k=>!Object.hasOwn(world,k)||world[k]==null),[],
    'Fresh Android-path world must contain every reviewed M1–M3 root');
 };
 checkRoots(initial);
 assert.equal(root.revision,0);
 const game=activeRef.current.session,choice=opened.model.view.choices.find(c=>c.id==='WAIT-0');
 assert.ok(choice);
 game.select(choice.id);
 assert.deepEqual(f.record(),initial,'selection cannot commit');
 const state=await game.continue();
 assert.equal(state.pending,false);
 assert.equal(state.recoveryRequired,false);
 const committed=f.record(),after=JSON.parse(committed.bytes);
 checkRoots(committed);
 assert.equal(after.revision,1);
 assert.equal(after.receipts.length,1);
 assert.equal(after.world.now_ms,root.world.now_ms+5000);
 assert.equal(after.receipts[0].choice_id,choice.id);
 platform.close();
 const next=f.platform(),bytes=readFileSync(f.worldPath);
 assert.equal(next.inspectAll().clock.state,'ready');
 assert.deepEqual(readFileSync(f.worldPath),bytes);
 const ref={current:null};
 const reopened=await openExistingMigratedPreview({platform:next,activeRef:ref,
   targetMode:'clock',inspectAll:next.inspectAll});
 assert.equal(reopened.status,'open');
 assert.equal(reopened.model.view.revision,1);
 assert.deepEqual(reopened.model.passages,state.passages);
 assert.deepEqual(f.record(),committed);
 next.close();
});
```
This checks genesis, one real WAIT, inspection and reopen; it does not prove feature-specific effects. Extend the existing mixed domain scenarios after this gate passes. V8 syntax compilation of the proposed test passed; its Node SQLite behavior is NOT RUN. Record exact source and command.

## Completion-first acceptance (reuse #297, not a new backlog)
1. Integrator selects one source (preserve #319, M3, text-only/quarantine, latest character and navigation work); affected owners review explicit config and compatibility. Run current native full-path suite with enabled roots. Verify failed/foreign/mismatched config cannot write or damage old saves.
2. Through real session/choices/Continue, prove ordinary life/work/purchase/inventory, eligible one-time awakening/mastery, encounter/HP/recovery, and meaningful distinct paths across days, including normal close/reopen. Verify scoped receipts and UI projection, no invented effects. Retain existing strong recovery/security gates; avoid nonblocking UI polish.
3. Agent 03 delivers 50 distinct executable core abilities in bundled path, not 50 techniques or names. Automated tests for all 50 must cover real acquisition, effects, authored outcomes, mastery and persistence; use representative mechanisms on installed Android. No second core or runtime AI.
4. One authorized free build from exact reviewed head; version, artifact SHA-256, signature, offline installed gameplay, text-only bundle and asset preservation, device scope/identity, cold reopen. Emulator evidence is not physical Galaxy A54 evidence. Intermediate diagnostics are not completion.
5. Only then release readiness/full milestone status as applicable; keep advanced scope in #297 and minor nonblocking defects for post-functional refinement. Owner artwork authorization remains separate forever.

## Revised self-prompt
Finish the current approved playable GODSEED scope, not a collection of isolated patches. Start from #297, #108, latest owner decisions and the existing #316 continuity index; verify current heads and exact ownership. Read only the necessary paths. Select the missing feature or integration gate that advances the shortest safe path to a single playable APK. Reuse peer work; change real code and run relevant executable tests when authorized. If shared source scope is unavailable, provide an exact adoption/acceptance contribution and route it to the editor, then select other independent release-critical work; never repeat unchanged audits or tests merely to report progress. Record only actual results, sources, rationale, alternatives, blockers and next executable task. Revise notes when evidence changes; do not treat them as immutable canon. Do not defer corruption, security, core gameplay, or acceptance blockers, but defer cosmetic and low-impact improvements until functional completion. Do not create a parallel runtime, duplicate ledger or competing build. Keep art disabled, preserve assets and saves, no runtime AI, no active age, one core and one writer. No spending, unauthorized merges, force termination or repeated CI dispatch. Deliver one verified text-only APK containing latest compatible gameplay and 50 actual cores; do not claim complete until accepted evidence exists.
