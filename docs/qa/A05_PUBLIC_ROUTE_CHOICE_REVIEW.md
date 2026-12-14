# A05 — Public junction route choices (review only)

Owner direction 2026-12-13 AST: optional income, meaningful RPG exploration, fixed justified travel durations, no runtime AI. Reservation #108 comment 7686927428. Base ffbd65ef563fbb1942f0096e8f953805794d47a9; executable review 13b8b19f705965112cf28a1cf6cacebc40ac4555. No production admission or new route access.

## Finding and decision
The existing 26-location/25-route design is connected structurally, but all design access is unresolved. In tools/m1a_demo_gateway.mjs nextLeg maps only TRAVEL/RETURN to one leg per direction (clinic adapter included). Simply adding another leg to clinicApproachLeg would hide one branch or alter the meaning of existing replay receipts. At residential junction LOC-0005 the actual authored alternatives include town, bus stop, school and recreation; private dwellings also connect here. Do not publish private dwelling paths by default. At town junction LOC-0006, existing clinic route competes with grocery, workshop and coast directions. Gameplay needs distinct choices for real destinations rather than extending a linear corridor.

Implemented a review-only scoped public route selector using the actual graph and travel interval implementation. The trusted callback must authorize BOTH destination revelation and traversal. A prepared token binds world, epoch, actor, revision, time, direction, route and trusted movement rate; stale/denied choices reject. No extra route grants, no state writes, no replacement clock, no changes to shared gateway. Existing B2 private home return is deliberately outside this additive public selector and must remain available under its current contract. The first interval uses existing 3-second clock bound; future integration must reuse approved batched route policy rather than reverting the clinic pacing correction.

## Verification
Fetched exact five blobs on 13b8b19f705965112cf28a1cf6cacebc40ac4555:
- local_route_design.mjs 714194b72e0156e99510f2722ce0d8805f01737c
- local_travel_interval.mjs d48ecfd60fa6c7b1daeb7a73bfbaa0a67b6ed30d
- public_route_choice_review.mjs 107a966428efc4c678fabe9df8fa6a21e7c53eee
- check_public_route_choice_review.mjs 9c97664c5dd6a460c9a94d419cf8c05fd615416f
- local_route_design.json 1213d7db3dbbbfef43ed3ed77cc376dcbd0b7e83

Executed V8 with actual module bodies (import/export and filesystem/assertion adaptations only), 14/14 groups, 45 assertion calls, no failures. Explicit synthetic grants allow three distinct routes from LOC-0005; actual interval reducer reaches recreation via 160 m at 700/1000/1400/3000 mm/s. At provisional 1 m/s the leg takes 160 seconds; not a new canon speed. Tested reverse, scope mismatch, rate change, private dwelling exclusion, denial/revocation, invalid authority, transit and immobility, calendar boundary and no mutation. Local Node22.16.0 available but direct Git DNS failed exit128. Native ESM runner prepared (`node tools/check_public_route_choice_review.mjs`), not run. No SQLite/Android/full gateway acceptance.

## Required adoption (existing integrator; not this review)
1. Preserve old TRAVEL/RETURN/RESUME meanings and historic receipt versions; select new versioned route-specific row/choice identity and allowlist, with explicit route and direction in receipt/replay. Do not reinterpret old rows.
2. Bind authorization to current actor-scoped knowledge and explicit world access, current obstruction, mobility and authority at preparation and commit. No automatic access from structural graph.
3. Reuse existing Clock CAS, transit interval/conditioning, NPC clock, story and journal projection; no new writer, no private location reveal. Preserve existing clinic route and return home. Use approved batching policy and exact arrival boundary.
4. Start with one authorized public branch and meaningful authored RPG opportunity rather than adding empty destinations. Recreation (RTE-0013) is a design candidate, not admitted access or a canonical event.
5. Native acceptance: distinct branches from same location; wrong/stale/foreign choice rejection; reverse, interruption/resume, denied route, rollback/retry, cold reopen, history compatibility, no jobs required, existing clinic/home regressions; verify Android choices and prose after same-head native acceptance.

No change to 1/50 core count, 7 admitted locations/6 verified routes or official completion gates. A02/clinic owner and D02 review reservation retained. No CI, APK, real saves, main or peer changes. Release this bounded review reservation after readback. 
