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
