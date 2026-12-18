# B2 opening + Chronicle return integration

Base: Android playtest branch `build/godseed-owner-playtest-027` at `8a85d21b35a32fbf9fafa2b255b96cc13e626794`. Combined the exact #266 Chronicle and #267 authored opening heads without changing either branch. The prior 0.2.7 APK is unchanged and does not contain this work.

## Player path

A fresh eligible Apartment B2 clock preview starts with the authored background page and then the apartment page. Reading does not advance the world or create a receipt. Entering gameplay after this opening no longer repeats the fallback apartment description; legacy or resumed hosts that never present the opening retain the fallback. Reading position remains local to the host session, not a new persisted field. The Chronicle can stage the current, admitted exploration or return leg. Only Continue commits the leg. A deferred lobby observation survives ordinary close and reopen; returning and looking completes the objective once.

## Reproduce and review

- From the repository root, run `node --experimental-sqlite --test mobile/check_b2_introduction.mjs mobile/check_chronicle_return.mjs tools/check_b2_observation_objective.mjs tools/check_b2_opening_chronicle_native.mjs`.
- The combined regression uses the actual player session and gateway over both durable and segmented SQLite adapters, with disposable worlds. It records unchanged saved bytes while reading and staging, checks revisions on Continue, reopens normally mid-quest and after completion, and requires a single committed LOOK.
- Independent 04/01 review remains required for the combined source and the changed mobile entrypoint. After review, pin the established Android build lane to the reviewed integration SHA and include the new checks; rerunning the 0.2.7 job would build old source. Test on A54: begin a fresh eligible profile, read both pages, confirm no repeat on entering play, verify a deferred Chronicle return after normal close/reopen, and finish it with Continue. The Node harness is not an Expo render, Android APK or physical-device check.
- Next full-game dependencies remain open: age-free profile and world initialization, actual background circumstances (relationships, obligations and finances), a substantive authored encounter with persisted consequences, and the reviewed awakening/progression path. This increment does not invent those facts, change the save format, or use runtime AI.
