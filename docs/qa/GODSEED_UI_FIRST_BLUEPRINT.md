# GODSEED — UI-first delivery blueprint
2026-12-12 AST. Owner directed: finish UI and complete the application before returning to game details, mechanics and gameplay updates. This is a sequencing decision, not approval of all proposals below or permission to disable existing mechanics. Keep the current playable scope and one authoritative integration path. Pause narrative N02–N10; retain the N02 proposal at 62b49af67a860ac6fbd675ab61c732ba397014f2 without treating it as approved canon.
## Verified baseline
PR #325 remains open/draft at 4e038d067dd33fe7998b5b8cd7ad79d77ff444ae. Inspected mobile/index.js (add62f5c5c14487fd83c50438a634f70e48b9be6), docs/INTERFACE.md, docs/NARRATIVE_VARIATION.md and #325 decision thread. Also inspected peer interaction candidate 98515e11b84cb85d88b3e49305a2e8a559401d81 (index.js d06c8dfd25c1030f9062c5dae3380e18ea4f9a13), not yet adopted into #325. Both inspected UI sources still expose legacy Current/History, Status, Phone and Menu controls instead of the approved single Character and drawer. Do not equate approval, static code evidence or peer tests with installed-device acceptance. Earlier animated/art title concepts are superseded by indefinite artwork lock. No runtime AI/audio or new art; retain original asset files.
## Screen ledger (design state, not implementation completion)
| Area | Design baseline | Remaining scope |
|---|---|---|
| Loading / title | Prior owner direction, latest book-style text-only title | Verify launch, errors, four controls, no title artwork or delay |
| New game / introduction | Existing age-free creation and B2 introduction | Review field order, validation, back, layout and save/session authority |
| Story / action catalog | Approved reading column, two shortcuts, scoped Other actions, search/filter, select/Continue | Implement coherent shared shell, visible time/target where known, one scroll |
| Character | Approved exact displayed prototype (spec b24506908f671cc55504f22dc06bfaef7dfca879) | Connect eight detail routes to authoritative values; no fake XP or stats |
| Drawer / settings | Approved in #325 comments 7610006477, 7610180523, 7621365157 | Remove visible phone launcher without removing domain functions; persist reading prefs and return route |
| Combat | Approved #325 comment 7621446814 | Same action dimensions and receipt authority; contextual details only |
| NPC interaction | Next design, proposal below | Review, then bind existing feasible interaction intents |
| Move / travel | Spatial text/line map pending | Actual distances and accessible routes; no decorative map assets |
| Journal / action history | Approved drawer destinations, detail design pending | Known objectives and actual receipts; preserve reading position |
| News / contacts / calendar | Existing domain routes; replacement placement pending | Preserve functionality after phone removal; no new mechanics |
| Trade / item interactions | Detail design pending | Existing item ownership, prices, feasibility and results only |
| Saved characters / load / development | Existing routes, detail design pending | Existing save policy, confirmation, errors, recovery, development gate |
| Application-wide | Pending integrated acceptance | Android Back, large text, narrow display, safe areas, no duplicate buttons, failure states, offline save/load |
## Shared action geometry
Current inspected storyControl minimum 52dp, storyPrimary minimum 56dp, common story width and padding. Reuse a single action-row/Continue component across story, combat and NPC interaction; use same width, typography, spacing and minimum heights, allow wrapping for accessibility rather than clipping. These are existing source metrics, not a new owner-fixed size. Character remains one persistent bottom control; drawer opens without advancing time or rearranging story. Preserve selection and position when navigating passive panels. Never duplicate commit or fabricate an available action.
## Next bounded design: NPC interaction 01 (pending approval)
Use the same text-only story shell. Header: existing location/time and right drawer. Narrative: known NPC identity/role and observable situation, latest actual dialogue or result. Bottom: eligible authored interaction choices, contextual Other actions if applicable, selected intent and actual duration/known consequence if available, Continue, Character. Do not add a separate dialogue HUD or permanent trade/threat button. An NPC's role, relationship, current availability and knowledge filter the existing interaction catalog. Example shopkeeper may have Ask about goods / Trade / Talk; example neighbor may have Greet / Ask about neighborhood / Offer help. Examples are illustrative only. No new NPC identities, scripted response canon, new actions or gameplay semantics. Selecting or browsing does not advance time; existing validated Continue resolves actual action and NPC response. Back/cancel before commit is passive; ending a conversation if it is a world action follows existing authority. If an NPC is unavailable, show accurate reason only when known; never invent a response. Numeric relationship previews only when authorized and known, per existing NARRATIVE_VARIATION.md. No fabricated outcomes in production.
```mermaid
flowchart TD
 A[Story shared shell] --> B[Eligible NPC interaction]
 B --> C[Contextual authored options]
 C --> D[Select complete intent]
 D --> E[Continue once]
 E --> F[Existing authoritative validation and resolution]
 F --> G[Actual receipt and narrative]
 G --> C
 G --> A
 C -->|Passive back| A
```
## Delivery order and acceptance
1. Finish remaining screen design incrementally: NPC, travel, journal/history, secondary information and transactions, creation/save/recovery.
2. Reconcile approved shell and peer implementation through #325 designated owner; use existing model and callbacks, no parallel gameplay engine or duplicate build. Existing gameplay remains functional; do not add new mechanics to fill missing UI.
3. Integrate screens and shared dimensions; execute real source/unit/integration checks and verify an exact-source Android APK on narrow and large-text layouts, including requested Galaxy A54 where available. Verify every route, back navigation, selection without time advancement, committed outcome exactly once, persistence/recovery and unavailable/error states. No artwork restoration after pass.
4. Only after complete UI and functioning application acceptance resume N02 narrative and gameplay expansion. Existing release requirements (including 50 usable cores) are not silently waived; UI-first means defer new scope, not claim release readiness with missing required functionality.
## Limits
Documentation only. NPC design pending owner review. Actual navigation, screen rendering, current native feature admission, Android package and device tests unverified in this turn. No gameplay, assets, APK, workflow, integration branch or save changes.
