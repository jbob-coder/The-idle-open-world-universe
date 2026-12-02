# Training receipt validation on the 0.2.7 source

Status: implementation and native verification complete; release integration is
tracked by the associated pull request. No new APK or device acceptance claimed.

## Task and authority

Resolve the unfinished shared stationary-practice receipt integration from
PR #245 (`0e11aba3179b40efae89f8c7054a46562ed78e8f`) without removing the newer
controlled-practice spacing in #247 (`8a85d21b35a32fbf9fafa2b255b96cc13e626794`).
The #108 compatibility review identified the conflicting training and Chronicle
paths. This increment uses the existing programmed practice outcomes and bundled
authored passages; it introduces no action, reward, stat gain or save format.

Latest owner requirements were checked on main and the later owner-decision
branch `docs/mandatory-no-runtime-ai-2026-12-01` at `7d80790`. The natural-Balance
candidate and its birth/age-40 policy are deliberately not adopted: the owner
removed character age tracking. Existing unrelated age dependencies still need
their own reviewed reconciliation; this change does not claim their removal.

## Implemented behavior

The gateway already required `activity_view: null` for stationary training.
Chronicle, daily practice history and narration previously accepted a missing
field or contradictory transit object. Reproduced both defects against the
unchanged #247 readers with actual gateway receipt data.

All three consumers now call the shared `validTrainingReceipt` shape validator.
Both basic and controlled practice require an explicit null activity payload,
their existing duration and completed outcome, and no fabricated effects,
observations or response. Invalid input cannot contribute training evidence or
receive an authored success variant; narration keeps its canonical fallback.

The helper validates shape only. Callers retain scope, calendar, location,
chronology and foundation checks. The gateway is byte-identical to the base.
`controlSpacingRemaining`, `lastControlEnd` and
`activity.control_spacing_remaining_ms` remain intact. Previously valid adjacent
controlled receipts remain readable; prospective admission still requires the
existing 60 fictional seconds. Rendering and reading do not advance time.

## Verification and review

- Branch: `fix/godseed-training-projections-20261202`; base #247 `8a85d21`.
- Changed runtime paths: `tools/b2_training.mjs`, `tools/b2_chronicle.mjs`,
  `tools/b2_practice_history.mjs`, `mobile/b2_novel.mjs`.
- Regressions: `tools/check_b2_practice_history.mjs` covers both rows, null versus
  missing/object/transit payloads across all three readers, and historical
  adjacent controls. `tools/check_b2_mixed_activity_native.mjs` covers actual
  durable and segmented SQLite frames, detached malformed inputs, unchanged
  stored bytes, exact retry, normal close/reopen, early denial, the 59,999/60,000
  millisecond boundary and a valid control after a minute wait. Own status stays
  empty; no stat/reward values are invented.
- Node v24.22.3: focused integration **33/33**; complete #247 native workflow
  inventory (45 test files) **372/372**, no failures/skips/cancellations.
- Independent `task_contract_review` accepted the design and six-file code/test
  diff. Confirmed the gateway and spacing behavior are unchanged, historical
  evidence remains supported, and no age/progression candidate is imported.
- `git diff --check` passed. Build uses the existing verified dependency lock
  SHA-256 `a10043d24d6d643178a123fe834aa1ef5e6ee7c58c23759f4632a238b14332c9`.
  The lock is a local build input, not a changed release dependency policy.
- `npm ci` and `npm run bundle:android` passed; Android export contains **666
  modules**. The existing noble-hashes subpath warning uses Metro's file-based
  fallback. No APK assembly or physical-device test was performed for this patch.

Next: adopt this reviewed integration on a compatible current release source;
retain the separately reserved narrative QA work. General progression, removal
of existing age-dependent systems and production fallback remain separate tasks.
