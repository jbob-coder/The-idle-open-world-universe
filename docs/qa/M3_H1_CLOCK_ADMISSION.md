> **Superseded active binding:** use the peer configuration and runner adopted in [M1_M3_RECOVERY_STATUS_CONVERGENCE.md](M1_M3_RECOVERY_STATUS_CONVERGENCE.md). The original implementation and evidence below remain historical; do not execute its retired runner or migrate review saves implicitly.

# M3 H1 — Clock health admission and recovery

2026-12-10 AST. Reservation 7608223840. Review-only implementation, no production admission. Base 1276cb11489e11167ddc950b1b36d9bc3469f20d; merge latest released M2 technique 5c6696c23c017603bc7010528b6c6a93f0bb23cb, adopt H1 f18b5a29c202e1b52b8ab7fd5326b49f41877ab8. Preserve nine exact M2 and four H1 files and prior inventory/runners; merge inventory own-status hunk into newer controller.

## Decision
Bind explicit two-subject synthetic health policy to existing Clock world, not another engine/writer. Distinct world version m1a-clock-h1-review-v1; absent opt-in, previous version and status remain. Never infer HP for real saves. Copy fixture inputs; verify player/NPC identity; every committed action stages one health interval in existing CAS; deterministic replay from genesis and precommit comparison; own HP only, existing controller field; no health-dependent actions at zero or revival/death assumption. No injury/damage/treatment/combat receipt in this increment; recovery derived from committed world time and shown by own HP, not invented narrative. Fixed eligibility bounded to review fixture, not production policy.

## Evidence
Actual exact H1 stage/calendar plus binding executed via V8 import adapters, 14/14 assertions: two subjects, gain, immutability/replay, stale/foreign/duplicate rejection, zero health gates and source hook checks. First source-anchor attempt failed due indentation and was corrected before execution. Full gateway/native ESM/SQLite/React/Android not run. Runner tools/check_h1_clock_gateway_review.mjs saved, not executed. Run node --test tools/check_h1_health_review.mjs tools/check_h1_clock_gateway_review.mjs and existing M1/M2 combined runners on exact selected source; verify legacy bytes, memory CAS wait/rest/reopen/tamper, then native SQLite/Android. M0 safety gates unchanged.

## Next / self-instruction
Use existing continuity SELF_PROMPT v2.0. Next authored encounter with independently resolved contact and typed scoped own injury/HP receipts, explicit nonlethal alternative, all projection/version dispatch updated. Treatment requires actual inventory. No duplicate H1 oracle or repeated scoped test. Audit only material uncertainty. Production HP/eligibility not approved. Revise with evidence and preserve rationale; normal reviewed revert or leave child unadopted. No combat completion, APK or gameplay acceptance claim.
