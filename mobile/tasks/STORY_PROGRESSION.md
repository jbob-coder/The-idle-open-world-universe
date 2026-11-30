# GS-STORY-001 — Opening, tutorial and independent story progression

**Status: PENDING.** Owner discussion 2026-11-30. Separate implementation session only. Suggested lead: narrative/player experience, with world and NPC peers. Reference 472ace9f336f1611352a63fb067cdcca123aec00, PR #131. Read ../../docs/OWNER_DECISIONS.md, ../../docs/GAMEPLAY.md, ../../docs/AGENT_COORDINATION.md and ../NARRATION_HANDOFF.md.

## Confirmed direction
- Opening introduces the game through a coherent story, with an initial objective and understandable instructions for actions, windows, movement and interactions. Gradually reveal the starting surroundings, buildings and area. Tutorial is skippable; do not remove story or necessary world facts when skipping.
- Main story has stages/chapters and objectives. Player chooses pace and whether to pursue them. Ordinary life, property, business, character development and other feasible mechanics must not require arbitrary chapter completion. Actual age, funds, access, capabilities and local circumstances still apply. Distinguish authentic story-dependent opportunities from arbitrary locks.
- If mechanics progress substantially ahead of story, give a clear, nonpunitive reminder of the difference and available story objective. No artificial penalty or forced progression. Exact reminder frequency/threshold remains delegated.
- Adapt selected scenes and NPC responses to real character development; preserve coherent major events where appropriate. Reward early training, not automatic enemy scaling. NPCs recognize strength through observed or learned facts, not hidden player statistics.
- Exceptional development may enable noncombat resolutions (intimidation, negotiation, reputation, relationships); NPCs retain independent agency and may refuse.
- No single morally correct ending. Completing a storyline does not end the player's life or the open RPG loop. Hero, Villain and Undefined are not guaranteed measures of actual conduct. Coordinate GS-ALIGN-001.
- Preserve a single persistent world and authoritative clock, paused reading, staged Continue, knowledge boundaries, no runtime AI.

## Implementation and tests
Use existing typed action/receipt contracts and bundled authored prose. Start with a small reviewed opening slice around B2; do not activate unresolved locations/NPCs. Adapt age/background and chronology without resetting the cosmic event. Provide skippable guidance separate from committed world effects. Suggested contextual help and settings toggle are proposals, not additional owner approvals. Track objectives independently of attributes/economy; persist and restore progress. Avoid repeated tutorial prompts and reminders. Do not invent chapter names, mandatory event sequences or balance thresholds as owner decisions.

Acceptance: skip versus follow tutorial preserves world state; initial objective available; selection/status/help does not advance time; actual actions commit once; ordinary eligible activity works without chapter advancement; divergence reminder does not block actions; training ahead of encounter provides real advantage; NPC recognition is evidence-scoped; eligible noncombat path works and refusal remains possible; story completion preserves open play; save/reopen preserves objectives and actual outcomes. Add real gateway regressions, run affected native/core suites, record results and independent review.

## Completion record
Status: PENDING. Documentation only in this session. Receiving agent claims on its own branch, verifies current HEAD and coordinates with affected peers. Mark IN PROGRESS, BLOCKED/PARTIAL or COMPLETE based on actual evidence. Retain this record, including agent, branch, PR, exact commits, changed files, contract versions, tests and results, independent review, limitations and next task. Do not self-approve or claim implementation from this document.
