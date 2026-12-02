# GS-NARR-001 — Implement the Godseed narrative presentation system

**Status: PARTIAL — versioned B2 authored catalog and replay evidence.**
**Original documentation session ended; receiving implementation increment recorded below.**
**Suggested owner:** Agent 04 (narrative/player experience), with Agent 01 and affected domain peers reviewing shared contracts.
**Reference branch:** integration/godseed-native-preview-20261130 / PR #131.
**Reference source:** 9792faa88ce67decdb01a1d56566be98bd316b20. Verify current HEAD and outstanding coordination reservations before starting; do not reset or overwrite peer work.

## Objective

Turn actual game events into a coherent second-person, present-tense novel. The player sees the story, observable consequences and feasible decisions, not the internal simulation log. Preserve the existing engine as the sole authority. Read [implementation standard](../NARRATION_HANDOFF.md), [gameplay](../../docs/GAMEPLAY.md), [narrative variation](../../docs/NARRATIVE_VARIATION.md), [owner decisions](../../docs/OWNER_DECISIONS.md) and [agent coordination](../../docs/AGENT_COORDINATION.md).

## Work to perform in a separate session

- Inspect the current B2 renderer, scoped receipt validation, authored content and player UI. Retain working travel, wait and arrival narration. Do not reimplement completed work.
- Implement reusable, versioned, locally bundled narrative content with typed eligibility and deterministic selection. Separate narrative composition from event resolution. Use only committed actor-visible facts and established perceptible location details.
- Extend narrative coverage as reviewed gameplay contracts become available: ordinary home activities, exploration, work, school, shopping, training, relationships, dialogue, news and combat. Treat unavailable systems as blocked dependencies, not as authorization to fabricate outcomes or activate drafts.
- Remove diagnostic text from normal gameplay for newly supported outcomes. Cover partial progress, interruption, refusal, failure and success; preserve material consequences. Define a safe reviewed fallback for unknown outcomes, with diagnostics outside the story.
- Preserve the continuous reading history, contextual choices, single Continue commit, paused reading clock and existing status interface. Pin content versions and variant identity for durable replay; establish a reviewed compatibility policy for old saves. No runtime AI or network dependency.

## Required verification

- [ ] Prose is natural second-person narration, proportional to the actual activity; no unchosen actions or thoughts, invented events, hidden NPC information or engineering units in ordinary narration.
- [ ] Actual world state and committed receipts remain the sole authority; selection and reading are nonmutating, Continue commits once.
- [ ] Relevant actual outcomes appear, including interruption and refusal. No fabricated rewards, arrival, dialogue or knowledge.
- [ ] Reopen/replay preserves committed story and does not duplicate actions or change saved history unexpectedly.
- [ ] Existing tests pass; new real gateway regressions cover each supported outcome and privacy boundary. Run the native workflow's full suite and Android bundle; record actual results.
- [ ] Independent domain/UI review is recorded. Device reading-flow checks are separately recorded when available. Do not claim full device or production acceptance from automated tests alone.

## Task lifecycle

The documentation author must stop after saving and verifying this task record. Do not claim implementation or completion in the documentation session.

The receiving agent should change status to IN PROGRESS when claiming this task, identify its branch and exact base, and coordinate with affected peers. If a required dependency is missing, record BLOCKED (or PARTIAL) with the precise dependency, completed work and next step. Continue independent work where permitted.

After implementation and verification, change status to COMPLETE only for the scope actually satisfied. Fill the completion record below. Prefer marking COMPLETE and retaining this record for audit rather than deleting it. If the owner later wants completed task files removed, preserve the completion evidence and permanent narrative standard first; follow repository coordination and deletion rules. Do not remove the permanent narration guide.

## Completion record — receiving agent only

- Status: PARTIAL
- Agent / branch / PR:
- Base / implementation commit:
- Implemented scope and changed files:
- Contract/content versions:
- Tests actually run and results:
- Independent review:
- Device verification:
- Remaining limitations / follow-up:
- Completion date:

**No implementation or new tests are claimed by creating this task.** The existing B2 prototype and its prior test results are baseline evidence, not evidence that GS-NARR-001 is complete.

## Versioned B2 prose increment — 2026-11-30 (Puerto Rico)

- Branch `work/godseed-narr001-versioned-prose`, base #135 `7231a41d70571da8676841f67c8bd23785ed897f`; #108 reservation 7297357741. Modified existing renderer rather than create another narrative engine. Existing v1 text and ordering preserved; immutable version-to-catalog mapping and stable variant identities for wait, partial travel and arrival. Existing consumer still receives the same string. Unknown schema/evidence/effects retain canonical fallback with no claimed catalog identity.
- Executed source modules and fixtures in V8 with import/test adapter: 5/5 tests, including both direct and wait-interleaved real B2 routes to lobby, replay, no private NPC details and stable identities. Additional 135 old/new v1 text comparisons matched. Native Node, Expo bundle, SQLite and A54 NOT RUN in this increment. Independent 04/01 review pending.
- Content binding derives from the committed receipt's existing version; no new save schema or independently persisted metadata. Future catalog version changes require reviewed receipt-version binding and durable compatibility policy. No new active dialogue/refusal/work/school/shop/quest effects, because actual player-side authority has not exposed them. Existing unsupported diagnostic fallback still needs reviewed coverage; do not suppress material consequences. Next: connect reviewed typed player outcomes and catalog coverage; then quest lifecycle. No runtime AI.


## Contextual choice invalidation — 2026-12-01 (Puerto Rico)

Status: PARTIAL; isolated candidate `work/godseed-context-choice-rejection`, base #247 exact runtime `6352e695e1f383e0f2354065db6d49ae15af8558`, reservation #108 comment 7332865704. Latest owner requirements in PR #249, NARRATIVE_VARIATION.md: choices are authored and condition-selected, stable while reading, revalidated at Continue, and invalidation explained rather than silently substituted.

- Real session defect: rejected Continue refreshed without an explanation; an explicitly invalid selection retained the previously staged action, permitting unintended confirmation. Fix `d76e76e10a1e24e509a39d68e793b530f18bfa55` clears an invalid narrative selection and explains rejection after safe refresh. Existing send/move behavior, authority, choice labels, simulation time and save schema unchanged.
- Focused executable V8 adapter against actual controller/session sources (isolated injected gateway and stubbed unrelated projections): baseline 4/8 assertions, candidate 8/8. Two new native real B2 gateway regressions in tools/check_m1a_player_session.mjs at `e756a0fe6faedaaea718680ab0fd5e0a5e66ba98`: invalid selection does not submit; stale Continue after another actual commit preserves only committed history, refreshes choices, explains invalidation and accepts a newly staged action. Native Node/SQLite/Android tests NOT RUN here (repository clone DNS unavailable); regression source requires next compatible CI. No new APK or live combat/injury system. No runtime AI.
- Next: independent 01/04 review; adopt in next compatible build with actual native regressions. Combat spatial/health/injury activation remains separate, subject to reviewed authority and data. Do not mark GS-NARR-001 complete.
