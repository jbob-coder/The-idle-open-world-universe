# GS-NARR-001 — Shared stationary receipt validation with mixed narrative versions

Status: implementation candidate, independent review pending.

PR [#269](https://github.com/jbob-coder/The-idle-open-world-universe/pull/269), base #263 `15c851f52243706da57523f1f622939ada48c2c0`. Reviewed training source #257 `346d65d352962af8213cd70092b294b5907be7c6`. Exact native test source `92df91cbfaa17b7d1a6e636914a37ac24887bd3a`.

## Defect and correction

Cross-stack review #108 comment 7348356855 identified that mixed-version Chronicle and practice readers accepted contradictory stationary activity payloads. Adopt the independently accepted shared validTrainingReceipt validator, v1 renderer and two regression files from #257 unchanged. Preserve #263 explicit v1/v2 allowlist in the two strict projection readers; otherwise use the exact #257 reader source. This retains historical controlled practice, prospective spacing, duration and effect restrictions and valid published prose. No reward or natural Balance activation.

New regression exercises real mixed receipt history (three v1 foundation receipts followed by v2 basic and controlled practice) and checks all three consumers reject contradictory or malformed activity for both training rows, retain valid evidence and reject unknown versions. Invalid shape throws at the bound renderer; structurally valid but contradictory activity retains canonical fallback without a catalog identity. The gateway/controller remain the authority, not the projections.

## Verification

Native run [46962735398](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/46962735398), job 143755032451. Final result recorded after retrieving actual logs. Pinned seven exact changed blobs, no dependency install or APK.

## Remaining release dependencies

- Independent 01/03/04 review on the combined source; do not self-approve.
- #264 and legacy recovery admission work remain reserved by another agent. Native mixed-format SQLite persistence and safe migration are not implemented by this increment.
- Reconcile #251, #267 and applicable reviewed changes before shared APK gate. Preserve no-age and no-runtime-AI owner rules.
- No live user save modifications, main/peer branch changes, build or new APK in this increment.
