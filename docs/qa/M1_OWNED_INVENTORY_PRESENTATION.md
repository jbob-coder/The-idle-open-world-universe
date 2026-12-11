# M1 owned shop inventory — presentation handoff
Status: review-only. Source base #323 18aaa67b18eb7963e59a04b6a6e0723ab32ceaff. Source commit 9a7627957e2f471aadded8dcbff3b7a149aa04a7. Coordination reservation #108 comment 7607883219; data contract 7607869857; convergence reservation 7607871490. No shared panel edit or production activation.

## Adopt
Existing convergence/status editor: take the three new files from source commit, after adopting the reviewed inventory gateway/controller contract. No separate inventory store. In the converged mobile/ApprovedStatusPanel.js, import {OwnedInventoryPanel} from './OwnedInventoryPanel'; add busy,pending to Interim's destructured props and forward busy={busy} pending={pending} from ApprovedStatusPanel's existing Interim call. Within its finances branch, immediately before or after FinanceHistory, render:
```jsx
<OwnedInventoryPanel view={view} busy={busy} pending={pending} Row={Row} styles={s}/>
```
Do not replace the peer's FinanceHistory, Dayframe or ability presentation. The section uses the existing status page, not a new route; design pending. Current committed shop quantities only. Missing/pending/busy is unavailable, [] is empty. No item use/drop/sell, equipment or meteorite ownership claims; unknown IDs display literally. Item ownership never derives from purchases. No new canon, gameplay effects or clock changes.

## Evidence
- Model blob e779b456ba8db844f09f9f01a7869313bc640123; test blob a58bc00b75c5e5192119785408c36b8ce965526a; JSX blob 44608e0c139891865780b7d111d8b10dd7cc4a09. All three read back at exact source commit.
- Native Node v22.16.0 local isolated files with git hash-object matching model/test Git blobs. `node --test tools/check_owned_inventory_model.mjs`: 4 tests, 4 passed, 0 failed/skipped/cancelled, exit 0. Earlier V8 execution 4 groups / 26 assertion calls, adapted import/export only with minimal assertions. Synthetic scoped view fixtures, not actual gateway or save.
- No JSX build/render, actual session/SQLite, Android, combined APK or adoption test. React Native dependencies absent in this local test environment.
- Required combined test: empty shop inventory -> commit purchase -> status item quantity 1 and wallet debit -> repeated read (no time or state change) -> retry exact purchase receipt (no duplication) -> normal close/reopen -> same quantity -> awakening actions -> ownership and finance history preserved. Include unavailable vs empty and pending action cases; verify no private item fields exposed. Use disposable save on selected integrated candidate. Reuse existing gateway transaction and test runner, no new CI or build from this branch.

## Next action
Existing integration editor adopts this small presentation after contract and convergence, runs mixed acceptance. Do not add item mutations until the canonical economy owner supplies a reviewed action contract. Continue M2/M3 assigned feature work independently. No progress percentage or playable APK claim.
