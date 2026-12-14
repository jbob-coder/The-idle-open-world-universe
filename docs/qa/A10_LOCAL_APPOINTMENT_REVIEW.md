# A05/A10 — Optional local appointment review (2026-12-13 AST)

Reservation #108 comment 7687089297. Base dca959d72694198fda4e95350e088da0a45f691c; tested executable 552ba3eed46a836d21258342d7da4c9ce7892252. Scope review-only, no runtime admission.

## Why
Owner decisions 2026-11-29 require free ordinary activities between authored events, possible earlier meetings, and actual NPC availability rather than forced appointment success. Current master ledger #297 P06/P09 and 2026-12-13 RPG-first direction still apply. The existing quest_lifecycle_reference.mjs already handles accepted/expired/completed states and causal evidence. Reuse it rather than introducing another quest or time engine. The previous A05 branch-choice candidate offers multiple public destinations but does not authorize any new route. A meeting in the recreation area is a review scenario for useful exploration, not a canonical NPC, event or travel grant. The D02 review separately discusses hazard interventions; no overlapping implementation.

## Implemented
An optional invitation can be accepted or cancelled. An accepted appointment allows early attempts only at the meeting location, or attendance after the scheduled start. Both require the trusted coordinator to stage actual NPC resolution and supply evidence; no private schedule exposed in choices, no guaranteed meeting or reservation. Refusal/absence consumes the proposed action interval but keeps the appointment available until deadline. Success closes it through existing quest lifecycle; missed deadline expires by committed fictional time without invented receipt. Choice binds world, epoch, actor, instance, revision, location, time and end; stale/foreign choices and reused quest evidence denied. No reward, second clock, save writer, new resource, automatic time advance or employment prerequisite. The host must deduplicate all attempts including refused attempts that do not create quest facts. The adapter is not a substitute for the host's receipt/authority validation or causal replay.

## Exact verification
Final executable 552ba3eed46a836d21258342d7da4c9ce7892252; fetched eight exact blobs:
- local_route_design.mjs 714194b72e0156e99510f2722ce0d8805f01737c
- local_travel_interval.mjs d48ecfd60fa6c7b1daeb7a73bfbaa0a67b6ed30d
- public_route_choice_review.mjs 107a966428efc4c678fabe9df8fa6a21e7c53eee
- world_calendar.mjs 0ff8c58a413f2d6dd99de7b41a3efc9fd960e826
- quest_lifecycle_reference.mjs ea8825cd9108805682389546f9ef6b1986c354e5
- local_appointment_review.mjs bed579b2cc21ea6c353cda1ccf1ea8438be78a8c
- check_local_appointment_review.mjs 7965d973baca6f76594beb1d8df503f3cbf06c10
- local_route_design.json 1213d7db3dbbbfef43ed3ed77cc376dcbd0b7e83

Adapted V8 actual module bodies, import/export/fs/assert only: 14/14 groups, 86 assertion calls, zero failures. Synthetic invitation at 1s; accept to 6s, actual route selection and interval reducer travel 160m at 1m/s to 166s; early refusal to 171s; supplied later fictional time 300s (not a tested intervening gameplay action); scheduled meeting to 305s, completed once, serialized quest facts reproduce completion. Separate early successful resolution, unavailable scheduled meeting, cancellation, exclusive deadline, wrong location/transit, stale and foreign scope, invalid NPC evidence, duplicate receipt and max revision tests. NPC availability/consent callback is synthetic; not a test of actual autonomous NPC planning. Native runner prepared: node tools/check_local_appointment_review.mjs. Direct git ls-remote failed DNS exit128; local Node v22.16.0 exists but repo source unavailable directly. No native Node, real CAS, SQLite, React Native or Android execution in this cycle. No new canonical times, balance or NPC.

## Integration and next action
Do not create another scheduler or parallel world. Existing integration owner must first admit a public route, a real or explicitly review-authorized NPC with co-location and actual schedule, and a canonical or review-authorized invitation. Stage the invitation and each attempt as versioned Clock choices/receipts; verify NPC consent and occupancy in same transaction, include evidence of actual result and deduplicate attempts via existing CAS/journal. Reuse historical quest projection, separate intent/result and preserve actor privacy. UI must show known appointment time/location, not hidden availability, and allow unrelated actions. Add authored second-person outcomes only for committed effects. Verify actual intervening activity, no forced time skip, early refusal then attendance, early consent, expiry while away, unrelated gameplay after closure, exact retry/rollback/cold reopen and Android. Until then keep review-only. Next action is adoption/actual NPC binding, not another isolated appointment helper. Existing A02/clinic integration reservation remains; no competing CI/APK. No completion credit, new route grant or change to 1/50 core target.
