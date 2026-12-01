# Mobile and receipt correctness integration — 2026-11-30 (Puerto Rico)

Status: PARTIAL / review candidate. Base #146 `20d7fc6f56ce977be0858ee75aa7c3fad7c3a166`; adopt #145 `6512e89735aee205f1049dd3212907f3eca37887`, common #127 `40134c01d0f024ef74ea33436a4f225ad3ec8a2b`. Reservation #108 comment 7297642498.

Verified all six #145 changed paths match their common-base blobs on #146 (including absent new regression). Adopt exact controller, gateway, three test files and core workflow pin changes; retain all #146 UI files and existing native test inventory. Native preview test command now also includes gateway, controller and pending-frame regressions; original workflow triggers unchanged. No CI or APK request, no production save migration or authority change beyond the existing fixture fixes. Preserve original branches and both parent histories.

Expected behavior: committed frame reconciles exact pending binding, late acknowledgement is stale, original pending choice retained for snapshot, fabricated travel or time rejected, segmented history remains compatible. Re-run exact committed combined tests before claiming results. Native Node/SQLite/Expo/A54 and independent 01/04 review remain required. #143 scheduler and #144 NPC history candidates remain separate, not silently activated.
