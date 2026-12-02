# GS-NARR-001 — Actual mixed narrative receipt integration

Status: PARTIAL — isolated review-only gateway implementation. Not enabled in the APK.

PR [#263](https://github.com/jbob-coder/The-idle-open-world-universe/pull/263), base #260 exact 3f729972e26c5ebc603510f515f97eb28c82ffe5. Tested source 981a5adb66c1632aaaecf1288f425816973fd799. Reservation #108 comment 7346086959.

## Verified implementation

- Gateway admits an already-migrated clock fixture only with explicit narrativeVersionReview=true. The default reader rejects the new envelope; the opt-in reader rejects missing or v1 checkpoints and changing activation revision during that instance. No gateway migration command or UI activation.
- Actual CAS commits v2 receipts prospectively, retains prior v1 receipts, and audits the full mixed history against existing domain causality. The controller validates v2 with the same strict scope, time, choice and revision binding, requires opt-in for framed v2 and rejects v1 after v2. Domain choices and outcome resolution are unchanged.
- Chronicle and practice projection accept both known receipt versions from the validated controller. They do not create new authority. Review-only session uses resolveBoundNarrative; existing mobile entrypoint stays v1.

## Native evidence

[Run 46886367284](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/46886367284), job 143478498250 SUCCESS, Node v22.23.5, 39/39 tests passed, zero failures/skips (7.99 s suite). Five exact edited source/test blobs pinned. Three new groups plus 36 existing groups passed: actual v2 CAS commits after three v1 training receipts, 11 v2 training/wait/movement/observation/social actions against a real v1 twin, equal world and domain receipts except version, unchanged v1 prefix/prose, maintained practice/map/journal, exact retry and reopen; injected failed CAS with real session pending recovery in memory; causal corruption rejection and in-instance boundary protection. Earlier catalog/version and clock-gateway tests remain passing. No native SQLite mixed-format migration, Expo/device or full release suite executed.

## Remaining gates

1. Independent 01/04 current-head review of #255/#260/#263.
2. #256 reproduced split world DB/pending journal race. Resolve exclusive ownership and expected-command journal mutation before any real save transition. The test performs a controlled pure activation plan + memory CAS, with synthetic pending store. It does not establish trusted live migration admission.
3. A coordinated rewrite of the boundary and all affected receipt tags on a fresh reader is not authenticated by these checks. Bind the reviewed boundary and immutable prefix under the common durable migration protocol; do not treat structural/causal checks as authentication.
4. Reconcile #257 reviewed training validator and #251 session changes at exact heads; do not replace peer projection or session work wholesale. Audit other version-sensitive readers. Use a common reviewed envelope transition with age-free migration and progression origin, not multiple incompatible ones.
5. Native SQLite adapters, persistent journal recovery, stale writers, rollback, complete suite, Android bundle and device reading-flow checks before release. No live user saves, main/peer branch changes or new APK in this cycle.
