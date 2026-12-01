# GS-QUEST-001 — Chapter journal, side quests and deadlines

**Status: PARTIAL — read-only Chronicle exploration objective and receipt-backed milestone history connected to B2 preview; authoritative quest lifecycle and deadlines pending.** Owner discussion 2026-11-30. Suggested leads: narrative/player experience and NPC/world peers. Extends [GS-STORY-001](STORY_PROGRESSION.md) and [GS-PHONE-001](SMARTPHONE_AND_COMMUNICATION.md). No code in this documentation session.

## Confirmed owner requirements
- Phone journal records completed story tasks and chapter progress: short task description, actual player decision, actual outcome, and known consequences (for example a changed relationship). Do not expose secret effects until discovered.
- Available main objectives and side quests appear on the phone. Provide a clear initiation instruction and feasible ways to engage: visit a character, text them, or arrange a meeting depending on actual context.
- Both non-expiring and time-limited quests exist. For expiring opportunities show a small notification above the story with the actual deadline in fictional game time, so the player can prepare. Show deadline in quest details too.
- Some missed/expired opportunities may return; create many varied quest definitions and select them based on the player's stage, progression and actual world conditions. Owner delegates quest design and variation within these constraints. No guaranteed recurrence of every expired quest.
- Maintain independent story/life progression. Quest availability must not arbitrarily lock otherwise feasible ordinary gameplay. Preserve the player's freedom to defer story objectives and NPC autonomy.

## Proposed design for receiving agents
- Separate immutable authored quest definitions from persistent opportunity instances. Definitions describe eligibility, NPC/location dependencies, available initiation paths, deadline policy, recurrence policy, resolution conditions, authored summaries and actual effect references. Instance identity distinguishes a new opportunity from the past expired one. Reuse reviewed contracts and stable IDs rather than creating a competing state authority.
- Proposed states: available, accepted/in progress, completed, expired, canceled or otherwise closed. Exact state names and boundary rules are engineering choices. Track offered time, deadline when applicable, actual acceptance/resolution event, outcome evidence, and recurrence lineage. Do not silently reopen a completed/expired instance or duplicate rewards.
- Non-expiring means no artificial clock deadline, not guaranteed availability forever: actual NPC death, changed access, conflicting world outcomes or other real constraints may close an opportunity.
- Expiry is evaluated on authoritative fictional time, including long actions crossing a deadline. Review inclusive/exclusive boundary and whether a timely accepted quest has a distinct completion deadline. Reading, UI browsing and wall-clock waiting do not expire quests. Show only known deadlines. Do not imply a deadline exists if none is defined.
- Recommended compact top notification, with multiple deadlines ordered by urgency and a nonblocking overflow indication. Full details remain accessible in the phone. Preserve accessibility, readability and existing header/Continue. Notification does not interrupt or advance story by itself. Notification frequency/grouping and warning lead time remain delegated, subject to device review.
- Journal derives summaries from actual committed choices/effects and permitted observations. No guessed choices, fabricated outcome, hidden relationship motives, enemy plans, or private NPC knowledge. Preserve prior text and append later discovered consequences with provenance rather than rewriting history. Use authored bundled variants, no runtime AI.
- Recurrence eligibility uses real progression, age, capability, location, known relationships, event chronology, past outcomes and current world state. Author multiple mechanically/contextually distinct quest opportunities, not superficial text swaps. Support finite curated content and reusable rules without promising infinite unique stories. Cooldowns, caps, reward rules and balance need review; prevent repeat farming. Preserve irreversible consequences under applicable save/rewind policy.

## Example (illustrative, not canon)
A known NPC offers to meet before 18:00 today. The phone explains who, where and available contact/visit options. A top notice displays the deadline. The player may train first, text to request a different time, attend, or ignore it. The NPC may refuse or reschedule. If the opportunity expires, retain the missed record; a later independently eligible meeting may be offered with a new identity and context, not a reset of the original.

## Suggested flow
```mermaid
flowchart TD
 A[Authored quest definitions] --> B[Evaluate actual world and player eligibility]
 B --> C[Available opportunity]
 C --> D[Phone guidance and known deadline]
 D --> E[Eligible player action]
 E --> F[Resolve through world and NPC authority]
 F --> G[Committed outcome and journal entry]
 C --> H[Deadline or world change]
 H --> I[Closed or expired instance]
 I --> J[Check later recurrence eligibility]
 J --> B
```

## Acceptance
- Actual committed task, decision and known outcome appear in journal; secret consequences do not leak.
- Available main/side objectives offer accurate initiation methods and actual contact/location requirements. Unlinked/unavailable NPCs do not become reachable simply because a quest exists.
- A non-expiring quest survives passage of time if actual eligibility remains; a timed quest shows accurate fictional deadline above story and in phone. Reading changes neither time nor status. Long actions cross deadlines correctly; test exact boundary and multiple notices.
- NPC refusal/cancellation/rescheduling produces real distinct outcomes. Expired quest history remains; eligible later recurrence has a new identity and context. Ineligible recurrence is not created. Duplicate submissions/recovery do not duplicate rewards.
- Ordinary feasible activity remains available while story paused; NPC schedules remain independent. Save/reopen restores journal, deadlines, opportunity identity and outcomes; approved rewind preserves consistency.
- Implement first small end-to-end reviewed quest slice, then broaden authored catalog in batches. Run affected core/native tests, real gateway tests and device checks; record exact evidence. Do not activate unfinished content.

Open decisions: canonical chapter count/names, quest catalog size, precise UI placement, notification grouping/lead times, accepted-versus-completion deadlines, recurrence tuning, reward policies, and exact dependency contracts. Agent may propose and verify compatible technical/balance details; owner has not supplied numeric values.

## Handoff and completion record
Status: PENDING IMPLEMENTATION. Documentation session only; no gameplay work authorized in this session. Receiving agent verifies HEAD, claims a scoped branch/task, coordinates with affected domain peers, and updates this record to IN PROGRESS, BLOCKED/PARTIAL or COMPLETE only with evidence. Record agent, base/implementation commits, PR, changed paths, contract versions, actual tests and results, independent review, device checks, limitations and next task. Retain the record. No self-approval. No runtime AI, no invented implementation/test results. Reference e5afb89eabec80b6b479aec12b194b96b23bf75d, PR #131. Read ../../docs/OWNER_DECISIONS.md, ../../docs/AGENT_COORDINATION.md, ../../docs/GAMEPLAY.md and ../NARRATION_HANDOFF.md.

## Implementation checkpoint — 2026-11-30

- Branch: `work/godseed-chronicle-receipts-20261130`; base #137 `58a4a1b4b4115d6bd8d31b78531922ecf2bed326`; implementation `31aca274223d859cf208255cd02e5cba9acbb56d`.
- `tools/b2_chronicle.mjs`: read-only projection from existing validated actor frame, `m1a-demo-v1`, existing Gregorian millisecond calendar, and committed receipt history. Optional B2 exploration goal, actual available movement instruction, completed landing/lobby milestones, actual fictional completion dates and committed walk/resume intent. Inconsistent view/receipt scope, revision chain or arrival sequence fails closed. Wait or selection does not complete objectives. No quest reward or new save authority. Goal is a preview suggestion, not a canonical quest or chapter.
- `tools/m1a_player_session.mjs`: adds public journal projection only. `mobile/PhonePanel.js` and `mobile/index.js`: expose Chronicle's real exploration history and optional goal; no submission controls, fake deadlines, invented quest availability, or world mutation. Existing phone access/return preserved by unchanged navigation. Newer #132 availability refinements must be retained at integration.
- `tools/check_b2_chronicle.mjs`: four new tests; exact published files exercised with the actual B2 gateway and in-memory CAS. **11/11 V8 adapter tests PASS** (4 new + 7 existing player-session tests); module/assert/filesystem adapter, not native Node. Includes selection/reading byte stability, blocked movement, wait without completion, both arrivals, reopen parity, no duplicate milestones, privacy and inconsistent/forged WAIT arrival rejection. Blob hashes: projector `2f22ad6b47f72beca8cd673959961528b3578fa8`, test `b1c8eb5ff49f01581d4e641650831d171dc1c9db`, session `7e9f31091264f2806e7e8f9e8e50c1e528259bb6`. Native Node/SQLite, JSX bundle and Android device NOT RUN. No paid CI triggered.
- Delegated implementation decision: completion derives from existing arrival receipts rather than a second mutable objective ledger; displayed decisions are row-derived descriptions, not historical choice-label snapshots. Projection assumes upstream validated receipt semantics; #129 causality guard still requires adoption. Full trusted history re-read remains bounded by existing preview architecture, not a scalable quest index.
- Remaining: 01/02/04 review of real opportunity definitions, instance identity, acceptance/completion deadline boundaries, expiry on actual clock advancement, recurrence lineage, NPC availability, rewards, persistent journal and notification projection. Timed quests remain explicitly disconnected. Independent review and native/Android verification pending; no main or peer branch edit, no new APK or save mutation. Mark COMPLETE only after the outstanding acceptance criteria pass.
