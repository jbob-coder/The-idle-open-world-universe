# GODSEED — Repository admission audit, 2026-12-16 AST

- Status: OPEN
- Agent: repository admission audit
- Opening phrase: GODSEED. Leer, ejecutar, verificar y documentar. / GODSEED. Leer, ejecutar, verificar y documentar. / GODSEED. Leer, ejecutar, verificar y documentar.
- Repository: jbob-coder/The-idle-open-world-universe; main at 13092349412e77a65d2f4f007b916a8aa296841a; audit branch: docs/godseed-admission-audit-20261216.
- Objective: inventory every open pull request and determine admission readiness without modifying existing gameplay branches or accepting stale test evidence.
- Affected cards: [platform and release](../09-delivery-qa.md), [persistence](../08-persistence-recovery.md), [attributes](../03-character-attributes.md), [progression](../05-abilities-progression.md).
- Authority: [Bible](../../GODSEED_BIBLE.md), [owner decisions](../../OWNER_DECISIONS.md), [coordination](../../AGENT_COORDINATION.md), [PR #108](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108).
- Scope: read live metadata, inspect direct-to-main candidates, compare lineage and current-SHA check evidence, record limitations and next action. No gameplay edit, PR closure, merge, rebuild or paid workflow dispatch.
- Checkpoint: enumerated 290 unique open PRs (43 target main, 247 target other branches, 249 drafts). Inventory will pin the observed head/base SHAs.

## Checkpoint and owner decision — 2026-12-16 AST

**INTEGRATION HOLD: ACTIVE.** Owner explicitly instructed "Haz eso" after the stale candidate references and absent observed main protection were explained. Continue isolated development, QA, documentation and reviews; do not integrate gameplay into main, close historic candidates or touch real saves while this hold is open.

### Complete open-PR snapshot
- [Open PRs](https://github.com/jbob-coder/The-idle-open-world-universe/pulls): 290 distinct PRs, 43 direct to main, 247 targeting other branches; 249 drafts, 41 non-drafts (7 direct non-drafts). All heads originate in the same repository.
- [PR inventory](20261216-integration-admission-inventory.csv): all 290 exact head/base SHAs, changed-path scope, history and file equivalence, check/review results and disposition. All 290 paginated file lists completed (13,856 path entries, including repeated paths). Not a semantic review of every patch.
- Full ancestry enumerated for main 13092349412e77a65d2f4f007b916a8aa296841a (237 commits), [#329](https://github.com/jbob-coder/The-idle-open-world-universe/pull/329) 1a3dd44681067cce8b57d366586373cd61655b0b (1,035 commits), [#330](https://github.com/jbob-coder/The-idle-open-world-universe/pull/330) 6d436be68865b022c0de3c256e262711e76afb4f (1,141 commits). 63 open heads are ancestors of #329, 64 of #330, including each candidate itself; none are ancestors of main. Six entire PR file-delta sets match the #330 tree (#330, #280, #256, #253, #179, #178); #280 and #179 are not ancestral. Ancestry/file equality is not proof that every behavior is preserved. Verify rather than duplicate integration.
- All 290 exact heads: 48 successful check runs, 238 none, 2 cancelled (#228, #310), 1 skipped (#298), 1 failed (#226). No formal current-head APPROVED GitHub review returned. All 7 non-draft direct PRs lack exact-head success. Comment reviews and historical results do not grant admission; off-platform review not excluded. No new gameplay suites run.
- Final read-only recheck: same 290 PRs, base/head SHAs, draft states and main SHA. Snapshot only.
- #329: draft; 600 changed paths; 802 ahead and 4 behind main; no current-head check run/approval. 659 files in complete tree. Prior V9/28-stat evidence is not current combined natural-15 verification.
- #330: draft; 106 commits ahead of #329; 680 files. [Exact-head native job](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/49714752106/job/153143635785) successful including domain/regression and disposable native SQLite steps. Raw job-log connector rejected invocation; no exact new test count inferred. Older detailed evidence at d28f98314cccdb52bc4f4170c2bcf8141ae7ebf1 documented 11/15 scoped effects. No claim of final 15, completeGenesis, 50 executable cores, all-device acceptance or progression. Owner requires all 15 before progression proposal review.
- Both candidates lack all 16 Bible paths added on main, and have a different AGENTS.md. Complete trees: main 86 files, 58 identical main paths and 12 modified existing paths in each candidate. A normal merge may preserve main-only files; current candidate checkouts still lack approved Bible. Adoption must be verified at actual combined head.
- Docs candidates #328, #327, #326, #316, #312, #287, #262, #249, #114, #81 need selective concordance, not blanket merge. Inspected #328 mechanics-first/optional income/fixed travel, #327 owner decisions/editorial and #312 GAS-01. Preserve latest owner decisions/Bible; #108 is a standing communication PR, never merge or close. #1 historic.
- [Workflow inventory](20261216-integration-admission-workflows.csv): #330 tree contains 52 workflow files, 38 push and 14 PR, each branch-specific, none targeting main directly; 42 contents: read, 10 contents: read and actions: read. Main contains no workflow files. Trigger/permission inspection, not full dependency/action security audit. No jobs dispatched.
- GitHub API: main protected=false, visible repository rulesets empty, detailed protection endpoint 403 (app administration access denied). No protection-write capability exposed by current connector. No claim of configured protection or verified organization-level settings.

### Mandatory conditions for reopening admission
1. Assigned integrators keep #329/#330 draft; incorporate current main and approved Bible into isolated candidate, preserve peers' changes and current AGENTS/owner decisions and record exact integrated head. No force-push to other owners' branches.
2. Classify each open proposal against current candidate, prove retained behavior for ancestors/equivalent files, identify missing necessary changes and dependencies. 226 heads outside #330 history are unresolved by ancestry, not all necessarily missing features.
3. Actual combined-head affected tests: clock/travel and interruption accounting, player/NPC attributes, persistence/journal replay/rollback/reopen, authored narrative/no runtime AI and native SQLite as applicable. Installed A54, 50 executable cores, completeGenesis and full release acceptance are separate outstanding gates. No progression before required 15-attribute closure and owner review.
4. Independent affected-peer review of exact combined head, explicit acceptance, no unresolved defects or stale approval, no self-approval. Formal PR status alone is insufficient.
5. Administrator configure and read back main protection: require PR, at least one authorized independent reviewer, dismiss/renew stale approval after updates, block ordinary bypass, force-push and deletion; verify reviewer availability and recovery. Establish a small deterministic main-targeted admission check; require its exact context only after it exists. Do not require nonexistent checks or run a full APK build per commit. No administrator settings modified in this cycle.
6. Recheck exact head/base, approvals, checks and actual protection before admission; remove hold only through recorded owner/authorized coordination decision after conditions met. Review/merge this documentation separately from gameplay.

### Result and verification
- Disposition counts: HOLD_V10_SCOPED_SUCCESS=1; HOLD_CONSOLIDATION=1; HOLD_DIRECT_DRAFT=34; HOLD_DEPENDENT_BRANCH=183; HOLD_CANDIDATE_ANCESTOR_NO_DUPLICATE_MERGE=62; HOLD_DIRECT_NO_APPROVAL=6; HOLD_FILE_EQUIVALENCE_VERIFY_HISTORY=2; KEEP_OPEN_COORDINATION_ONLY=1.
- Validated: 290 unique rows, consistent columns, full 40-character SHA pins, 290 complete file-list inventories, 52 workflow records. No new runtime tests. Existing metadata checks not newly run.
- Changed paths: this record, two CSV evidence tables, delivery-QA card. No application code, game data, storage, Android builds or actual saves changed.
- Status: BLOCKED for gameplay admission; audit snapshot complete. Next: independent documentation review, #108/candidate-owner handoff, administrative protection, exact combined-head test and independent review.
