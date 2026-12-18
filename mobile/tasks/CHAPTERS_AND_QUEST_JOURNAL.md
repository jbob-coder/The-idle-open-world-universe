# GS-QUEST-001 — Chapter journal, side quests and deadlines

**Status: PARTIAL — Chronicle exploration journal.** Owner discussion 2026-11-30. Suggested leads: narrative/player experience and NPC/world peers. Extends [GS-STORY-001](STORY_PROGRESSION.md) and [GS-PHONE-001](SMARTPHONE_AND_COMMUNICATION.md). No code in this documentation session.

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
Status: PARTIAL. Receiving implementation increment recorded below. Receiving agent verifies HEAD, claims a scoped branch/task, coordinates with affected domain peers, and updates this record to IN PROGRESS, BLOCKED/PARTIAL or COMPLETE only with evidence. Record agent, base/implementation commits, PR, changed paths, contract versions, actual tests and results, independent review, device checks, limitations and next task. Retain the record. No self-approval. No runtime AI, no invented implementation/test results. Reference e5afb89eabec80b6b479aec12b194b96b23bf75d, PR #131. Read ../../docs/OWNER_DECISIONS.md, ../../docs/AGENT_COORDINATION.md, ../../docs/GAMEPLAY.md and ../NARRATION_HANDOFF.md.

## Chronicle exploration increment — 2026-11-30 (Puerto Rico)

- Base #137 `58a4a1b4b4115d6bd8d31b78531922ecf2bed326`, isolated branch `work/godseed-quest001-chronicle`, reservation #108 comment 7297409747. Chronicle now reads the existing scoped B2 receipt history and available movement; marks the optional lobby exploration complete only from actual committed arrival. Reopening derives the same record from existing history. No new state authority, reward, chapter, fake quest or deadline; no invented NPC interactions.
- Files: mobile/b2_journal.mjs, mobile/check_b2_journal.mjs, mobile/PhonePanel.js, mobile/phone_navigation.mjs, mobile/index.js, tools/m1a_player_session.mjs, this task. Optional host projection leaves existing consumers unchanged.
- Exact committed implementation `e81f088ae97e3fd81879442c1f2751f1d0602823`: 3/3 journal tests passed in V8 import/test adapter using actual B2 gateway modules and fixtures, including selection immutability, wait/travel/arrival, repeat wait, identical reopen, and foreign epoch rejection. 16/16 existing phone navigation groups passed in V8. Native Node/SQLite, React layout, Expo bundle and device NOT RUN. Independent 01/04 review required. No device test or complete quest lifecycle. Timed opportunity, expiry, recurrence, contact eligibility and persistent chapter objectives require reviewed world/NPC authority. Do not mark COMPLETE.


## CURRENT — Optional RPG practice opportunity (2026-12-13 AST)

Owner scope e73ba806e / #108 7675233306: employment optional; prioritize meaningful events and character development. Reservation 7675354817; base 9dc0817c, implementation 9c5c9b3ea4f3c711a48710d5738813c5fdc4d6b0, tested checkout 09f889bb7d84e76a42ea6b992c87b331a2de3997. Six source/test paths verified by readback. Existing journal now presents a practice bout only when the actual current eligible choice is offered. Existing scoped receipts determine active/completed/withdrawn status and actual exchanges, landed strikes and historical HP loss. No new writer, reward, moral classification or deadline. Existing objective selection and Continue retain authority; stale, duplicate and blocked selection rejected. Small functional PhonePanel section; no rendered device proof.

Native run49130338154/job151131692716 original logs read: 7/7 TAP, zero failures. Three unemployed zero-Credits profiles, each 15 committed actions and exact reopen: Agility/Balance7, unrelated Strength20, one landed strike and zero HP loss via guard/opening; Agility/Balance8 and12, three landed strikes and four HP lost when choosing exchanges. Rollback and recovery tested. Current qualification is binary; 12 gives no additional effect over8. Synthetic review values, not approved balance. Consenting practice only, not a hero/villain event, no ability effect in combat. Separate peers own actual ability and tactical file SQLite tests; no duplicate dispatch. No main, peer, real save, APK or default activation.

Next: connect authored hero/villain opportunities and actual ability effects to world challenges, preserve optional work, integrate released candidates with affected review. Full genesis, remaining stats, 50 executable cores and Android remain open. After all mechanics connect, inventory every reachable word, paragraph, dialogue, choice and rendered screen. Review second-person narration, natural NPC speech, factual continuity, theme, clarity, redundant text and layout. Record before/after, rationale, alternatives, source, conditions, evidence and rollback using existing records; test wrapping, reading position, touch and accessibility. Follow c4df0c11 editorial protocol and current owner scope. Rollback omit this isolated branch.
