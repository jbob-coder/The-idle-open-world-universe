# GS-NARR-001 — Implement the Godseed narrative presentation system

**Status: PARTIAL — catalog/replay core COMPLETE, 2026-12-01.**
**Receiving branch:** `work/godseed-documented-tasks-20261201`, based on phone preview `43ce915eb5db09a2d649c045ae094c1415ff0ec0`. The original documentation-only session has ended; implementation proceeds under the owner's standing authorization.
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

- Status: PARTIAL overall; existing B2 authored catalog/replay core COMPLETE.
- Agent / branch / PR: separate implementation and independent review agents;
  `work/godseed-documented-tasks-20261201`, stacked on phone preview #132.
- Base: `43ce915eb5db09a2d649c045ae094c1415ff0ec0`; implementation is the commit
  containing this record (see branch history).
- Implemented scope: immutable bundled `mobile/narrative_content/b2_novel_v1.mjs`,
  typed eligibility and stable variant IDs; `mobile/b2_novel.mjs` selects from
  receipt version and exposes immutable provenance while preserving its existing
  string API. Tests in `mobile/check_b2_novel.mjs` and `mobile/check_preview_store.mjs`.
  [Compatibility policy](../NARRATIVE_CONTENT_COMPATIBILITY.md) retains historical
  catalog behavior; lockfile and generated-output exclusions support repeatable builds.
- Contract/content versions: permanent `m1a-demo-v1` → `b2-novel-v1` mapping;
  ten variants, unchanged receipt/save/session APIs and SQLite schema versions 1/2.
- Tests: Node v24.22.3, native workflow suite plus phone navigation, gateway and
  narrative-player-flow checks **85/85 passed**. Independent renderer/SQLite run
  **16/16 passed**, including actual normal close/reopen for both database versions.
  **106 legacy outputs** matched both the pre-extraction fingerprint and a separate
  comparison against the baseline renderer. Rendering leaves committed bytes unchanged.
  `npm ci`, Expo dependency compatibility and Android export passed (**635 modules**).
  `git diff --check` passed. One existing Metro noble-hashes subpath warning remains;
  export succeeds with file-based resolution.
- Independent review: `task_triage_review` accepted the design and implementation;
  its nonstring-version coercion finding was fixed and regression-tested. Review
  confirms unchanged text/eligibility, scoped provenance, immutable binding and safe
  unsupported fallback. Final commit acceptance is recorded with the review handoff.
- Device verification: NOT RUN; no Android SDK/device available in this workspace.
  Android JavaScript export is not an APK or device acceptance result.
- Remaining dependencies: authored coverage for home/work/school/purchase/training/
  relationships/dialogue/news/combat requires reviewed active gameplay outcomes.
  Unknown outcomes retain canonical diagnostic-style fallback; production fallback
  and separately committed presentation records/migration remain unfinished.
  Reading-flow changes are reserved separately. This does not complete GS-NARR-001.
- Completion date for catalog/replay core: 2026-12-01.

The existing B2 prototype and its prior test results are baseline evidence, not evidence that GS-NARR-001 is complete. The receiving implementation retains this task record and records only verified completed scope.

### Published integration checkpoint

[PR #202](https://github.com/jbob-coder/The-idle-open-world-universe/pull/202)
contains implementation `96304be7cc017374f2da2e0ecd2ca60fdd661338` and updated
phone-parent merge `b9c5c8f73f8f87fb8de7d6c99a2155c4bea680e9`. Independent
`committed_narrative_review` accepted both exact heads for the bounded scope.
Merged-head native/phone/gateway/controller suite **87/87**, independent
renderer/SQLite/phone subset **34/34**, and Android export **635 modules** passed.

Later-discovered parallel candidates include #137 (`58a4a1b`,
`work/godseed-narr001-versioned-prose`) and `work/godseed-narration-catalog-20261130`
(`845dc01`). Their variant identity conventions differ; the latter also handles
scoped observations. Do not replace that behavior or combine catalogs by an
unreviewed conflict resolution. PR #202 remains a reviewed B2 candidate pending
explicit catalog/API reconciliation with the active integration stack. Preserve
the legacy-output and real SQLite tests when consolidating. No main integration
or complete narrative-system acceptance is claimed.
