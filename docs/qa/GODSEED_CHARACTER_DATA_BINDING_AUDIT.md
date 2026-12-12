# GODSEED — Character UI data-binding audit
2026-12-12 AST. Documentation only. Owner-approved visual specification remains unchanged (b24506908f671cc55504f22dc06bfaef7dfca879, docs/qa/CHARACTER_PANEL_OWNER_SPECIFICATION.md). This audit distinguishes catalog definitions from runtime values; source inspection is not installed APK verification.
## Inspected sources
- PR #325 open, head 4e038d067dd33fe7998b5b8cd7ad79d77ff444ae: mobile/ApprovedStatusPanel.js 4c36086da98c05858f58231acb963fd8fc64e46e; mobile/approved_status_model.mjs e6e2c0dbaa359bfaa9b9e29a108e108beef8ebf4; mobile/approved_status_routes.mjs 9dce48985e3fe1fb4c8161d87499bba45c2cb8b0; mobile/player_preferences.mjs 0eff43466e5a2b24c2961396cef319958130c7d3.
- Separate peer candidate 98515e11b84cb85d88b3e49305a2e8a559401d81: same model and routes, panel 2fd14e8af0621cf46a87c2de91b0459880e36d93, OwnedInventoryPanel.js 44608e0c139891865780b7d111d8b10dd7cc4a09, balance_status_evidence.mjs 1eb01aa64bd586f4db53ad018d192b89a166c475. Not proof of adoption or release.
## Data availability at inspected UI boundary
| Field | Observed projection | Required presentation |
|---|---|---|
| Name, background, alias, declared path, alignment | Validated profile and/or scoped ownStatus | Actual value only, preserve distinction between declared path and current alignment |
| Health | ownStatus.health validated integer current/max | Actual ratio and percentage if valid |
| Clean/dirty credits | ownStatus.credits minor units via formatMinor | Actual formatted amounts |
| Date/location | view.date/location | Actual view values |
| 28 attributes (10 Physical, 10 Mental, 8 Social) | Catalog names/descriptions available; every value/training/restriction set to null by buildApprovedStatus | Preserve names, show unavailable rather than 0 or demo value |
| Level, attribute points, condition, injuries, status effects, species, occupation, affiliation, title | Explicit null in inspected status model | No inferred values |
| General XP, Ability XP, Ability-use points | No authoritative projection in this model | Separate rows as approved, unavailable until existing authoritative contracts are admitted |
| Balance practice | Validated receipt-derived evidence, cross-checks activity and practice, scoped FIX-P, rejects busy/pending | Evidence only; never equate practice time with attribute score or XP |
| Finance history | Existing view.financeHistory read-only | Historical records, not current employment or inventory |
| Owned inventory | Separate peer candidate includes OwnedInventoryPanel under Finances, scoped read-only shop items | Reconcile into approved Inventory route; no ownership inferred from purchases; broader custody/use unavailable |
| Abilities/field mastery/public standing | Interim UI, unknown ownership/techniques/earned proficiency/rank | Show actual admitted values only; creation selections not earned mastery |
## Layout gap
Approved design requires four top bars, six core stats (Strength, Agility, Endurance, Intelligence, Perception, Charisma), eight detail routes including Inventory and Personal details. Inspected routes have seven entries and no separate inventory route; peer panel adds owned shop items inside Finances. Both inspected variants retain status/phone/menu HUD. Do not consider the earlier design implemented. Preserve approved reading layout, no phone, no artwork, one Character entry, correct back/close and accessible scroll.
## Recommended bounded next work
Designated integrator should reuse existing status model and navigation memory, reconcile existing inventory candidate without competing writers, and map actual committed fields after checking native feature admission with responsible domain owners. Do not create a new XP system, assign attribute defaults, introduce stamina/mana, or change acquisition/progression rules to make the UI look complete. Use Unavailable with accessible labels for missing values; keep 0 distinct. If actual attribute maximum is validated, display round(100*current/max), not success probability; separate training progress. Preserve receipt and session authority. Test all 18 original CP acceptance cases with actual source and Android after integration; verify real state transitions and persistence. Scope: no production code, no gameplay or APK changes, no executed runtime tests. Narrative remains paused.
