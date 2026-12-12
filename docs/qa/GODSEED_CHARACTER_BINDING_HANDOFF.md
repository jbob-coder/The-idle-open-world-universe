# GODSEED — Character binding handoff (UI-first)
2026-12-12 AST. Owner authorized continuing the documented integration, without production code or APK changes in this step. Supersedes no approved layout. Companion: GODSEED_CHARACTER_DATA_BINDING_AUDIT.md. Selected integration editor owns shared implementation; no competing host or gameplay systems.
## Actual trace and evidence
PR #325 remains open at 4e038d067dd33fe7998b5b8cd7ad79d77ff444ae. Read separate interaction candidate 98515e11b84cb85d88b3e49305a2e8a559401d81 (complete recursive tree; not adopted or released).
- tools/m1a_demo_gateway.mjs f148623db1f8f43db4c025bf68743c8b5a307125 line 301: optional health via healthStage; credits and positive owned item rows via economyReview; ability_page via awakeningReview status when available.
- tools/narrative_player_flow.mjs a9faf62b2ff6129ae53e0d9fc1eb39cf0175eb4d lines 90–105: strict ability page scope and own-status allowlist; no attribute/level/XP field admitted.
- tools/m1a_player_session.mjs 96a2e14195fe05c9acf8416c0ff84ef92a80e3d0 line 27: forwards ownStatus and exposes abilityStatus only if not busy, pending, cleanup-blocked or recovery-required.
- mobile/approved_status_model.mjs e6e2c0dbaa359bfaa9b9e29a108e108beef8ebf4: catalog has 28 entries but every live value/training is null. Current panel does not consume the existing abilityStatus view. Peer inventory model e779b456ba8db844f09f9f01a7869313bc640123 validates positive unique current ownership rows, returns null when unavailable and [] only for verified empty.
- tools/b2_awakening_review.mjs d84dd015952548c972f7a85f6a990eab3d69a36f and tools/b2_verified_ability_page.mjs 390b67c42b0a5cd1df729e6f0a675bd218151b4a provide existing review-only scoped ability/mastery/technique page. statusReviewPins defaults null; definition verification and trusted configuration required. No general XP or ability-use resource is implied by mastery credit.
- mobile/native_platform_composition_candidate.js cda56891e217ccc04ac28d5ea652ad7bd91ef6b9, platform_composition_candidate.mjs 05891d6fc04b4bc33af05af28dec47351c600d3b and unified_preview_host_candidate.mjs ae8ad91a1a1037438f288026d2eb113665f53683: observed native construction/admission interfaces do not pass the review feature options. Existing M0/native feature admission remains a separate integration dependency, not permission to inject fixtures or bypass host guards.
- mobile/initial_human_attributes.mjs ca0ac719cb0e5482c4cee817a5fddbde1a195001 is deterministic but consumes profile.age and historical age bands; not compatible with age-free profile v2 (2ac32b153bbef9c0f3e956b7c9d131646b9fce6f) or live stat progression. Do NOT use, adapt by inventing age, or treat its generated baseline as saved attributes. Existing mobile/tasks/AGE_FREE_STATUS_PROJECTION.md explicitly leaves baseline unavailable. Historical ATTRIBUTES.md age-based ranges and UI ordinary=4 versus documented ordinary reference=8 are not new defaults. Resolve only with current authoritative domain policy.
## Binding sequence
```mermaid
flowchart TD
 W[Existing authoritative world and committed receipts] --> G[Gateway scoped own_status]
 G --> C[Controller validation]
 C --> S[Session view and recovery state]
 S --> P[Read-only Character projection]
 P --> U[Approved Character UI]
 P --> M[Unavailable when data absent or unresolved]
```
| Work packet | Exact direction | Gate |
|---|---|---|
| CP-B1 | Preserve health, identity, credits, date/location and existing receipt-derived history; maintain missing vs zero | Reuse present projection; no new writers |
| CP-B2 | Reuse existing OwnedInventoryPanel/projectOwnedInventory in approved Inventory route instead of duplicating under Finances | Current owned rows only; verify scope, missing/empty, purchase vs possession and persistence |
| CP-B3 | Reuse existing reviewed ability presentation from M2_ABILITY_STATUS_ADOPTION.md, consume session abilityStatus when admitted | No fake Not awakened; only current validated scope; preserve locks and no hidden facts; native admission first |
| CP-B4 | 28 live natural attribute values and separate training | Blocked at inspected UI/gateway contract. Domain owner supplies age-free authoritative committed values, cap, progression and persistence contract; do not synthesize |
| CP-B5 | General XP, Ability XP, Ability-use points, level, attribute points | Separate sources and maxima/reset semantics required. Not mastery time, creation allocations or arbitrary XP. Keep approved labels unavailable until authoritative contract |
| CP-B6 | Reconcile eight routes, exact four indicators, six core tiles, one Character entry, remove legacy HUD | Preserve navigation memory and existing guards; no world state changes from inspection |
## Verification plan (not newly executed)
Reuse existing mixed runner and status tests; no parallel test suite: node --test tools/check_owned_inventory_model.mjs tools/check_m1_m2_owned_inventory_convergence.mjs tools/check_m2_verified_ability_page.mjs. Prior peer test evidence in M1_M2_OWNED_INVENTORY_ADOPTION.md and M2_ABILITY_STATUS_ADOPTION.md is scoped and historical, not current native acceptance. Before APK, run exact combined source gateway/controller/session and disposable save close/reopen; check ownership changes, ability acquisition/practice/unlock if admitted, zero/missing/invalid cases, pending suppression, 18 approved Character acceptance cases, Android back/large text/scroll. Validate actual data from a single authority. No paid build, no new implementation or test execution in this documentation increment.
## Next
Designated integrator adopts CP-B1/B2/B6 from existing sources and coordinates CP-B3 with native/ability owners. CP-B4/B5 remain explicit blockers rather than UI-generated state. No need to repeat this audit without new source. Continue pending UI screen designs (Move/travel, Journal/history) while domain dependencies are resolved; narrative expansion paused. Preserve all prior approved UI and artwork restriction.
