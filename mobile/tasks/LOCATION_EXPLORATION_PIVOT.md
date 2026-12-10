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
