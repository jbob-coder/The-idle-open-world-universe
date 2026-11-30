# GS-PHONE-001 — In-game smartphone and autonomous communication

**Status: PENDING IMPLEMENTATION.** Owner discussion 2026-11-30. Suggested leads: narrative/UI and NPC life/society, with world/transport peer review. No code in this documentation session.

## Confirmed owner requirements
- A small phone icon opens a dedicated in-game interface. Include text messages, ride requests, schedules (work and other commitments), news, and story/quest journal. Keep the existing novel gameplay screen available on return.
- NPCs can independently initiate contact only after the player has interacted sufficiently and formed a link with that NPC. They can ignore messages, decline invitations, respond later or block contact. Respect their actual personality, relationship, schedule and circumstances.
- Texting is the supported way to initiate remote conversations and plan meetings in the quest flow. The owner specifically corrected calling to texting. Do not assume voice calls are approved.
- Quest guidance can offer texting, arranging a meeting or visiting an NPC in person as appropriate. Coordinate [GS-QUEST-001](CHAPTERS_AND_QUEST_JOURNAL.md).
- News provides brief descriptions of actual world events, including relevant Heroes/Villains. Preserve source attribution, rumor uncertainty and knowledge limits.

## Proposed implementation boundaries (not additional owner decisions)
- Phone apps: Messages/Contacts, Transportation, Calendar, News, Story & Quests. Exact icon, navigation and layout remain open. Keep accessible labels, compact text and return-to-story behavior. No invented contact list, schedules, messages or destinations. Only approved locally bundled authored text and typed substitutions, no runtime AI.
- Treat contact exchange and mutual permissions as explicit possible interaction outcomes, not automatic unlocking on first encounter. Define the link eligibility rule and reciprocity through reviewed NPC relationship contracts. Do not equate relationship strength with consent. Use actual contact channels; no unsolicited personal messages from strangers under this rule. Define separately any public/service/emergency messaging exceptions before enabling them.
- NPC outreach follows the shared fictional clock and independent intent scheduler; browsing or reading never advances time. Messages, transport requests, appointments and related state changes use typed authoritative actions with appropriate fictional duration; define and review exact submission UX and timing rather than creating a second clock or bypassing Continue. Delivery and response are separate events; do not guarantee immediate replies or meetings.
- Rides depend on actual services, origin/destination access, availability, fare and travel duration. No teleporting, phantom payment or fabricated availability. Calendar uses actual accepted commitments and their time windows; handle cancellation, conflict and rescheduling. News draws from prepared, eligible, scoped event records rather than fabricating events.
- Preserve message history, delivery states, contact permission/blocking, schedules and commitments across save/reopen/approved rewind. No hidden NPC motives, private calendar entries, or inaccessible investigation facts displayed.
- Character artwork was raised as a possibility, not approved. [GS-UI-002](UI_IMAGE_ASSETS_PROPOSAL.md) remains PENDING DESIGN DECISION. Do not generate or add portraits, or change text-only gameplay rules in this task.

## Suggested interface flow (text-only)
```mermaid
flowchart TD
 A[Novel screen] --> B[Phone icon]
 B --> C[Messages and contacts]
 B --> D[Transportation]
 B --> E[Calendar]
 B --> F[News]
 B --> G[Story and quests]
 C --> H[Prepare eligible action]
 D --> H
 E --> H
 G --> H
 H --> I[Authoritative action resolution]
 I --> J[Committed outcome and updated views]
 C --> K[Return to story]
 D --> K
 E --> K
 F --> K
 G --> K
 J --> K
```

## Acceptance and implementation sequence
1. Read actual phone-related domain contracts and reserve affected interfaces. Build read-only scoped projections before enabling real actions. No mock data as playable facts.
2. Verify opening/closing/browsing preserves clock, story, scroll and staged choices. Phone cannot bypass current access or age requirements.
3. Verify unlinked NPC cannot initiate personal outreach; eligible linked NPC can do so based on its own intent; delay, refusal, ignore and blocking have distinct real effects. Player cannot force a response. Repeated requests do not duplicate messages or appointments.
4. Verify accepted appointment appears in calendar; canceled/conflicting/rescheduled events reflect real changes. Ride request succeeds or fails according to actual service; successful ride changes location/time/cost exactly once. Do not activate unreviewed services.
5. Verify news references actual permitted facts and labels uncertain reports; no omniscient disclosure. Reopen preserves messages and commitments; replay/rewind obeys shared world rules.
6. Run affected core/native tests, real gateway regressions, Android bundle and device flow checks where available; record evidence and independent review. Implement in bounded slices, mark missing dependencies BLOCKED rather than fabricating features.

Open details: precise phone placement and app visual hierarchy; link/contact consent thresholds; notification controls; device ownership/age/access rules; transport service/fare contracts; service messaging exceptions; exact action duration and submission behavior. Portrait decision remains separate.

## Handoff and completion record
Status: PENDING IMPLEMENTATION. Documentation session only; no gameplay work authorized in this session. Receiving agent verifies HEAD, claims a scoped branch/task, coordinates with affected domain peers, and updates this record to IN PROGRESS, BLOCKED/PARTIAL or COMPLETE only with evidence. Record agent, base/implementation commits, PR, changed paths, contract versions, actual tests and results, independent review, device checks, limitations and next task. Retain the record. No self-approval. No runtime AI, no invented implementation/test results. Reference e5afb89eabec80b6b479aec12b194b96b23bf75d, PR #131. Read ../../docs/OWNER_DECISIONS.md, ../../docs/AGENT_COORDINATION.md, ../../docs/GAMEPLAY.md and ../NARRATION_HANDOFF.md.
