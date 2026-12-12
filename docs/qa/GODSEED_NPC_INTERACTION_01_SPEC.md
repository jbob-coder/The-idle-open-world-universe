# GODSEED — NPC interaction UI 01
2026-12-12 AST. Status: proposed design, not owner-approved, not implemented. UI-first scope only. Parent [UI blueprint](GODSEED_UI_FIRST_BLUEPRINT.md); companion [interactive HTML reference](GODSEED_NPC_INTERACTION_01_PROTOTYPE.html).
## 1. Existing implementation and constraints
PR #325 open/draft, observed head 4e038d067dd33fe7998b5b8cd7ad79d77ff444ae. Inspected mobile/index.js blob add62f5c5c14487fd83c50438a634f70e48b9be6; PhonePanel.js 1364036833358d7d3660dc6f846680db04beef6f; contact_actions.mjs 8c7d46f501201fb10e1013a6e881de92a13571c6; docs/NARRATIVE_VARIATION.md bd607a08f84ab6535a47d1bfab4d68098b364453. Existing story choices are model.view.choices; select(id) stages, act('continue') submits, guards block pending/busy/recovery. Existing contact permission helper supports revision-bound ASK_CONTACT and END_CONTACT with strict context checks; it is NOT a general NPC conversation engine. Preserve existing prepared-message send semantics and permissions separately; do not silently convert remote messages into face-to-face dialogue. Existing phone UI is scheduled for removal as a visible launcher, not deletion of underlying functionality. General role-based NPC interaction coverage is unverified. No new runtime or authored chapter content in this task.
## 2. Layout contract
Use the existing story shell, not a second full-screen conversation interface. One vertically scrollable column, safe-area-aware, width max 540dp with existing responsive horizontal inset. Preserve top location/time and approved three-line right drawer; use known NPC name/role as small contextual heading only. Narrative uses existing reading preferences, second-person novel-style text and actual committed results. No portrait, illustration, animation, audio, chat bubbles or free-text entry.
Bottom flow: eligible prepared choices; contextual Other actions if warranted; selected-intent summary with actual duration and knowable consequence when supplied; Continue; one Character control. All rows share existing storyControl minHeight 52dp and storyPrimary minHeight 56dp, shared typography, border, width, spacing and wrapping. Character matches the approved common component; do not create a new sizing token. These are verified current minimums, not fixed-height constraints. Use readable selected/disabled states, accessible labels, and natural line wrapping. Do not add a permanent NPC button.
## 3. Interaction catalog projection (examples only)
| NPC role/context | Candidate labels (not asserted live choices) |
|---|---|
| Neighbor | Greet; Ask about neighborhood; Offer assistance |
| Shopkeeper | Ask about goods; Buy or sell if admitted; Ask about work |
| Employer | Ask about vacancy; Discuss work; Negotiate if admitted |
| Health provider | Seek help; Ask about treatment |
| Unknown or unavailable | Existing eligible approach/leave actions, or truthful no-choices state |
Filter existing authored options by target identity, role, actual location, availability, relationship, knowledge and authoritative permissions. Do not implement a parallel eligibility evaluator in UI. Role alone does not guarantee a choice. Use the two contextual shortcuts + scoped Other actions convention when the common catalog requires it; the prototype's three options show an already opened contextual catalog, not three replacement permanent shortcuts. Unknown names and hidden motives stay unknown. No fixed personality count, dialogue corpus or new mechanics approved here.
## 4. Navigation and state
```mermaid
flowchart TD
 S[Shared story shell] --> N[Eligible NPC encounter]
 N --> C[Current authorized choices]
 C --> P[Select existing revision-bound intent]
 P --> V{Continue enabled?}
 V -->|Yes| E[Existing commit authority]
 E --> R[Actual outcome receipt and refreshed choices]
 R --> C
 R --> S
 V -->|No| C
 C -->|Passive back| S
 P --> O[Character or drawer]
 O --> P
 E -->|Uncertain outcome| H[Existing recovery flow]
 H --> R
```
Selection is not execution; browsing, opening a passive panel or backing out does not advance time. Revalidate against current model revision and session guards. Do not keep a stale selection if target/intent no longer eligible. Passive overlays preserve valid selection and reading position. Closing a UI is not an in-world farewell; if leaving requires actual movement, select and commit the existing action. Continue submits once via session authority, appends actual narrative, refreshes choices; no invented relationship increase, time, or guaranteed cooperation. During busy, pending, denied or uncertain outcomes use current lock/recovery semantics; never fabricate a success or re-submit automatically. Numeric relationship preview only where existing authoritative content supplies a knowable fixed change or supported range; otherwise omit or label conditional. Existing action consequence string is not evidence of actual outcome.
## 5. Prototype boundary
The companion HTML is an isolated visual reference with two switchable illustrative NPC roles, selectable prepared choices, disabled Continue until selection, passive Character overlay and sample result. It has no game data, no actual clock/relationship mutation, no NPC simulation and no production integration. Role switching and sample reset are review controls outside the fictional interface; never ship them. No artwork, network or external dependency. The displayed text, roles and times are noncanonical examples. In production use actual eligible choices and receipts, not prototype data.
## 6. Implementation acceptance (planned, not executed)
A01 shared 52dp/56dp minimums and matching width across story/combat/NPC; A02 320dp and larger layouts with enlarged fonts wrap without clipping; A03 one scroll owner and one bottom Character; A04 no legacy phone launcher or redundant menu; A05 only current authorized NPC actions; A06 hidden identity/motives not exposed; A07 select/back/overlay never commit or advance time; A08 stale target/action invalidation; A09 Continue exactly once under rapid taps; A10 committed response from actual receipt, with refreshed choices; A11 NPC refusal, unavailable and empty states; A12 unknown duration/relationship change not fabricated; A13 pending/uncertain state blocks submission and routes to recovery; A14 Android Back preserves valid pending selection and reading position; A15 committed outcome and conversation provenance survive save/load; A16 existing contact permission/message behavior retained; A17 no audio, runtime AI or decorative art; A18 no chapter or gameplay rule changes.
## 7. Handoff
Review UI 01 with owner; align actual components after approval through designated #325 integrator. Prototype not production. Next UI: Move/travel spatial representation and contextual routes; narrative N02–N10 remains paused. No merge, build, APK, CI, save, artwork or production changes.
