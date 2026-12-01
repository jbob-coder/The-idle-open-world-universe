# Owner Android playtest 0.1.3

Owner request 2026-12-01: continue implementation and build APK. Source pinned to #201 470846fabc12c29ae542409d77f626a42116f71d, after save-menu, map marker and character-status fixes. New version 0.1.3 (Android code 4), same application ID and expected development signer; no reset, save mutation, or production release. Independent review remains pending: this is an isolated owner test build, not integration approval.

Build gate: exact source and blob checks; previous native inventory plus new approved-map pins and saved-preview checks; Node 22/SQLite and both terminal smoke modes; locked npm graph, Android JS export, ARM64 APK assembly and signer/version/ABI verification. Build once, no automatic retry. Prior 0.1.2 run 46649665949 succeeded; does not verify this snapshot.

Known limits: approved original map still requires local exact PNG import; six building pins cover nine of 26 anchors; real current health/credits/progression unavailable until authoritative initialization/migration; no new gameplay contracts or pending StreetHop/character-draft changes included. Device A54 and full save upgrade acceptance pending. No main or peer branch changes. Archive expected with APK, checksums, lock and source metadata. Do not claim build success without run evidence.
