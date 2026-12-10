# KA-0001 — Repository discovery and progression audit
Status: verified source observations; recommended implementation decisions still require applicable review.
Scope: main 60a4ce09fd063810c39957f5f9370d89124de16a, tested APK 0bc9ce9d2bff5c55f27f43a69c9e008cfb995629, recovery lineage 7be2c9571097fe6224e5dc1de4d5dce33052e5d9. Exact source paths/blob identities in ../STATE.json.

| Finding | Evidence ID | Impact and next action |
|---|---|---|
| Main owner register and charter retain historical age/birthday/random-awakening wording; later no-age and guaranteed eligible fragment decisions exist on other reviewed source | S-MAIN-OWNER, S-OWNER-LATEST-PIN, S-DESIGN | Use explicit later decisions; propose a narrow supersession pointer via designated editor. Preserve historical text. |
| Review APK defines 28 natural attributes but projects value/training/restriction as null; gateway emits own_status:{} and known_capabilities:[] | S-STATUS, S-GATEWAY | UI completion is not RPG authority. Keep values unavailable until verified. |
| Initial human attributes v1 imports legacy profile validation, selects age bands and includes age in deterministic identity | S-AGE-OLD | Cannot use for current no-age game. No age proxy or field-mastery substitution. Establish reviewed age-free origin. |
| Balance v2 projector requires complete controller-validated receipt history, scope, origin tick and explicit rate; counts controlled practice only | S-BALANCE | Reuse algorithm once trusted origin, policy and persistence are reviewed. Basic drills and waiting cannot award growth. |
| Nonzero anchor adapter keeps exact receipt prefix in memory; prospective credit is proposed | S-ANCHOR | Not durable authority; no retroactive grants. Need versioned trusted origin and independent review. |
| Readiness #103 points to #297 and GAS-01; #297 specifies M0 safe foundation before M1 ordinary life and M2 awakening/progression | live issues #103/#297; S-GAS | Correct earlier prompt's priority: prep Balance concurrently only where independent; activation obeys M0 and required technical gates. |
| APK 0.2.14 passed 246 Node +13 Python and emulator acceptance; recovery 62 Node passed on separate source | E-APK-014, E-RECOVERY-062 | Do not sum across scopes or claim recovery is shipped. |
| No unified fast entry point on examined main/review trees; existing charter and #108 already support targeted reads and durable notes | tree snapshots and charter | Introduce small index, not another competing coordination system. |

## Critique of previous work
Earlier reports focused on green tests and narrow fixes. They correctly separated some test scopes but repeatedly rediscovered the same dependencies. The prior corrective prompt emphasized Balance first without sufficiently explicit M0 gating. This audit reconciles it with #297. Reuse the approved owner sequence and do not treat a draft rate as canon.

## Unresolved questions
- Exact approved age-independent creation-origin and numerical training-rate policy for the first live Balance slice.
- Shared-host adoption and cold restart recovery protocol, current independent approval status.
- Canonical chronology and removal of NPC age data before release.
- Physical A54 acceptance, final save slots, bounded history, broader progression and abilities.

## Verification and limits
Read exact source content and Git object identities via repository connector. No runtime changes, no new gameplay executions, no new APK. This audit is not a substitute for review or testing. On resume verify live refs, read changed source, and revise findings with a new linked note where evidence warrants.
