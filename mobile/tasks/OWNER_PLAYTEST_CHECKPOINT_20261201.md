# Godseed — owner playtest checkpoint (2026-12-01)

Owner directive: stop adding features for this cycle, document the development position and prioritize an Android app for physical testing.

## Exact source and resume point
- Build source: #198, 013761018a7b2accb245214d02358a4ce9195082, native run 46576980418 SUCCESS: 272/272 TAP, 48/48 cognition, 21/21 journal, 20/20 durable and both terminal smoke modes (361 test passes total, plus smoke).
- The source has apartment/landing/lobby exploration and return, clock fixture, NPC observation/greeting/recall, short consent-based conversation, provisional relationship evidence, optional observation objective, Dayframe, voluntary name disclosure, Threadline contact permission/withdrawal and prepared Whisper outgoing messages. Sending does not prove delivery/read/reply.
- Separate candidates not adopted by this build: #192 unified warning presentation, #193 appointment lifecycle (20/20 V8; upstream location binding and cross-agreement unique fulfillment unresolved), #195/#197 historical occupancy audit; #184 multi-instance quest registry. No live appointment agreement/reservation, NPC inbox or delayed reply, full population, three production save slots or complete RPG. Resume with independently reviewed typed social effects and occupancy/appointment admission, then autonomous message delivery and NPC life expansion. Do not claim production readiness.
- Latest existing installable locked APK: run 46561064502 artifact 15445369332, earlier source 4af167b2. It does not include the new interaction rows. The new build uses the exact native-tested source above and the previously verified dependency lock; no unlocked fallback.

## Android test plan (Samsung Galaxy A54, ARM64)
1. Preserve existing installed preview and save data. Do not uninstall, clear storage or force a downgrade. If Android rejects an update, record the error and stop.
2. Open the app offline; check title, menu, font size and phone navigation. Choose NPC CLOCK TEST (separate experimental world), create or resume. Old preview saves may lack new rows; do not downgrade after committing them. No intentional migration is claimed.
3. Walk from B2 to the lobby, confirm each travel/resume. Verify date changes only on Continue; phone Dayframe and map are read-only. Observe the lobby and greet. A refusal is valid, not a failure; do not require an NPC to accept.
4. Leave and return, observe again, check remembered greeting and optional objective in Chronicle. If a conversation is admitted, test name/contact permission and Whisper prepared outgoing message, including withdrawal and history. No real messages or fabricated delivery status. NPC can remain busy for a substantial interval.
5. Normal close/reopen; verify date/location/history persist, no duplicate effect after rapid Continue, pending recovery if encountered. Note crashes, stuck controls, scrolling, battery/heat and response delay. No force-stop or destructive tests.
6. Report exact screen, steps, expected/actual, screenshot if useful, and whether this is existing or new save. Device testing is owner-only; no physical test claim.

## Build policy
Single isolated GitHub-hosted public repository ARM64 preview build using pinned source, exact npm lock, debug preview signature, static APK verification and archived checksums. No production signing, release merge, paid EAS or save mutation. Native test results apply only to the pinned source; physical Android QA pending. No background assistant work implied.
