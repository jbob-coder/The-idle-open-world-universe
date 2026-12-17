# Platform, QA and release

[Home](../GODSEED_BIBLE.md) · [Owner decision register](decisions.md) · [Task record template](record-template.md)

## Rules

Check exact base/head, branch ownership and relevant tests. Keep one designated Android build lane, use free local checks first, preserve existing artifacts and avoid competing builds. Independent affected peer review and real test evidence gate integration. Distinguish source-level, memory-CAS, native SQLite, rendered UI and installed device results. Never mark an unrun test passed.

## Active integration hold — 2026-12-16 AST

Owner approved a hold on gameplay merges to main following the [repository admission audit](records/20261216-integration-admission-audit.md). This includes #329 and #330; isolated authorized development, tests, documentation and reviews continue. A clean merge indicator or passing historical/scoped check is insufficient. Reopen admission only after the integrated candidate adopts current main and the Bible, exact combined-head affected tests and independent review are recorded, main protection and admission checks are actually verified, and coordination records the decision. The [complete PR inventory](records/20261216-integration-admission-inventory.csv) is a snapshot rather than a second master tracker. Keep #108 open. No release or real-save changes authorized.

## Observed state and limits

Candidate package is godseed-native-preview 0.1.0, Expo ~54.0.34, React Native 0.81.5, expo-sqlite ~16.0.10 at the source pin. These are manifest facts, not an installed release version. PR #329 consolidation and #330 V10 review are unmerged. Final 50-core and installed Android acceptance remain open. Read the live coordination and master ledger before dispatching build/test jobs.

## Authority and design sources

- [`docs/PROTOTYPE_PLATFORM.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/PROTOTYPE_PLATFORM.md)
- [`docs/AGENT_COORDINATION.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/AGENT_COORDINATION.md)
- [`docs/qa/GODSEED_FIRST_PLAYABLE_DECISION_REVIEW_20261215.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/qa/GODSEED_FIRST_PLAYABLE_DECISION_REVIEW_20261215.md)
- [`docs/qa/UI09_ISOLATED_SKELETON_ADMISSION.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/qa/UI09_ISOLATED_SKELETON_ADMISSION.md)
- [`docs/qa/PLAYER_FLOW_APK_ACCEPTANCE.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/qa/PLAYER_FLOW_APK_ACCEPTANCE.md)
- [`mobile/README.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/README.md)

## Code and data entry points

- [`package.json`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/package.json)
- [`mobile/build-preview-apk.sh`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/build-preview-apk.sh)
- [`mobile/p02-review-build-contract.json`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/p02-review-build-contract.json)
- [`mobile/skeleton-review-build-contract.json`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/skeleton-review-build-contract.json)
- [`mobile/native_p02_review_app.js`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/native_p02_review_app.js)
- [`mobile/unified_preview_host_candidate.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/unified_preview_host_candidate.mjs)
- [`mobile/clock_feature_review_options.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/clock_feature_review_options.mjs)

These links pin the inspected review source, rather than granting approval to replace or activate it. Read the corresponding actual files at the exact target HEAD before editing.

## Tests to consider

- [`mobile/check_full_app_admission_review.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/check_full_app_admission_review.mjs)
- [`mobile/check_skeleton_feature_review.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/check_skeleton_feature_review.mjs)
- [`mobile/check_clean_install_platform_review.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/check_clean_install_platform_review.mjs)
- [`mobile/check_fresh_platform_orchestration_review.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/check_fresh_platform_orchestration_review.mjs)
- [`tools/check_clock_feature_review_options.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_clock_feature_review_options.mjs)

Inspect the runner and prerequisites first. Use Node for portable suites and native SQLite/device tooling when the scope requires it. These are existing runner references, not new test results.

## Connected areas

- [Character creation and natural attributes](03-character-attributes.md)
- [Superhuman abilities, mastery and progression](05-abilities-progression.md)
- [Narrative, controls and presentation](07-narrative-interface.md)
- [World storage, identity and recovery](08-persistence-recovery.md)

## Acceptance focus

Exact SHA + command + tool/runtime + result. Test the actual candidate, not a historical branch. APK identity, checksum, offline/no AI, real install and device play/reopen acceptance. Keep full release criteria and unsupported areas explicit.

Record the task under [records](records/README.md). Link affected cards, exact sources, changed paths and executed evidence.
