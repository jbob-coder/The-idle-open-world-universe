# Godseed — health and text combat foundation (proposal HC-v0.1)
Date: 2026-12-01. Status: implementation-readiness proposal, NOT reviewed or activated.
Authority: PR #249 exact e7b4f6fcfbf930b60fd6f9cd42cfc3e8e7a2479f, OWNER_DECISIONS, CHARACTER_STATUS, NARRATIVE_VARIATION and AGENTS.md. Existing owner decisions are preserved. No runtime AI, no visual combat, only own health current/max numerical combat statistic, contextual prepared actions, separate ordinary status. No canonical story premise or initial health assumed.

## Verified implementation gap
Current playtest #247 head 8a85d21b35a32fbf9fafa2b255b96cc13e626794:
- tools/m1a_demo_gateway.mjs blob 5db7fa65346b8960b2a5141b71f40f7bf7a20dc9, lines 185–235: revision-bound prepared choices; view own_status is empty. Lines 331–366: exact command replay, re-admission, receipt validation and atomic CAS. Lines 82–179: exact replay audit and fixed receipt shapes; adding fields or rows without version-specific validators would break existing saves.
- mobile/CharacterPanels.js blob 68407630da3e4f3dbcce060681aceb80698b69a8: live health unavailable; initial profile-derived attributes are not live injury modifiers.
- #247 is an open draft, not a verified integration base. Do not edit its branch or launch another APK build for this proposal.
- Readiness issue #103 D2/D3/D4/D6/D7 and domain PR #78 remain relevant. Existing code is a development fixture; do not equate fixture health with production initialization.

## First implementation increment H1 (blocking dependency)
Introduce a versioned authoritative health/injury domain before activating encounters. Scope: one synthetic player and NPC, ordinary life, one localized injury fixture, time-based recovery eligibility and sufficient-treatment restoration. No forced injury in the actual opening, no canonical values. Keep UI explicitly unavailable for legacy states with no trusted health. Do not infer age, birthday, starting HP or treatment inventory; the latest owner decision in PR #249 at 57e387f14a8201821a5cb5aeea13643b09b9cba4 prohibits recording or deriving age, birthdays for age tracking, or age proxies for any player or NPC. H1 must not depend on age, age-related growth or age-based chronology. Separate non-destructive legacy migration and non-age event/ability eligibility require review. Do not activate #244/#246/#248 age40/birth-dependent candidate progression under the new policy.

Proposed domain contract (names are proposals, not existing APIs):
| Record | Required fields / invariant |
|---|---|
| HealthState-v1 | actor_id, policy_version, current_hp, max_hp, subject_revision; safe integer units, 0 <= current_hp <= max_hp, max_hp > 0. Units and canonical initialization policy require domain approval; 0 HP is not a universal death condition. |
| Injury-v1 | stable injury_id, actor_id, anatomical_site, injury_kind, severity_id, functional_limit_ids, source_event_id, onset_ms, last_update_ms, resolution_state, resolution_event_id when resolved. All references validated; no free-form executable modifiers. |
| HealthPolicy-v1 | versioned health initialization rule; injury type/site compatibility; allowed functional limits; recovery eligibility and treatment rules; validated capability composition. No default balance constants in this proposal. |
| HealthEffect-v1 | causal_event_id, subject_id, expected_subject_revision, typed operation, exact actual delta or injury transition, interval, policy_version, evidence references. Only world transaction stage may apply; duplicate event cannot apply twice. |
| Actor health projection | own current/max health and own known limitations; opponent only observable facts, no opponent HP or hidden condition, capabilities or intent. |

Keep permanent learned attributes separate from temporary impairments. Full HP does not resolve a localized injury; recovery of an injury does not imply full HP. Restore only limits supported by an actually resolved injury. If two injuries restrict the same capability, removing one cannot remove the other. Use reviewed composition rather than multiplying arbitrary penalties. Unknown health or policy is not zero; reject affected effects and suppress health-dependent combat choices until valid initialization. Reject invalid references, negative/overflow values, stale revision, divergent retry, invalid time, or unsupported transitions without partial writes.

## H1 atomic integration and compatibility
1. Load authoritative subject state, policy version and current world/epoch/revision.
2. Build scoped prepared choices from actual capability and actor knowledge; use stable IDs and contextual authored labels. Selection and reading are read-only.
3. Continue: validate exact current choice, identity, revision, capacity and duration. Resolve actual time, eligible recovery, NPC actions and affected inventory within one staged transaction; rest uses one recovery interval, not additive duplicate natural healing.
4. Validate typed effects, scoped receipt and entire candidate checkpoint, including version-specific replay audit; CAS commits once. No text, health change, item consumption or memory effect before successful commit. Retry exact command returns prior receipt; divergent command rejected. A stale selection is explained, never silently replaced.
5. Project only authorized receipt facts and select authored passage by content version and event; pin selected segment identity and inputs for reopen. No runtime generative fallback.
6. Old saves: preserve exact bytes and historical validator; define reviewed version dispatch/migration before changing root shape. No fabricated health or silently reset saves. If initialization evidence is absent, keep legacy mode read-only for new health-dependent features. Native Node/SQLite and both Android adapters must prove normal close/reopen; no forced process termination.

## Encounter extension H2 (after H1)
Non-rendered spatial graph/positions, stable landmarks, facing, available routes, blockers and actual reach/line of sight. NPCs use independent decisions and scoped knowledge; no universal fight loop. Prepared action alternatives are evaluated again after each committed change; show known positions and relative ranges through authored text, not combat map/stat HUD. Combat status line: own health only. Player may attempt movement, feasible technique, surrender, negotiation or escape; NPC acceptance or route success never guaranteed. Continue advances actual time once; refusal may leave encounter active. Outcomes and aftermath preserve injuries and actual world state. Do not create a fight before a reviewed authored encounter and valid initialization exist.

## Prepared acceptance scripts (noncanonical test fixtures)
Synthetic IDs, geometry and HP examples below are test values, not content or balance approved for production. An authored passage is valid only when all stated observable facts match committed state. Missing text selects a reviewed factual fallback, never a model.
| Case | Given / confirmed choice | Required committed result and authored text |
|---|---|---|
| H1-01 | Test subject HP 7/10, two distinct right-leg limitations, valid natural recovery interval; Continue rest | HP rises only by approved fixture rule, no duplicate elapsed interval, unresolved limits remain. Text: "You rest. Your leg still hurts when you put weight on it." Only if observed condition supports it. |
| H1-02 | HP 10/10 with unresolved leg limitation | Full health alone does not enable restricted sprint; seated conversation remains eligible. Text: "Your leg still limits your movement." |
| H1-03 | Severe injury; ordinary rest insufficient; appropriate care later available | Rest cannot silently resolve it. Sufficient compatible care consumes actual required resources and restores only resolved limitations. Text: "The treatment has restored movement in your leg." Only after actual restoration. |
| H1-04 | Exact same confirmed command retried after normal SQLite reopen | Same receipt and health; no new time, consumption, effect or prose segment. Divergent retry rejected. |
| H1-05 | Legacy save without health, invalid policy or stale choice | No synthetic HP, no combat entry, no mutation; explicit unavailable or rejected state; old ordinary actions remain valid where applicable. |
| H1-06 | Two actors subject to same reviewed injury rule, player lacks private knowledge of NPC | NPC private injury/HP never leaks; only actual authorized observations rendered. NPC recovery is not driven by player reading. |
| H2-01 | Opponent about 3 m ahead near doorway; table blocks right; left clear | Entry: "Your opponent stands near the doorway, about three metres ahead. A table blocks the space to your right. The left side is clear." Options: step left, call for help if audible, leave if route available. |
| H2-02 | Player steps left; NPC independently moves to block exit, actual left move committed | Passage: "You move left. Your opponent moves into the doorway, blocking that exit." Remove leave-through-blocked-exit; allow disengage attempt, conditional negotiation, eligible technique. Do not offer impossible reach or invent other routes. |
| H2-03 | Player attempts surrender, NPC refuses under fixture rule | Time and NPC response commit once; encounter remains active. Text: "You lower your hands. Your opponent refuses to stop." No promised safety. Accepted surrender uses distinct authored outcome and exits only when actual settlement permits. |
| H2-04 | Negotiation succeeds or escape route becomes traversable | Distinct authored aftermath; no double reward, reset, teleport or injury erasure. Save/reopen retains actual location, health and encounter state. |
| H3-01 | Former opponent experiences mercy, one witness observes, unrelated NPC uninformed | Participant memory, witnessed fact, report provenance scoped independently; no automatic universal reputation. Later authored reconciliation eligible only from real relationship and autonomous response. Refusal and cooperation without friendship valid. A companion retains independent occupation, schedule, goals and voluntary decisions; joining does not transfer control. |

## Dependencies and review requests
| Gate | Responsible domain | Evidence required |
|---|---|---|
| H1-A | 02 + 03 | Trusted initialization inputs, injury taxonomy, health units, capacity composition and recovery policy; no age data, age proxies, age dependency or permanent disability by severity alone. |
| H1-B | 01 | Versioned atomic effects, recovery interval, inventory consumption, subject revision, CAS/replay and old-save policy; test both SQLite adapters. |
| H1-C | 04 | Own-only health projection; authored content and stable choices; no status/HUD leak; explicit missing-health behavior. |
| H2 | 03 + 01 + 04 | Reviewed spatial rules, feasible actions, NPC responses, encounter lifecycle, scoped receipts and authored cases H2-01–04. |
| H3 | 02 + 04 | Memory and relationship effect provenance, conditional reconciliation, no repetition exploit. |
Implementation order H1-A/B/C -> H1 core and native reopen tests -> H2 -> H3. Review applicable paths on exact heads before coding; no self-approval. Reviewers may revise proposal names and balance under owner authority; no new owner signoff required. Keep no-runtime-AI and pre-created scripts mandatory.

## Checkpoint
Documentation only, source inspection and read-back required. Runtime, Node/SQLite, device, and APK tests NOT RUN. No gameplay state or release changed. Next executable task after independent scoped review: add versioned health/injury effect and replay validation using approved synthetic initialization, with exact retry, unsupported treatment and overlapping limitation regression tests; then connect scoped projection. No claim that H1 is implemented.
