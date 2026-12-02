# B2 compatible integration — pre-release candidate

Status: PARTIAL. PR [#278](https://github.com/jbob-coder/The-idle-open-world-universe/pull/278), base #272 exact 5638df264c8c62f181ea1946c213b62ce7618e41, combined source 8c82144dcb74d22dad09e9bf33bafccf76a2ac2d. Reservation #108 comment 7357927249.

## Combined scope

- #272 opening, Chronicle navigation and entrypoint remain intact.
- #257 at 346d65d352962af8213cd70092b294b5907be7c6: six exact strict stationary validator/projection/prose and test blobs, independently accepted at source.
- #251 at d03e763041040bf51919b9703d36c13b79f02a34: three exact session and regression blobs for invalidated choices, StreetHop and Whisper.
- #265 at e19c1b158019445f3fe02b333caf76b166cefc42: four exact health view/display validation and test blobs. Does not implement health damage or recovery.
- #252 at 1dd1d76b34c784969ec8f64a353a10244459edd7: exact stationary narrative test blob.
- Compared changed path inventories to common code18 base; all fourteen selected paths were disjoint from #272. Atomic tree commit advanced only the isolated branch with expected-head lease, no peer branch modifications or force push.

## Native evidence

[Run 46964883016](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/46964883016) on pinned combined source: 48 modules (45 established native inventory + three opening/Chronicle checks), three standalone checks and both terminal smoke modes. **Verified SUCCESS:** job 143762913011, Node v22.23.5. Native 397/397 PASS, zero failures/skips (9.98 s suite), standalone checks 48/48 + 21/21 + 20/20 = 89/89 PASS. Both terminal smoke paths passed (B2 travel/receipt/refresh and clock-mode travel/observation/greeting). Exact source pinned and five critical blob hashes verified in CI. Existing v1 SQLite persistence and opening/Chronicle native regressions passed; no mixed-v2 save migration or physical-device verification. No package installs, Expo export or APK in this run.

## Release gates

This is a compatibility candidate, not release approval. #272 still shows/stores character age, contrary to latest owner requirement. Actual age-free profile/world migration and old-host exclusion are separate reserved tasks; do not activate new saves from this candidate as a compliant release. No mixed v2 receipt runtime, no natural attribute growth, no live health, no new canonical story events. Reconcile reviewed #269 and migration when available. Independent current-head review of all adopted candidate changes is required; #257 historical acceptance does not approve this combined branch. Retain code18 as previous artifact only. Repin build workflow, verify full bundle and APK and test physical A54 after release gates are met.
