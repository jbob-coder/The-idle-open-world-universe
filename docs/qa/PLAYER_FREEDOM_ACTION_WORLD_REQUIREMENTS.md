# GODSEED — Player freedom and action-driven world
Owner design session: December 10, 2026 (Puerto Rico). Requirements record; not evidence of implemented gameplay.

## Owner-confirmed requirements
- Central goal: let the player do what they want. Do not lock the player into one gameplay domain, class of activity, or predetermined storyline. Alignment may affect difficulty and consequences, not arbitrarily deny an activity. Robbery of ordinary NPCs is expressly allowed without quest gating.
- Time advances from actions, not a mandatory schedule or daily quota. Reject the time-directed scheduling interface as the main gameplay loop. Show the expected time cost before commitment. Predetermine costs for routine actions; reason about actual travel distance, movement speed and relevant conditions. Do not invent geographic measurements as canon.
- Early play emphasizes the living environment and ordinary life; provide accessible phone, inventory and local interactions. Early choices need not all be dramatic. Combat, negotiations, exploration and other domains remain possible as circumstances permit; the economy is a supporting system, not a compulsory main loop.
- NPCs live independent lives, make decisions, develop relationships, progress and may die without player involvement.
- The player needs a way to attempt intentions not shown in the immediate action list.
- Persistent changes to organizations, territory, relationships and economy are possible.
- Permanent consequences including imprisonment, injuries, loss of abilities and death are possible, subject to the implemented rules.
- Major world events occur independently of player participation; opportunities can be missed or intercepted.
- Keep artwork disabled until the owner personally restores or expressly authorizes it. Do not introduce runtime AI.

## Delegated design decisions
Owner delegated the preceding clarification choices except explicitly requiring robbery to be allowed. The assistant chose: permit physically possible implemented attempts even at low odds; allow fictional crime and social actions without quest gating; alignment emerges from behavior; NPC knowledge derives from experience or credible information, not omniscient global updates; no permanent class lock, and compatible skills/professions can develop together. Preserve established one-core-power constraints unless separately changed by the owner.
Proposed distinction: opening a passive interface (inventory, phone overview, status) is zero game time; an in-world action (searching a bag, reading messages, calling someone) may take time. This is an interpretation to verify against owner intent and existing mechanics, not an independently confirmed requirement.

## Implementation contract (proposed, not yet approved as code)
- State and actual world conditions determine available targets. A separate discoverable action catalog exposes supported intents beyond shortcuts; never imply a free-text parser can execute every imaginable action.
- Resolve an intent against implemented action definitions, physical prerequisites, target reachability and known information. Distinguish unavailable mechanic, physically impossible action, and possible attempt with a chance of failure. No arbitrary alignment or quest gates.
- Preview expected time and material known consequences. Ordinary action costs come from data; travel derives from route distance and supported speed/conditions. If uncertainty exists, show an estimate/range; account for elapsed time from the actual outcome or interruption.
- On commit: validate current state, apply the action exactly once through the authoritative engine, advance the world clock consistently, process independent events/NPC activity, persist the receipt, then render updated state and options. Preserve recovery and save invariants. Avoid inventing results when execution fails.
- A passive view or action preview must not silently advance time. No forced agenda or limited number of actions per day.
- Simulation scope must scale; use appropriate event scheduling and bounded work rather than assuming every NPC needs a frame-by-frame simulation. Scheduling internals are not a player scheduling UI.

## Acceptance scenarios
1. Open passive inventory; verify no time change under the proposed view rule. Search an object; show time before commit and reconcile receipt afterward.
2. Attempt a low-success legal action and an NPC robbery; verify action availability depends on world conditions, not alignment or quest membership. Outcomes follow engine rules.
3. Travel different route lengths; verify preview is grounded in distances and speed, and interruption time reconciles with the actual receipt.
4. Let game time pass while away from NPCs; verify autonomous state changes, independent events and missed opportunities survive save/reload.
5. Attempt a supported action omitted from shortcuts; reach it via the action catalog. Unsupported intentions return honest explanations, without fake success.
6. Shift from ordinary life to combat or negotiation and back without a permanent gameplay-mode lock.
7. Verify consequential changes and failures persist according to the established rules. Exercise rollback/recovery and duplicate submission guards.
8. Stress test 10/50/100 actions on Android, including routine repetition, crowded locations and long narrative; count interaction costs. No success claims until tested.

## Design exploration update
Previous planner/timeline-of-future-activities concept rejected by owner: it made gameplay feel like a scheduling simulator with limited daily choices. Preserve its rejection reason; do not reintroduce mandatory plans. Next randomized prototypes must explore action-driven freedom, visible time costs and living-world feedback. The design exploration protocol is in RANDOMIZED_UI_DESIGN_METHOD.md.

No production edits or approval to merge are implied by this document. Review the actual runtime before implementation and reconcile with existing design locks and agent ownership. Where older rules conflict, raise the exact conflict for owner review instead of silently discarding them.
