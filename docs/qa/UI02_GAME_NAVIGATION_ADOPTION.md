# UI02 — common drawer and direct Character adoption

Base 6bfcda6bbf1207bda5d50678a5e4794410a15fb6; reservation #108 7656976781. Owner approval #325 7610006477, 7610180523, 7621365157; UI-first priority 7647482392. No gameplay expansion, artwork changes, runtime AI, save mutation or host edits. Preserve 50-core final delivery scope.

## Rationale and flow
```text
Current story (one mounted current-receipt list)
  top: location/time + three-line Menu
  body: existing current output, choices and Continue
  bottom: one Character control
  Menu -> right drawer -> Resume | Journal | Action history | Settings | Return to title
  Return to title -> deliberate confirmation -> existing safe session close
  Journal -> existing Chronicle + temporary textual links to six existing records
  Character -> existing status/details -> Close/Back
  Action history -> separate overlay, not current-list remount
  Settings -> existing preferences in passive overlay -> Return to game
```
Selected drawer instead of bottom grid or phone launcher as explicitly approved. Existing records links inside Journal are a provisional implementation choice to prevent loss of contacts, messages, calendar, location/walking and news access; final placement is not approved. Retain the underlying projection and command handlers. No new gameplay action. Current list key unchanged across passive overlays; actual native scroll retention still needs device test. Character shell/details are still old approved-status data component; UI03 exact owner design and separate Inventory route remain pending. UI04 full preferences and management remain pending; in-game settings uses existing size/alignment/reset only, management stays at title. Existing intro can open drawer with Journal/history disabled until gameplay. Title-close calls existing reviewRef closure only after confirmation; Android Back opens drawer instead of directly closing session. Preserve pending action and prior selected intent; recover via existing story controls.

## Evidence
Executed two exact saved test bodies in V8 with actual fetched status route module and pure new route helper; 54 assertions passed (route behavior, invalid input, closure gating, source wiring). Test/fs/assert/ESM adaptation only. No JSX compilation, native React rendering, actual Android Back/accessibility/scroll/persistence, full app or APK acceptance. No new build. Run node --test tools/check_ui02_game_navigation.mjs in selected checkout; test actual drawer/Character/Journal/records/Back and pending recovery on device before claiming UI02 complete. Reconcile injury status peer 323b005f without replacing its data additions; adopt narrow status HUD hunk only.

## Self-prompt
Read current owner decisions, #325 approval and existing UI-first index first; inspect #108 reservations and #297. Implement approved screens in dependency order using existing actual data and action authority. Stop generating unapproved mockups of approved screens and avoid new mechanics until application UI is complete. Keep record routes reachable, do not invent stats, maintain one selected host/build. Fix only missing functionality, broken navigation, authority and persistence blockers now; defer cosmetic bugs. Record exact source, evidence, decisions and rollback in the existing index. Reconsider provisional Journal placement when owner design arrives; no art restoration. Next UI03 Character layout and authoritative inventory/detail routes, UI04 full Settings preferences/return, scoped actions and Android acceptance. Rollback omit only these UI02 hunks; preserve host/other agents/assets/saves.
