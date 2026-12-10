# P02 — current execution entry point (v3.1, 2026-12-10)

This is a navigation and execution pointer, not an approval record. Read it before the historical [README](README.md). Refresh current PR metadata and reservations; this snapshot is not live. Preserve owner rules and peer ownership.

## Current decision
- Candidate [#319](https://github.com/jbob-coder/The-idle-open-world-universe/pull/319) draft/unmerged head abf19ed97a4a256719d44c40fc6f2984f958b619; P02 base 32602196508dd91b6866609ca6476770d1f01ba7. Existing editor owns runtime adoption.
- Safety blocker: retained raw settings handle bypasses later authority loss. Prior two-method facade is insufficient because actual full-app gate calls close() twice. Prefer guarded read/write/close or separately reviewed equivalent lifecycle. Keep raw bootstrap private, preserve transaction and close-failure behavior. Do not remove acceptance assertions to make a patch pass. Denied closure leaves unresolved resource ownership; do not claim leak-free shutdown.
- Presentation issue UI-PREF-01: stage initial preference/guide reads before publishing defaults-related state, or report partial fallback accurately. Minor, not an independent architecture gate.
- Environment: laptop historically verified online; approved workspace remains unavailable in latest actual diagnostic. Private QA workflow now pins abf19ed9 (previous stale-pin observation superseded), but latest change-triggered run skipped; no tests. Process-terminating watchdogs remain in reviewed workflow. No redundant dispatch, arbitrary volume, additional permanent clone or real-save changes. Existing private QA owner handles recovery; use approved alternate test lane if available. Keep private evidence in private bridge.
- M0 status: open; no Android compilation, native registration or actual gameplay acceptance for this revision. Respect [master ledger #297](https://github.com/jbob-coder/The-idle-open-world-universe/issues/297) and earlier gates.

## Evidence navigation
| Question | Source / result |
| --- | --- |
| What is the current review? | [#319](https://github.com/jbob-coder/The-idle-open-world-universe/pull/319), [coordination #108](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108) |
| Native root/child lifetime? | [IndependentReview.kt](IndependentReview.kt), README 11/11 JVM, peer 30/30 |
| Actual caller wiring? | [independent-caller-handoff](independent-caller-handoff-20261210.md), 10/10 injected |
| Actual retained settings database mutation? | [check_settings_authority_sqlite.mjs](check_settings_authority_sqlite.mjs), actual disposable Node SQLite 4/10→10/10 |
| Closure contract? | [check_settings_lifecycle.mjs](check_settings_lifecycle.mjs), peer 8/12→6/12→12/12 injected; [check_settings_facade_contract.mjs](check_settings_facade_contract.mjs), independent 8/14→10/14→14/14 injected with actual validators |
| UI fallback? | [check_settings_ui_publication.mjs](check_settings_ui_publication.mjs), peer 7/8→8/8 injected |
| All rationale and prior decisions? | [README.md](README.md), append-only chronological detail |

## Exit sequence (not run)
1. Existing #319 editor reviews/adopts or counters the retained-handle and closure correction. Include relevant UI fallback and diagnostic capture if appropriate. Pin one exact integrated candidate.
2. Verify workspace/runner/source identity; use existing approved tools/clone or alternate lane. Remove prohibited forced-termination wrappers before laptop execution, coordinate one build and avoid duplicate jobs.
3. Run actual full app-admission/entrypoint/SQLite suites against corrected source, including normal close, cold reopen, invalid preference, loss and failed close. Retain logs, command, SHA and exit status.
4. Verify native Android module registration, actual Gradle assembly, APK identity/digest and isolated installed menu, fresh creation, gameplay commit, settings persistence, normal close/reopen. Preserve diagnostic first/final observations, offline requirement and private boundaries.
5. Close only gates demonstrated by evidence. Then progress M1 gameplay under #297.

## Self-prompt
Read CURRENT.md first; then current main AGENTS/owner decisions, #108 reservations, #297, and exact candidate. Verify any stale status. Before reserving, check recent peer work to avoid duplicate tests. If peers concurrently address the same defect, compare evidence and consolidate rather than creating another production patch. Audit each real consumer of a changed API; normal closure and cold restart are required. Reuse valid tests; only add evidence that changes an engineering decision or acceptance result. Prioritize actual adoption and installed application rather than endless mock checks. Prefer one candidate and one native gate. Preserve branch ownership, one host, transaction integrity, no runtime AI, and no forced termination. Write evidence in this folder; refresh this short pointer after a material change, preserve the README history and immutable links. Supersede earlier rationale when evidence contradicts it; never count documentation as gameplay progress.

## This cycle's distinct evidence
Fixture commit 465ab5913815399b5e5f955f840cbfe4a0995489, blob d8642a02d7d8889e25d03abbcdb4a9ddc8fe0d1f. Executed run(sources) in V8 against seven fetched exact candidate source bodies (actual app/bootstrap/preferences and contract references; injected native, SQLite and importer). Raw 8/14, previous read/write-only 10/14, guarded read/write/close 14/14. Full-app test file explicitly requires close; actual validators reject invalid preferences before SQL. The guarded variant also blocks retained close/read/write before injected database touch and propagates close failure into blocked state. The actual Android UI uses read/write only; no demonstrated installed exploit. Baseline close after loss can invalidate later stale-handle assertions; aggregate counts characterize this fixture, not independent defect totals. Node CLI wrapper and real SQLite with new close guard NOT RUN. Parallel peer independently found the same close incompatibility; retain both fixtures as corroboration, stop duplicating this area. No production edits, no CI or laptop dispatch, no gameplay credit.
