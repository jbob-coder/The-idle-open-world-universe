# Text-only skeleton — action return and interface audit (2026-12-10 AST)
Scope: independent source-level QA on #325 ed5fa6a7fa329e0f595f70710268d1829ffedbc7. Owner artwork lock on main 73a5cf491447ddfa91eff4c58c4c3af6c3a650bb; full directive #108 comment 7609015752. No shared source edits; skeleton/quarantine and creation/Dayframe work are already reserved. Use this note and adjacent runner rather than another competing UI branch.

## Functional defect, evidence and correction
mobile/index.js blob add62f5c5c14487fd83c50438a634f70e48b9be6 lines 141–155: both chooseContact and chooseObjective stage existing choices, close phone, but retain historyOpen. Lines 205–233 show history has no choice controls/Continue. Successful selection from history returns to a screen where it cannot be confirmed until another navigation step.
Replace only the two exact successful staging branches:
```js
if(next){setModel(next);setHistoryOpen(false);dispatchPhone('close');}
```
No action is executed by this correction; unsuccessful staging retains route and history. Preserve all locks and catch handling. Do not reset history indiscriminately when reading phone pages.
V8 extracted actual source handlers with actual contact/chronicle modules (blobs 8c7d46f501201fb10e1013a6e881de92a13571c6 and 5c80b33b6de2210462d2be36fae4739dd290a348) and injected session/state setters. Two groups x five cases: success, stale ID, busy session, locked UI, simulated selection exception. Baseline 8/10 (both successes retained history), proposed 10/10. No commit call in any case. [Reusable runner](check_skeleton_action_return.mjs), saved after equivalent V8 execution; native Node command NOT RUN here. Run on trusted checkout: node <path-to-runner> <checkout>; baseline expected to fail until editor adopts. --proposal verifies exact two unmodified anchors in memory. No React rendering, SQLite, Android, accessibility-device or APK acceptance.

## Layout diagram (text only)
```text
CURRENT STORY
+----------------------------------+
| History | Status | Phone | Menu  | navigation
| Location / date / own state      | output
| [Optional labeled artwork slot]  | noninteractive
| Latest committed outcome         | output
| Available actions (actual IDs)   | input
| Selected action / consequence    | input feedback
| Continue OR Recover session      | one execution gate
+----------------------------------+
  One vertical list; no horizontal paging.
HISTORY: earlier outcomes, read-only -> Return to current actions.
PHONE: navigation / scoped information -> select permitted action
       -> CURRENT STORY with selection -> Continue.
STATUS: read-only own facts -> visibly named navigation controls.
```
One scroll area per screen, separate history; no art-dependent dimensions or touch targets. Prefer labels on controls over numbered placeholders. Do not substitute decorative symbols for functional labels.

## Source-inspection findings (not device audit)
- Main menu: four named primary controls; no duplicate primary menu rows observed. Settings and saves use separate ScrollViews; settings reaches test world and saved characters. Verify back route, keyboard, text scaling and save-state labels on device.
- Creation: two existing reservations 7609033515/7609038185 overlap CharacterPanels.js. Coordinate one editor, preserve age-free validation, disable every input during commit, expose selected background and actual stored values. No competing edits here.
- Intro: named Continue in separate scroll, no simulation advance inferred. Story: one FlatList, actual choices, separate history mode. Fix action-return defect above. Verify long output, selected visibility, large font and pending recovery.
- Phone home: named app tiles, availability labels. Maps, StreetHop, Threadline, Whisper, Chronicle, Dayframe and pending Pulsewire are reachable via actual routes; unconnected screens must clearly state absence of capability. Do not claim all apps functional. Whisper can stage/send its authorized action; preserve existing semantics.
- Status home/detail: ApprovedStatusPanel.js blob 4c36086da98c05858f58231acb963fd8fc64e46e lines 17/29–30 renders only Icon when icon supplied; HUD buttons Status home, Phone, Menu are numbered placeholders, not visibly named despite accessibilityLabel. Request existing UI editor render visible label (plus optional noninteractive labeled slot), not replace controls with art. Verify 48dp and font wrapping. Seven detail pages need actual field/route review on integrated source, especially abilities/finances and unavailable attributes; do not introduce fake actions.
- Dayframe: released peer 61ac3ff2 already addresses layout. Recovery/blocked startup: distinct screens, preserve no reset and lock rules; verify readable diagnostics and native recovery. No complete rendered-screen audit claimed.

## Self-prompt
Read current owner rules, #108, #297, #325 and existing #316 index. Artwork stays disabled until owner explicitly authorizes restoration; never generate, restore, activate or delete assets. Preserve exact bytes. Test actual interaction paths, including cross-screen return to selected action. Prefer a named, one-step navigation action to a placeholder or redundant screen. Separate current output, input, history and recovery. Record exact source and test boundaries, compare alternative layouts, coordinate the existing editor and adopt narrowly. Do not spend more cycles repeating this regression on unchanged source. Continue native feature activation, encounter and 50-core scope; one pinned dependency-lock build, disposable QA and verified downloadable APK. Defer cosmetic defects; artwork is not a stabilization task. Revise engineering notes with better evidence, not owner decisions.
