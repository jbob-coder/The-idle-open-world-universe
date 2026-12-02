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


## Stationary authored narrative verification — 2026-12-01 (Puerto Rico)

- Status: PARTIAL. Isolated [PR #252](https://github.com/jbob-coder/The-idle-open-world-universe/pull/252) from #247 `8a85d21b35a32fbf9fafa2b255b96cc13e626794`; #108 reservation 7332847636. Test source `e1f4f2490470a2b9b8f5fa6cc90ff52625019368`, `mobile/check_b2_novel.mjs` blob `679ec47668edd88789c6368b694097614b925ab1`. Existing authored renderer and gateway unchanged.
- Golden catalog and replay coverage for basic/controlled practice and minute wait, malformed unsupported effects/observations, real confirmed gateway activity sequence, prospective spacing rejection, staged nonmutation, exact retry and reopening. No invented attribute rewards. 39/39 assertions passed in V8 adapter against read-back blobs. [Native run 46795454586](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/46795454586), pinned exact source, Node v22.23.5: 9/9 tests passed, 0 failures, 0 skipped, including both new groups. No full native suite, Expo bundle, physical A54 or new APK run for this test-only increment.
- Independent 01/04 review remains required. Adopt the test blob and repin in the next compatible native gate after combining receipt fixes #245/#248; the branch-specific verification workflow is not required on the release branch. The 0.2.7 existing build gate (46742663698) separately succeeded; this test increment does not change that APK. Narrative coverage, content-version compatibility for future releases, reviewed story premise and actual new story scenes remain unfinished. No runtime AI or new story canon. Do not mark COMPLETE.
