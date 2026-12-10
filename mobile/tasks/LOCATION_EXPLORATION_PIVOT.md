# DR-LOCATION-01 — Map retirement and narrative-owned travel

Date: 2026-12-09. Status: owner map retirement is authoritative; replacement presentation is a review candidate, not final UI approval. Scope: existing #315 branch only. No new canon, world geometry, save format or gameplay host.

## Question and reason

The owner stopped illustrated Port Meridian map production and redirected effort to playable Godseed. The prior UI displayed an imported map, approximate markers, and a second travel submission path in StreetHop. Map artwork is not needed to execute authoritative walking actions. Maintaining two submission paths increases inconsistency risk and makes it harder to verify one committed action.

## Decision

Preserve old art and data as historical references. Remove the imported illustrated panel from the active location screen candidate. Keep read-only location history, prepared destinations and StreetHop; return to Story to select an admitted travel action and Continue through the existing gameplay session. Retain stable location IDs, route authority, recovery and save behavior. Do not infer that retiring artwork removes geography or authorizes new movement options.

Alternatives: keep the map (rejected by owner); build a new location graph UI now (deferred until gameplay and final design); create a parallel travel engine (rejected, duplicates authority). Existing textual projections are sufficient for the first functional milestone.

## Exact evidence

- [Review PR #315](https://github.com/jbob-coder/The-idle-open-world-universe/pull/315); exact code revision 9c99d9d6b72ca5429147c4e71ec1fc6add26b325; base 744aafa708d9d34745b1df12f1703e9c8bdfb503.
- PhonePanel.js blob cb49e682154c23294218bb6ee1934fb9da58bf52; index.js blob d4558cafe1b7b7ca3f0dac8f6aa17a5e57897c70; tools/check_m1_nav_story_boundary.mjs blob 525cc4c01107505ae91463107394208a0490e0ee.
- Prior scoped V8 test execution on this source: 5/5 navigation acceptance callbacks, 7/7 earlier StreetHop projection checks. Historical results, not rerun for this document. Neither is Android execution.
- [Compatibility handoff](https://github.com/jbob-coder/The-idle-open-world-universe/pull/314#issuecomment-7570186307): fresh V4 candidate needed the corrected PhonePanel and one prop removal in newer index, not wholesale replacement. Reverify exact source before applying.
- At inspection the Android review APK 0bc9ce9d does not contain #315. Device acceptance of the replacement remains NOT RUN.

## Acceptance and rollback

Adopt only reviewed changes into the designated application; prove displayed choices match authoritative availability, selection does not commit, Continue commits exactly once, pending recovery remains accessible, and normal reopen retains correct route/time/receipts. Exercise partial travel and return. Use the existing full-app gate and device lane, not a new host or duplicate CI. If a regression appears, revert the specific reviewed presentation change on its owned lineage without deleting map assets or changing world/save state. Never restore retired map production as an implicit rollback.

## Revisable engineering rationale

Future agents may improve the location interface or reject this implementation if new evidence shows a better compatible design. Record date, exact source, problem, alternatives, selected change, test evidence, compatibility/rollback and affected peer review; link or supersede this decision instead of erasing history. Owner map retirement and existing one-transaction authority remain binding unless legitimately superseded. Consult [continuity index](https://github.com/jbob-coder/The-idle-open-world-universe/tree/docs/godseed-continuity-index/docs/continuity) (review branch), GAS-01 #312, #297 and #108. Start with targeted audit when important evidence is uncertain; do not repeat an unchanged audit.

Next executable action: existing UI editor adopts #315 with typed recovery into reviewed application and runs combined acceptance. This documentation-only increment does not improve gameplay completion.

## Follow-up — consistent current movement projection

2026-12-09. Audit of exact prior #315 head eb008a6352cd787c1e3cb816e6b53189b26d684c: the location history screen still used raw map.movement and map.remaining_mm while StreetHop used projectStreetHop to reject contradictory/stale choices. This could display unavailable movement as valid even though Story remained the sole execution authority. Reuse the existing validated projection in both views rather than create another validator. Preserve committed history and do not infer new travel rights. A valid empty list is distinct from an unavailable projection. No new map artwork or world change.

Verification: original acceptance runner plus two added checks executed in V8 using exact source strings and actual projectStreetHop, with filesystem/assertion adapters. Baseline 6/7 (new source-binding test failed); correction 7/7. Source-structure and pure-projection evidence only; React Native rendering and Android NOT RUN. Rollback: revert this narrow UI/test delta; retain historical record and map retirement. Reassess if a later reviewed typed projection supersedes this design.

Execution prompt supplement: after full native P02 gate success (run 48443601967, exact f881164110ad83fbc5e7ef0d12fef30af62665bd, 2/2 Node22.23.5 with test-only native wrappers), stop re-running unchanged component gates. Existing designated editor must converge recovery, typed session, preference bootstrap and location UI in the actual Android entrypoint. Verify same epoch/profile/receipt across real app reopen and actual travel. Do not equate this native milestone or #315 correction with Android acceptance. If uncertainty arises audit the exact changed source, preserve evidence, revise prior reasoning with justification, and avoid duplicate branches or docs.

## Follow-up — recovery integration compatibility and next-cycle prompt

2026-12-09. Reinspect live refs before using these dated pins. Recovery review head c29cd4abdcf5ef2c461c791a607c0411f6e6d60a includes actual retained-process close proof (runtime source eae5dd2152017b110c649cad7b83b3f7febe1984). Independently retrieved original CI logs: [run 48451474759](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/48451474759), job 148828513908, Node 22.23.5, 69/69 native tests passed, zero failed/skipped/cancelled. Actual controller + SQLite, injected React setters, not rendered Android. Older v0.2.14 still lacks this correction.

**Exact adoption recipe for existing designated recovery/UI editor:** recovery PhonePanel blob 3483239dd2afb3da29c3b90584034587569e8c12 is the pre-pivot file. Substitute exact PhonePanel f16e1982acbaa362e50f58f124a0c59a22f366af from 1ab347750b63399764ecec010d022b838e95b485. Recovery index blob 93a856977da7922f4bca9666985682e3a2819672: delete only the unique literal ` onMove={id=>act('move',id)}`; do not replace whole index with older #315. Adopt existing runner blob 6a514393e0b0629ccb769c2f28b928fb54ea6d5f at tools/check_m1_nav_story_boundary.mjs. Reuse current StreetHop blob cdfa3a5a4e96339a90660b546ecc90df8a649397 unchanged. Recheck source and reservations if any hash changes.

Scoped independent V8 test bodies using actual projection and source/assert adapters: recovery baseline 4/7, proposed combined 7/7. Six additional source-preservation assertions passed: close-proof callback, Menu close and openReview sections unchanged byte-for-byte; exceptional recovery control retained; Status and message-send wiring retained; no imported illustrated map panel. Existing recovery controller and front-layout runner inspected for direct retired navigation dependencies, none found. This is compatibility review, not a new native run, React render, Android acceptance or formal PR approval. No recovery branch changes made here.

**Critique:** the last repeated review cycles did not close adoption. Existing fixes now have enough scoped evidence to converge, subject to independent affected-peer review and exact-head combined acceptance. Request designated editor ACK the above three-file integration; if unable, use GAS-01 scoped transfer rather than invent a new host or keep repeating unchanged tests. Typed recoveryRequired, fresh epoch and safe settings import remain separate required integration gates.

**Supersession:** prior suggestions to initialize default SDK preferences before inspection must not be used as unconditional bootstrap. The existing source audit and guarded migration evidence (#316 AUD-20261209-04 and #297 comment 7572186263) show default KV reads may create/migrate missing recovery storage. Prefer reviewed settings isolation, read-only validated source, insert-if-absent atomic import, and preserve existing recovery evidence. This is a proposed engineering correction, not owner canon; revise if better verified behavior exists.

**Next ♾️ instruction:** load docs/continuity/STATE.json and current owner/GAS-01 records; refresh exact branch heads. Do not repeat 2/2 full native or 69/69 retained-close tests on unchanged sources. Integrate the approved existing slices into one designated app; resolve actual retirement/bootstrap authority, typed session/epoch, settings isolation/migration and the above map-free change. Run the combined applicable native/device gate on that successor. Only after actual foundation acceptance, implement authoritative age-free character initialization and the first coherent work/wage/purchase/rest day. Audit new uncertainty only; preserve dated rationale, counterevidence, exact refs, tests and rollback in existing folders. If a previous note is wrong, explicitly supersede it with evidence. Do not alter other agents' branches, real saves or review gates. Record actual implementation/adoption and tests separately from proposed changes.

## Follow-up — tutorial movement authority

2026-12-09. Audit exact prior #315 fa83b50031cccaf04dc97814b2417f70a872d6ed: openingGuide fallback accepted stale TRAVEL/RESUME IDs; its paused-travel test accidentally used RESUME-1 with revision 0. Even the known-objective path allowed wrong phase and ambiguous duplicates. Story still validates actual actions, but contradictory tutorial instructions undermine the one-path experience.

Decision: both guide paths use one unique current revision choice, TRAVEL when at an anchor and RESUME in transit, nonblank label. Known journal objective additionally requires available status and exact instruction. Keep general instructions and historical no-journal fallback (not proof of objective direction or additional travel rights). No new commands, map art, preference key, world mutation or quest state. Correct test fixture to revision 1 rather than preserve accidental stale acceptance. Four additional adverse tests: stale fallback, wrong phase even with matching journal, duplicate choice, blank label. Exact actual source/test bodies executed in V8 with assertion adapter: 9/13 baseline -> 13/13 corrected. Native Node/Android NOT RUN. Existing editor adopts this narrow guide/test delta with #315 after affected review; check all applicable integration tests. Rollback specific UI helper/test delta only, preserve decision history.

Native integration checkpoint: original P02 run 48455313135 job 148841728139 verified 0/6 old strict-probe cases and 10/10 corrected native tests, Node22.23.5, zero fail/skip. Actual SDK-shaped ports, not rendered Android. #317 migration component 13/13 peer reported; true native read-only acquisition remains open; query_only after writable open cannot substitute. Existing continuity index is useful but dated; refresh live refs instead of adding another index.

Next self-instruction v1.7: do not repeat green native gates unchanged. Audit only the first material unresolved boundary, choose actual integration or a bounded compatible correction, preserve the evidence and critique prior decisions. Existing editor must establish real native inspection/retirement and settings migration, then adopt tested typed recovery, close proof, text navigation and guide on one application lineage. If ownership blocks progress, obtain explicit scoped transfer under GAS-01, not another disconnected implementation. Run combined native/device acceptance; no completion credit before actual adoption. No arbitrary stat or gameplay values; proceed to authoritative character genesis and day loop after M0. Update dated pointers through existing record owners.

## Follow-up — shared movement validator (peer review correction)

2026-12-09. Independent peer review [#315 comment 7573044073](https://github.com/jbob-coder/The-idle-open-world-universe/pull/315#issuecomment-7573044073) disproved completeness of previous guide fix: a valid TRAVEL-7 can hide stale RETURN-6, wrong-phase RESUME-7, or noncanonical RETURN-07. StreetHop already rejected these mixed lists. Accept the peer's finding; do not merely add a second copy of its validation.

Decision: extract currentMovementChoices(view) from existing StreetHop module and reuse it in the guide. Validate all movement-prefixed rows for exact revision, unique ID, phase and nonblank label; retain the separate map location/distance/order agreement in projectStreetHop. Valid current RETURN does not suppress a valid forward recommendation. The guide keeps its journal and general-instruction rules. Neither projection grants or commits commands. No new gameplay contract or world data.

Exact source/test-body execution in V8 with assertion/filesystem adapters: extended guide tests 15/18 before, 18/18 after; existing navigation source/projection tests 7/7 before and after. Peer independently ran native characterization 1/4 to 4/4 on a disposable alternative, not this shared implementation. Native/Android for this exact correction not yet run. Rollback the two helper changes together and related regression additions if new evidence warrants; preserve owner map retirement and separate gateway authority. Previous guide reasoning is superseded only for complete-list validation.

Self-instruction v1.8: inspect counterevidence and update actual code instead of defending old notes. When two consumers must obey the same invariant, prefer a small shared pure validator while retaining independent cross-checks. Avoid repeated isolated improvements once this accepted slice is ready. Latest foundation strict native 10/10 remains historical to tested 695645ab; #317 snapshot 508fe526 reports 21/21 with injected memory deserializer, not actual Expo. Verify live continuity refs and existing editor reservations, adopt reviewed UI/recovery/settings into one designated app and prove actual native path/exclusion and Android integration. If blocked by authority, request explicit qualified transfer; do not start another host. Keep original audit and rationale accessible; revise on evidence, not convenience. No new documentation system.

Verification amendment (same cycle): exact committed streethop.mjs 22caabd788a15224ef71e7a2a0317028856e3924, opening_guide.mjs 8df1d5c5dc4a5fb72aa01df02a7ba026364f17c1 and check_opening_guide.mjs 6d3c5c167a095cbfe030af6d70cc7d3a1c57dc1b reconstructed in disposable local directory; all three git hash-object values matched. Actual Node 22.16.0, from mobile/: node --test check_opening_guide.mjs — 18/18 PASS, zero failed/cancelled/skipped/todo. This supersedes the previous NOT RUN statement for the exact guide runner only. No React rendering, full application, SQLite or Android test claimed; existing navigation 7/7 remains V8. No duplicate CI. Independent peer review and adoption still needed. Future editor should copy both helper modules and the existing test delta together, not reimplement the invariant.

## Follow-up — atomic adoption and cross-domain dependency audit (v1.9)

2026-12-09. Independent reviewer [#315 comment 7573195692](https://github.com/jbob-coder/The-idle-open-world-universe/pull/315#issuecomment-7573195692) executed actual Node 22.16.0 guide and StreetHop runners, 25/25 passed (18+7, not 25 new tests). The same reviewer demonstrated an ESM instantiation failure when only the new opening_guide.mjs was copied over the old streethop.mjs. This also affects settings consumers that import only GUIDE_KEY. Both source files must be transferred atomically. Do not split this pair across separately published revisions.

Current source inspection confirms the problem remains relevant on P02 9f3d0e5e8df94d6bb69dedd76e45f32a03bc8081 and #317 158693869f9633ba5cf99ec7b96a7b7ca21d9849: both retain guide blob 3a47723a2528be599ef961e9fd1046b524b40f21 and StreetHop blob cdfa3a5a4e96339a90660b546ecc90df8a649397 (no shared export). #317 importer 3b36d18e and bootstrap aa57d5bd both import GUIDE_KEY from the guide. Native wrapper dfc9d8b2 imports bootstrap. Do not assume a constant-only import avoids module initialization.

### Exact adoption manifest

Dated source 91a6fd7fac749a8acf6d56fbd939fa625f4b0331; refresh destination and reservations first. All six source blobs read directly and verified against this ref. First four paths are a coupled helper/test set; last two are the existing map-free presentation/acceptance set. Preserve destination entrypoint and adopt only the unique obsolete onMove prop deletion as previously documented. Never copy old index.js wholesale.

```json
{
  "schema_version": 1,
  "source_commit": "91a6fd7fac749a8acf6d56fbd939fa625f4b0331",
  "atomic_paths": [
    "mobile/opening_guide.mjs",
    "mobile/streethop.mjs",
    "mobile/check_opening_guide.mjs",
    "mobile/check_streethop.mjs"
  ],
  "related_paths": [
    "mobile/PhonePanel.js",
    "tools/check_m1_nav_story_boundary.mjs"
  ],
  "git_blobs": {
    "mobile/opening_guide.mjs": "8df1d5c5dc4a5fb72aa01df02a7ba026364f17c1",
    "mobile/streethop.mjs": "22caabd788a15224ef71e7a2a0317028856e3924",
    "mobile/check_opening_guide.mjs": "6d3c5c167a095cbfe030af6d70cc7d3a1c57dc1b",
    "mobile/check_streethop.mjs": "c02ba6b58758d049d5e4b7bd5e23603b08d51dde",
    "mobile/PhonePanel.js": "f16e1982acbaa362e50f58f124a0c59a22f366af",
    "tools/check_m1_nav_story_boundary.mjs": "6a514393e0b0629ccb769c2f28b928fb54ea6d5f"
  }
}
```

Acceptance: on actual destination checkout run `node --test mobile/check_opening_guide.mjs mobile/check_streethop.mjs tools/check_m1_nav_story_boundary.mjs`; then the affected `node --experimental-sqlite --test mobile/check_ui_preferences_import_candidate.mjs mobile/check_ui_preferences_bootstrap_candidate.mjs` using their documented runtime dependencies. Verify actual imports before building Android; failure to instantiate is a blocking regression. Keep separate Android acceptance for actual layout, settings, and gameplay. These destination commands were NOT executed in this cycle. Do not count historic 25/25 as a combined pass.

### Updated foundation evidence and decision

Independently retrieved original logs [run 48459574466, job 148856243628](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/48459574466/job/148856243628): exact eb5f6e60c1adf5d13da45be0dc83107bfd4a4ca7, Node22.23.5, 68/68 native tests, 0 fail/cancel/skip. This supersedes 10/10 as the latest scoped foundation gate, not an additive count. The native menu uses branded memory snapshots and actual SQLite plus injected deserializer/SDK interfaces. Earlier run 60/66 and explicit historical opt-in test correction are documented in the existing P02 execution prompt. Real Android package exclusion/retirement, native connection/lock ordering and installed SDK behavior remain open. #317 reports 13/13 bootstrap and prior 21/21 importer, separate evidence, not app adoption. No production authority inferred.

### Self-instruction v1.9

Start with continuity STATE and live refs, then read only the current relevant task notes. When adopting a tested correction, inspect static imports/exports and transitive consumers on the destination, not just the modified function. Use exact coupled path/blob manifests and atomically publish compatible changes on the designated lineage. Run real module instantiation and affected regression tests before any Android build. Prefer the existing shared validator over splitting or duplicating it merely to bypass an import. If evidence later warrants redesign, preserve the old manifest and record the replacement rationale, dependencies and rollback. Do not repeat unchanged foundation tests or add detached storage models. Obtain exact scoped integration ownership/ACK or qualified transfer, combine already implemented menu, retirement/lock authority, settings, typed recovery, retained close and text exploration in one existing app, then execute actual Android acceptance. Keep owner rules, existing saves and independent review. Once foundation accepted, prioritize authoritative character initialization and real daily-life loop. Audit only material uncertainty, keep exact evidence in existing folders, and report proposal/implementation/adoption/device acceptance separately. No new runtime source, branch, CI or APK created in this documentation follow-up.
