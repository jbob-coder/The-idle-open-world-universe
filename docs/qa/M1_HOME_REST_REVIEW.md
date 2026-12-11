# M1 home rest — first feature-delivery increment (2026-12-10 AST)

Owner direction: finish the playable game, stop circular bug-fixing; defer nonblocking defects and polish. Blocking persistence/authority, executable and safety gates still apply. Use existing one Clock lineage, no competing engine or writer.

## Implemented
Base #319 abf19ed97a4a256719d44c40fc6f2984f958b619. Review-only feature branch. REST_HOME is an explicit selectable home-only stationary five-minute action; 300,000ms is a delegated review duration, not final balance. Existing gateway availability, admission, stage, receipt whitelist and replay recognize it. Existing NPC clock advances with actual time. Chronicle counts it as stationary wait time. Bundled prose rest.home.five.v1 comes from committed scoped receipt. No invented HP recovery, sleep/needs, currency, player rewards or story progression. Existing WAIT and WAIT_MINUTE remain unchanged; no route authority change.

Exact changed source checkpoint 5fbba36ebf301184ca16e6024f9116226f61bf8d:
- tools/b2_wait.mjs 7caae00ac847ed8d62325219e7e2a5f0bfd8a90d
- tools/m1a_demo_gateway.mjs 686c11b9ced449bd10ef509b053e9b59a1998b19
- tools/b2_chronicle.mjs e01745a5e70ba380de7b3a3b40001087fe50614c4
- mobile/b2_novel.mjs df634cc8b6ede26a54d875471e87067f9cf07fff

## Actual verification
Four modified bodies parsed in V8 after adapting ESM imports/exports; 8/8 direct row/eligibility/receipt checks passed. Full dependency retrieval hit connector call limit; direct git DNS unavailable. Initial branch creation followed by unsuccessful atomic-tree attempt (fetch_commit schema and unavailable base-tree metadata), recovered by sequential scoped file commits. No peer ref writes.

Re-fetched committed feature checkpoint above: 13/13 scenario checks passed in V8 with 19 exact fetched source/data bodies and actual gateway, controller, NPC reducer/cognition/clock/audit, memory CAS, movement reducer, Chronicle and novel. Six unrelated imported modules replaced with throw-if-called ports (legacy travel/work boundary, greeting, encounter memory, conversation, name disclosure, contact); none called. This is a bounded real code execution, not full native ESM or all social paths.

Scenario: home rest and minute wait offered; select does not mutate; Continue commits once; +300000 ms, player revision +1; 60 completed NPC windows, synthetic NPC earned/payable 150 minor units, paid 0; no fabricated player effects and remains at home; exact retry preserves bytes; new gateway reconstructs frame; authored rest passage; Chronicle exact elapsed; actual travel after rest; rest unavailable in transit and forged unavailable choice rejected. NPC balances fixture-only, not player wages or approved economy balance.

Dependency pins: calendar 0ff8c58a413f2d6dd99de7b41a3efc9fd960e826; route design 714194b72e0156e99510f2722ce0d8805f01737c; travel 032545f641d29ac4446a9ea0e102cf1afa9dfbbc; NPC reducer d3e99bcdd39cccf37be2c74fef10f4f484876e76; persistence 351280acb8b1ff6bae5deec4133ce3bb658d3894; flow 4f2b6ada1ab2db819e7b281db1deb0cca8e01635; intent 88061e750723992e5d367e7775e9ce0f213aa45a; cognition fa6fbada18f89efa10f013dccd66f49d226ae697; clock dabcabd84c57727117e3b785cd964016c8a38849; audit e458679348d434e4ccf12fd12f8edceb1b5cc9cd; relationship 0e09a5e4decf73128341134b9b2b5b456ed85c51; Whisper ad9580d7993f0e9ccdd40c2b40a58b0cef5f7ea2; training 7672c57c9a519a27e34857667fa6f16998fe1b90; age-free fixture 345d499c0cdd6170c6253828421f828b4f11d504; route catalog 1213d7db3dbbbfef43ed3ed77cc376dcbd0b7e83.

Native acceptance script: node --test tools/check_m1_home_rest_review.mjs (added dca3744a7756363198fdbf8da2b8d9eec7e1e13e). Native command NOT RUN. Run on disposable checkout, then current full native/SQLite and actual reviewed Android acceptance in existing lane. Do not treat source test as installed app or full-day completion.

## Decisions and dependencies
This increment deliberately uses existing unarchived Clock path and fixed bounded stationary rest; no new rest engine or archive format. No claim interrupted rest, healing, sleeping or long rest implemented. New row in review-only v1 fixture vocabulary; existing historical v1 actions not rewritten, but older readers reject new row. Coordinate version/activation and old-reader retirement with existing owner before actual adoption, and daily-activity projection (#309) must recognize rest before it is connected. Do not open real saves with this review branch. Independently review 01/02/04 scope; use existing integration branch, not parallel app or production activation. No new workflow/build/Android, no force termination. Rollback: leave review branch unmerged, existing #319 unchanged.

## Next feature
Complete an actual work -> accrued wages -> settlement -> purchase sequence in existing world transaction, after reviewed canonical account/admission and occupancy/receipt contracts. Use existing #311 and #310 instead of inventing new economy or narrative engine. Prioritize functionality over new nonblocking audits. Finish M1 ordinary life, then M2 awakening/progression, M3 text encounter/recovery, M4 approved Android playtest, M5 full release. Minor defects tracked for stabilization, not a reason to stop independent feature work.
