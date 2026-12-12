# GS-QUEST-001 — Chapter journal, side quests and deadlines

**Status: PARTIAL — Chronicle exploration journal; timed opportunity implementation pending independent contract review.** Owner discussion 2026-11-30. Suggested leads: narrative/player experience and NPC/world peers. Extends [GS-STORY-001](STORY_PROGRESSION.md) and [GS-PHONE-001](SMARTPHONE_AND_COMMUNICATION.md). No code in this documentation session.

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
- Recurrence eligibility uses real progression, actual qualifications, capability, location, known relationships, event chronology, past outcomes and current world state. Author multiple mechanically/contextually distinct quest opportunities, not superficial text swaps. Support finite curated content and reusable rules without promising infinite unique stories. Cooldowns, caps, reward rules and balance need review; prevent repeat farming. Preserve irreversible consequences under applicable save/rewind policy.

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


## CURRENT — v7.3 timed opportunity / appointment slice (2026-12-12 AST)

Reservation #108 7659008890; exact combined review base `4594f6eb2780ff0e7ec2a971edca197c404b7bc1`, not a designated APK. Actual PhonePanel.js blob 68f6845b explicitly states chapter quests and timed opportunities are not connected. Existing journal_record_actions.mjs 47e344c9 binds existing authoritative exploration/observation/contact choices, not appointments. Existing exploration milestone remains valid. Corrected the obsolete recurrence age criterion above: no biological age input, storage, inference or proxy. Current #103 D3 and #108 age-free direction supersede older questionnaire language. Artwork remains eliminated; no runtime AI. No gameplay code changed.

### Minimal contract proposed for independent 01/02/04 review — not new owner canon

- First playable increment: one noncanonical review appointment offered by a known, eligible NPC through an existing prepared interaction, with a future fictional-time attendance window. No new canonical person, invented relationship, reward, world writer, phone application or forced time skip. Reuse an existing reviewed NPC/location when the affected owners identify the exact fixture. Keep the initial exploration objective unchanged.
- Reuse existing authoritative Clock transaction, NPC availability and actor-scoped receipt. Definition version + world/epoch + stable opportunity instance ID binds the original offer. State stored in authoritative checkpoint/replay, never inferred from screen navigation. Existing saves without this version have no appointment state; no implicit migration or activation.
- Proposed states: offered, scheduled, completed, expired, canceled. Refusal leaves the offer unchanged or closes it only by explicit authored policy; an early meeting is a separate ordinary encounter, not automatic completion. Reschedule creates a revised window for the same unresolved instance via actual NPC consent and committed action; retain prior schedule evidence. Recurrence remains a later separate instance; never reset a terminal record.
- Proposed attendance window uses integer fictional milliseconds in the existing clock unit, start inclusive/end exclusive. Final interaction must resolve before the end; if an action crosses expiry, settle deadline by actual clock progression before granting completion. Use established ordered world events and CAS; do not create a second timer. UI reading, selecting, or background wall time does not advance it. Exact boundary is a delegated engineering proposal; review before implementation.
- Eligibility requires current actor/world/epoch/revision, actual known NPC, authorized location or contact method, NPC independent availability, and valid authored interaction; no age, hidden NPC schedule disclosure or fabricated invitation. Only accepted known window, known meeting place, actual status and actionable current choices are visible. The story notice is passive; Journal reads the same committed view. No separate UI mutation, automatic travel, automatic NPC consent or fabricated completion.
- First increment has no monetary or item reward; prove the lifecycle and nonblocking ordinary play first. Later rewards need typed existing transaction effects with one terminal resolution identity. Preserve single Continue authority, receipt-driven second-person authored narrative, recover/reopen and deterministic replay.

```mermaid
flowchart TD
 A[Existing NPC interaction] --> B[Committed offer / consent]
 B --> C[One authoritative scheduled instance]
 C --> D[Ordinary play advances Clock]
 D --> E{Actual encounter and window valid?}
 E -->|Yes| F[Commit completion and authored receipt]
 E -->|No / expired| G[Remain scheduled or close by policy]
 F --> H[Scoped Journal and passive story notice]
 G --> H
```

### First executable acceptance cases

| ID | Scenario | Required observation |
|---|---|---|
| Q01 | Accept a future appointment via prepared action | One committed instance; known deadline/location visible |
| Q02 | Read Journal, select/cancel, then do unrelated work/training | No time/state from reads or selection; ordinary activity advances Clock |
| Q03 | Attempt early encounter | NPC actual availability decides; no automatic completion |
| Q04 | Arrive and resolve within window | Exactly one completion receipt; no duplicate on retry |
| Q05 | NPC refuses or cancels | No forced attendance, invented outcome or inaccessible contact |
| Q06 | Long action crosses deadline; exact end boundary | Expired once by fictional clock; no late completion |
| Q07 | Save/reopen after schedule and terminal outcome | Same ID/window/status and receipt; no extra writer or duplicated effect |
| Q08 | Unauthorized/stale/foreign request and unseen NPC information | Denied without mutation; no private schedule facts exposed |

Implementation gate: independent review of actual fixture, persisted schema/version, chronological ordering with NPC clock and existing gateway contract. Start with Q01–Q08 in actual gateway/Node memory CAS and SQLite, then exact app entrypoint and installed-device flow. No disconnected synthetic quest engine or fake completed UI. Keep current release lane separate; do not delay its first internal APK on unreviewed content. Full delivery still requires remaining #297 and 50 distinct admitted executable cores; Echo Census AB-00002 banned by current #108 owner correction 7658945358, retirement owned elsewhere.

### Self-prompt v7.3 — complete the next player-visible capability

Start at latest #108, #297, main OWNER_DECISIONS and exact selected source; use this task file as the quest-specific index, not a replacement ledger. Treat source pins as evidence scope, not latest release. Read only affected calendar/gateway/NPC/Journal contracts. Reject obsolete age, artwork and ability admission references. Stop auditing the resolved mixed timeout unless a new measured regression exists. Preserve all active peer reservations and existing one-APK lane. Request scoped independent review of the above contract and fixture; after acceptance implement the smallest real appointment lifecycle in the existing transaction architecture, run Q01–Q08, record exact source/test evidence and advance to the next unfinished gameplay system. If peer gate remains unresolved, work on an independently reviewed requirement rather than inventing another engine or claiming feature completion. Revise this decision on stronger evidence, retain history and rollback by omitting the documentation-only child. No new tests executed; source and policy comparison only.


## CURRENT — v7.4 executable appointment boundary review (2026-12-12 AST)

Reservation #108 7659119009. Independent reviewer 63767172306a39506ba295cb894523f0f7bcc0c4 / #108 7659107645 gives conditional concurrence, not final integration approval. Actual ordinary conversation aligns requests to five-second windows; a request just before start aligns into start, and a request end−9999ms may finish exactly at deadline. Ordinary TALK can succeed at or after the deadline. Do not reuse ordinary TALK as appointment completion.

**Implementation:** reused existing review-only `tools/quest_lifecycle_reference.mjs` (previous ea8825cd), adding `reviewAppointmentCompletion` without changing original lifecycle projection. Uses actual conversationWindow and replayM1aConversation for alignment, NPC work refusal and exact occupied interval. Explicit appointment-attend action, world/epoch/actor/instance, acceptance identity and evidence, counterparty/location, start-inclusive request and end-exclusive actual resolution. Successful scoped result produces one candidate resolve fact for existing projection; NPC refusal leaves opportunity accepted, no completion fact. Expiry derives from supplied authoritative fictional tick. No runtime dispatch, new store, reward, scheduler, UI or new quest engine. First review fixture deliberately uses the existing B2 NPC and actual greeting rules; no new canonical event. Runtime must NOT take this helper's parameters directly from a player.

**Executed verification:** exact code/test source b27911dbde969ddf2ee1357a950c53b199b93d28; original projection 11/11 groups (59 assertions), new appointment 3/3 (35 assertions), total 14/14 and 94 calls in one adapted V8 execution. Actual source bodies: calendar 0ff8c58a, conversation 4b149f2e, NPC cognition fa6fbada, fixture 345d499c; adapted ESM, test/assert and fixture reads only. All two changed code/test blobs read back exact (d23118d0, 50b994ea). Saved runner: `node --test tools/check_quest_lifecycle_reference.mjs` NOT RUN in native Node in this cycle. Tests cover last legal aligned request, pre-start, deadline crossing, expiry, wrong action/identity/consent/location/clock, duplicate event rejection, existing projection exact retry, input immutability and NPC work refusal followed by feasible later attempt. Ordinary conversation evidence is not evidence of actual appointment acceptance or persistence.

**Critical remaining issue:** the helper checks consistency with an already admitted schedule, not provenance of every schedule field. The existing generic accept fact binds only complete_by_ms, not starts_ms, NPC or location. A trusted caller could change starts_ms within the permitted bounds without the helper authenticating the original consent. Do not expose this as public admission or activate it until a versioned authoritative acceptance record binds the full immutable schedule (world/epoch/actor/instance/counterparty/location/start/end/consent event). The gateway must construct resolved attempt and actual allocations from one authoritative transaction, not from synthetic facts or the player. Reschedule must be separately versioned and retain previous schedule evidence; no automatic booking. Persist event identities and source revisions, check current prepared action, CAS and historical replay; terminal expiry must be settled on all committed clock intervals. Existing review helper is intentionally not the final contract.

**Self-prompt v7.4:** read #108 and the specific independent review above, preserve existing projection and use the new runner only as a boundary regression. Stop creating more isolated quest helpers. Request scoped review of the immutable schedule consent schema and existing gateway receipt/checkpoint version. After review, connect one explicit appointment offer/consent/attendance/expiry lifecycle through the existing gateway/Clock/NPC/Journal, not ordinary TALK or a second writer. Prove Q01–Q08 in actual Node memory CAS and SQLite before installed app checks. Preserve current release lane, Echo ban and 50 useful executable core requirement. If gate remains pending, select another independently reviewed player-visible requirement rather than repeat boundary tests. Rollback: omit the review-only source/runner additions and this note; no save changes. No new APK or device claims.


## CURRENT — v7.5 schedule consent correction and integration gate (2026-12-12 AST)

Reservation #108 7659237219. Independent review 7659107645 remains conditional; no new final gateway approval observed. Exact previous source c4936c9d. Do not confuse this review with enabled gameplay.

**Reproduced flaw:** existing generic accept event bound deadline only. On the prior actual review helper an earlier substituted start (5s before accepted start), same consent/evidence IDs, valid NPC conversation and unchanged deadline completed rather than refusing. Baseline 14/15 groups, expected exception missing on new counterexample. This is a review-contract flaw, not a demonstrated shipped-game defect.

**Correction:** existing projection accepts a new explicit appointment_accept event with version appointment-review-v1, world/epoch/actor/instance, event/evidence identity, acceptance tick, counterparty, location, start and completion deadline. It reconstructs a frozen schedule from that fact; supplied schedule must match every field. Legacy generic acceptance does not authorize appointment attendance. Distinct appointment_resolve event binds acceptance event, version, NPC/location and request/occupied-start/resolution tick; generic resolve cannot complete the scheduled appointment. Existing generic quest output remains unchanged for generic events. Exact duplicate facts are idempotent; divergence rejected, cancellation retains accepted schedule as history. NPC refusal leaves appointment open. No new helper, store, scheduler, reward, art, age, AI or world writer.

**Evidence:** source/test commit 30e3612a50d24dadaf72638d2a2096cfc4ca315e, code blob d1b94785, test blob 8b0c692c; exact readback. Actual calendar 0ff8c58a, conversation 4b149f2e, cognition fa6fbada and existing synthetic NPC fixture 345d499c, unchanged. Adapted V8 run 16/16 groups, 120 assertion calls (14 prior groups 94, two additional groups 26); prior baseline counterexample tested separately, not a cumulative count. ESM/test/assert/fixture read adapters only. Native command node --test tools/check_quest_lifecycle_reference.mjs NOT RUN here. No live gateway/CAS/SQLite/React/Android or APK acceptance.

**Authority limitation:** versioned facts are still coordinator-admitted review inputs; no cryptographic authentication, actual NPC booking/consent producer, persisted receipt validation, or prepared action admission implemented. A fabricated entire fact stream can still pass a pure projection; the world replay must reconstruct or independently validate every fact from actual committed actions. Projection verifies scope/timing structure, whereas actual conversation alignment and work allocation are verified by the existing attendance helper. Do not let a client construct these facts. Reschedule requires future reviewed explicit version transition; not implemented.

### Exact integration map (reference only; recheck against selected head)

Inspected combined review 4594f6eb2780ff0e7ec2a971edca197c404b7bc1, tools/m1a_demo_gateway.mjs blob 48f63002. This is not the selected APK. Existing auditPlayerReceipt line 135 and ordinary TALK replay line 166; view line 304; stage line 329 and live conversation resolution/occupancy lines 369/371; submit line 416 and single compareAndSwap line 461. These are integration anchors, not permission to edit shared gateway. Existing receipt/controller version and authoritative initial config must be reviewed by affected owners. Designated writer should add versioned prepared appointment offer/accept/attend paths, scoped journal/calendar projection, replay of admitted consent and terminal effects, exact retry and all-interval expiry; preserve existing ordinary TALK, NPC scheduling and memory. Do not introduce a second state store or replace historic validators. Run Q01–Q08 on actual gateway/SQLite and installed app. No independent proof of full feature yet.

**Self-prompt v7.5:** schedule substitution review defect closed on exact review source. Stop repeated work on the same pure projection. Recheck #108, #297, main owner policy and current source. The next appointment step is affected-owner review of the real gateway/receipt/checkpoint integration, not another mock or test-only state model. If review/ownership blocks that, execute another reviewed player-visible domain requirement. Keep text-only, age-free, no runtime AI, ban Echo Census, hold unadmitted abilities for value review, preserve single APK lane and 50 useful executable cores. Audit medical treatment or news only when actual authority/data and available scope permit a real increment; do not add fake health or headlines. Record current evidence, superseded decisions, blockers and rollback in the existing task. Rollback: omit the two review-file corrections and this note; no existing saves affected.
