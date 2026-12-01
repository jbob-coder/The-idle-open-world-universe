# GS-NARR-001 — Implement the Godseed narrative presentation system

**Status: PARTIAL — versioned B2 narrative selection and scoped observation/reply composition implemented in candidate; additional gameplay domains and production replay policy remain open.**
**Current session scope: documentation only. Do not implement this task in the documentation session.**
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

- Status: PARTIAL (2026-11-30).
- Agent / branch / PR: isolated narrative candidate `work/godseed-narration-catalog-20261130`, stacked on #134. GS-STORY-001 reserved by another peer; no tutorial edits.
- Base / implementation commit: `fdb46d828415e95bdc694809b5a651d4e40f4c11` / `911566c1fff9bacdc4928352e1bba0c46f6662c4`.
- Implemented scope and changed files: `mobile/b2_novel.mjs`, `mobile/check_novel_catalog.mjs`. Existing renderer now exposes deterministic catalog version/variant identity and scoped evidence metadata, keeps all supported B2 wait/travel/arrival text unchanged, composes typed observed/reported/unknown text and actual attributed replies without rendering internal source IDs. Missing, malformed, contradictory, or unsupported data retains canonical fallback. No new world actions or authority; no UI or peer branch edits.
- Contract/content versions: existing `m1a-demo-v1` receipt selects `b2-novel-v1`; preserve current variant ordering and existing supported strings. Identity is rederived, not separately persisted. Future catalog versions need explicit immutable mapping and reviewed replay/migration policy. Source labels are not provided by the current fact schema; provenance IDs remain metadata, not prose.
- Tests actually run and results: **7/7 PASS** on exact fetched committed modules with V8 import/assert/filesystem adapter (five new catalog tests + two existing B2 tests, including actual in-memory gateway, movement, wait, arrival and reopen). Precommit 48/48 old-vs-new supported-output comparisons passed over twelve revisions. Initial test-adapter run 6/7 due to absent assert.notEqual, repaired adapter and reran 7/7. Native Node TAP/SQLite/Expo bundle/Android NOT RUN; no paid CI triggered. Source blob `58a7b5c6f927d71be6114bd76bb3585e6d875a8e`, new test blob `ca9d585115a52e65f47f74e12b96e72e029436e3`.
- Independent review: requested 04/01; no approval claimed.
- Device verification: NOT RUN.
- Remaining limitations / follow-up: observation/reply tests are synthetic receipt shapes; actual B2 gateway still emits no such facts or replies. No new interaction, NPC, quest, school, work, combat or other gameplay activated. Existing fallback may retain diagnostic text; a reviewed separate diagnostics surface and complete outcome-specific narration remain open. Revalidate authoritative semantic/causality fixes #129/#127 before activation. Variant metadata not separately persisted; no production save migration. Add new test to designated native workflow after independent review, run native tests, and extend only from committed domain outcomes.
- Completion date: not complete.

**No implementation or new tests are claimed by creating this task.** The existing B2 prototype and its prior test results are baseline evidence, not evidence that GS-NARR-001 is complete.
