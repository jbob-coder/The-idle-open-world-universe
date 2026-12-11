# GODSEED — Narrative 01: foundation and review boundaries
Status: owner requested incremental documentation of the critique. Design proposal, not approval of new canon. Documentation only.
Predecessor: [ten-chapter blueprint](GODSEED_TEN_CHAPTER_STORY_BLUEPRINT.md), immutable baseline 853e0a818241d016193ad6296598933d0d9b219c.
Inspected: current documentation branch blueprint blob b4ce223fa28dedf2190aaca57dceffbcc0184b83; docs/OWNER_DECISIONS.md blob 563b0f2cda1370db0ce19fc67f03c9de4277f37b. That branch is historical relative to active integration; reconcile with latest owner decisions before implementation.

## N01 — Core architecture
1. The established opening and ordinary local life come first. Show the player's surroundings, obligations, opportunities and meaningful relationships without compulsory routine.
2. The main authored storyline investigates the cosmic mystery. Chapters organize that narrative, not every activity or a mandatory linear route.
3. Predetermined world events have authored prerequisites, causal dependencies and timing. They may occur without player participation. Do not force all events on a fixed calendar or teleport NPCs.
4. Player agency changes encounter routes, decisions and feasible consequences. A shared persistent world and clock connect ordinary life, NPC actions and story progress. Relevant completed activities may satisfy explicit story conditions. Unrelated repetition or elapsed days alone must not magically reveal evidence.
5. NPCs have their own goals, relationships, knowledge and feasible actions. They are not merely sources of clues. Author contextual dialogue, refusals and alternative access to essential information; do not guarantee cooperation.
6. The player's ability discovery and progression should have meaningful personal consequences. Preserve the current authoritative acquisition rules, one-core limit and age-free policy; this document neither changes eligibility nor makes possession or awakening compulsory for narrative progress.
7. All dialogue, events and outcomes are authored and selected by validated context; no runtime AI or audio. Preserve text-only UI and previously approved bottom-action sizing. No artwork activation.
8. Narrative may expose only facts known or observable to the player. Private author truth, uncertain testimony and player knowledge are different records. Actual committed outcomes, not narration alone, determine state changes.

```mermaid
flowchart TD
 W[World events and NPC schedules] --> S[Shared world state]
 P[Player free-roam actions] --> R[Validated outcome]
 R --> S
 S --> C{Authored story conditions met?}
 C -->|No| F[Continue ordinary life]
 C -->|Yes| N[Eligible narrative development]
 N --> F
 F --> P
```

## Critique and proposed correction
The existing ten-chapter outline overweights clue collection, does not establish enough personal relationships, and has no defined underlying mystery. Keep it as a historical draft, not a production plot specification. Do not replace the existing opening, invent NPC identities, lock a cosmic cause or change acquisition rules here.
Proposed pacing (not approved chapter allocations): chapters 1–2 ordinary life; 3–4 disruption/discovery; 5–7 abilities/consequences; 8–10 conflict/mystery. Adjust once event and NPC dependencies are known. The actual world chronology need not match each player's chapter index.

## Acceptance questions for N01 (design checks, not runtime tests)
- Can ordinary life continue without accepting a story lead?
- Can a missed event have a consistent authored alternative without exposing hidden knowledge?
- Can NPCs act independently and refuse without creating unavoidable story deadlocks?
- Can a character without an acquired ability continue the mystery without changing acquisition rules?
- Does each proposed chapter create a meaningful experience beyond collecting a clue?
- Are player-known facts separated from private author truth and all consequential changes tied to committed outcomes?

## Incremental documentation sequence
| Module | Scope | State |
|---|---|---|
| N01 | Foundation and boundaries | Documented proposal; this file |
| N02 | Mystery truth and limits of revelation | Pending; define privately, do not guess canon |
| N03 | Key NPCs, goals, relationships and knowledge | Pending; inspect existing roster |
| N04 | World event chronology and causal dependencies | Pending; inspect existing clock and events |
| N05 | Opening and chapters 1–2 | Pending; review N02–N04 first |
| N06 | Chapters 3–4 | Pending |
| N07 | Chapters 5–7 | Pending |
| N08 | Chapters 8–10 and continuation | Pending |
| N09 | Dialogue variants, alternate routes and consequences | Pending; develop alongside each approved chapter |
| N10 | Integrated design audit and implementation acceptance | Pending |

Work one bounded module at a time. Inspect relevant source and latest owner decisions, separate confirmed requirements from proposals and unresolved facts, document reasons, verify remote readback, and record the next bounded task. Do not treat a draft or a successful document write as gameplay implementation, canon approval, or test evidence. Preserve prior files and agent ownership. No production code, merge, build, APK or save changes authorized.
