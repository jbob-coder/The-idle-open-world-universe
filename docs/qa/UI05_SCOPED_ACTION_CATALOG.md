# UI05 — scoped action catalog adoption
Base 654ee1f62a678b8aa7fcd507063c26fa32710f27. Reservation #108 7657090161. Owner-approved design aeb9f2a6e8523540e9ca206742f69586d0fdf00a; UI-first sequencing #108 7647482392.

## Actual functionality
At most two existing shortcuts plus Other actions. Passive catalog with location, current/other scope, search, expandable category selector, actual labels and consequences. Other areas exposes only admitted TRAVEL/RETURN/RESUME rows; Journal retains existing remote messaging. Current scope includes remaining admitted choices. Session.select only, closes on confirmed selected ID; existing Continue commits. Same Control story geometry. Filters/back never access session. Keep current list key and prior Settings/navigation. No new mechanics, host, assets or saves.

## Critical dependency
Gateway makeChoice receives durationMs but does not publish numeric duration; m1a_player_session.mjs exposes id/label/consequence only. Historical tests deliberately exclude time prediction; newer approved catalog requires expected time. Do not parse labels, use expiry as duration or invent ETA. Explicit unavailable estimate; existing labels unchanged. Designated gateway/session editor must add validated typed expected interval from authoritative preparation, update validators and prior tests, distinguish action interval from total trip and actual receipt, preserve historical pending/saves. UI03 may touch session/validator; no overlapping edits. Legitimate remote catalog scope and NPC layout pending. This is not complete UI05.

## Evidence
V8 3 groups 54 assertions on exact runner with adapted module imports, injected select and source checks. Initial callback extraction failed on whitespace anchor after first group; corrected. Native runner saved: node --test mobile/check_scoped_action_catalog.mjs, NOT RUN natively. No JSX/React/SQLite/Android/APK or actual game commit acceptance. Synthetic test rows not new canon.

## Rationale and rollback
First two admitted rows are provisional shortcuts (no invented relevance scorer). Unknown category remains Other, no remote action synthesized. Omit child to roll back, no migration. Integrator adopt alongside UI03/04 and duration projection, test real Continue/return. No competing build.

## Self-prompt v5.2
Start existing UI-first index, #108 reservations, #297 and exact selected source. Adopt approved UI and finish missing playable dependencies, not repetitive audit or expansion. Preserve actual action IDs, single receipt authority and existing saves; never invent duration, cost, stats, targets or outcomes. Every unfinished approved requirement needs precise missing dependency, owner and acceptance. Record exact evidence, rationale, limits and rollback in existing folders; revise on stronger evidence. Fix blocking gameplay/save/security defects now; defer cosmetics. Preserve artwork quarantine, no runtime AI and eventual 50-core scope. Converge one selected source and actual Android acceptance, then one verified APK.
