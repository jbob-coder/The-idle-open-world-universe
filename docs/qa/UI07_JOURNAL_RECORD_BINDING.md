# UI07 — existing Journal and record actions, authoritative binding

2026-12-12 AST. Reservation #108 7657378745. Parent 45e6c6205f1245a3c0cb64d0f4a507c19005b046. UI-first owner priority #325 7647482392; existing provisional record placement retained, no new layout approval claimed. UI08 pregame reservation 7657359919 and independent SQLite Settings QA 7657316382 remain untouched.

## Decision and scope
The existing Journal and Contacts could stage valid choices but lacked the newly adopted time preview and did not receive the session recovery flag. Messages had individual recovery controls and a local selection path. Complete the shared record binding rather than create a second journal or new gameplay. Use exact existing chronicle/contact helpers and current authorized catalog rows; surface the same optional prepared time/step label and consequence. Missing time remains unavailable. No added choices, no new commit; contact/objective still stage for existing story Continue. Messages use existing Send, with unique active prepared message IDs and common blocked gate; no fabricated message duration or delivery. Busy/pending/recovery/other action lock suppress staged choices and disable Send. One recovery control for non-character record screens uses existing refresh callback, never retries a new command; read-only navigation remains accessible. The only index.js change adds two props at gameplay modal, deliberately no pregame route change. Character screen retains its existing read-only behavior. Six provisional record destinations remain; final placement and Journal layout await owner approval.

```text
Existing trusted current view + journal/contact state
 -> existing objective/contact matcher -> current catalog row/time label
 -> Select -> existing story selection -> Continue -> existing receipt
Existing prepared message IDs -> passive selection -> existing Send
Pending/unconfirmed -> block selection/send -> existing Refresh recovery
```

## Evidence and limits
Executed 3/3 groups, 45 assertions in V8, actual fetched chronicle/contact/catalog modules and new helper, ESM/test/assert/source-read adapters. Cases: current/stale/duplicate IDs, missing time, movement step vs journey, all four block flags, unique messages, recovery and actual source wiring. Compared actual App source before/after; only two props changed. Native Node runner saved (node --test mobile/check_journal_record_actions.mjs), not run natively; JSX/React/SQLite/Android/device/APK not verified. No real save, host, artwork, world or CI changes. Existing record message Send remains a distinct authorized command, no claim of unified Continue for remote messages. Device acceptance: select objective/contact, verify selected story and time, Continue exactly once, open records during pending, recover same action, no passive time, verify message history and normal reopen. No new artwork.

## Self-prompt update / next action
Read existing UI-first CURRENT and newer #108 releases, verify branch ancestry; adopt this narrow gameplay-modal hunk on current compatible UI08 successor, preserve pregame changes. Use a single integrated source and existing free build lane. Do not reimplement UI01–05, duplicate Journal design or repeat unchanged tests. Next remaining approved management/navigation, then actual isolated native acceptance, one APK. NPC/map/record final arrangement awaits design approval; do not invent data. Feature opt-in is still OFF. Final 50-core obligation remains, no narrative/mechanics expansion during UI-first. Fix only functional, persistence, authority and acceptance blockers now; defer minor polish. Keep notes indexed via existing index owner rather than conflicting concurrent edits. Reconsider decisions when new evidence or owner approval arrives. Rollback omit these five paths/hunks; preserve all other work.

## Convergence update
Released pre-game parent 3e5e8722421ac00eeabbf85983fad87731a7d596 adopted with UI07 38acb01f1b236d203a92dd348d546fe5339f1038 as both parents. Exact pregame source retained except the two UI07 gameplay-modal props. Combined exact test bodies executed: 45 record assertions and 83 pregame assertions, 6 groups. Actual age-free stage declaration extracted from pinned source, actual pregame handler and helper; same V8 adapters. No native renderer/SQLite/device execution. Preserve active saved-character/attribute reservations; next adopt released compatible work on one selected source. CURRENT index updated, historical evidence retained. No peer ref move.
