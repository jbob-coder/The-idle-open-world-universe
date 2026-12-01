# GS-PHONE-001 — In-game smartphone and autonomous communication

> **Latest owner decision and implementation status (2026-11-30): PARTIAL — native preview implementation on `work/godseed-phone-preview-20261130`.** The single phone icon replaces the old upper-left three-dot bubble; the existing Status view is an app inside the phone. Preserve direct access when combat or device unavailability requires it. This supersedes all earlier placement and two-icon acceptance wording below (retained as history). Preserve all six named apps, add Status and Maps. See [owner confirmation](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108#issuecomment-7296982191). No change to world actions, save authority or time rules.

**Status: PARTIAL IMPLEMENTATION — native developer preview, PR #132; read-only UI review accepted, domain connections and device verification pending.** See the merged-head review below. Owner discussion 2026-11-30. Leads: narrative/UI and NPC life/society, with world/transport peer review. Historical documentation-only statements below describe the original handoff, not current implementation.

## Confirmed owner requirements
- A single phone icon in the former three-dot character-status bubble position on the left of the existing gameplay toolbar opens a dedicated in-game interface. Status is an app inside the phone; direct player-only access must remain possible during combat or when the fictional phone is unavailable. This supersedes the earlier two-icon decision. Include text messages, ride requests, schedules (work and other commitments), news, and story/quest journal. Keep the existing novel gameplay screen available on return.
- NPCs can independently initiate contact only after the player has interacted sufficiently and formed a link with that NPC. They can ignore messages, decline invitations, respond later or block contact. Respect their actual personality, relationship, schedule and circumstances.
- Texting is the supported way to initiate remote conversations and plan meetings in the quest flow. The owner specifically corrected calling to texting. Do not assume voice calls are approved.
- Quest guidance can offer texting, arranging a meeting or visiting an NPC in person as appropriate. Coordinate [GS-QUEST-001](CHAPTERS_AND_QUEST_JOURNAL.md).
- News provides brief descriptions of actual world events, including relevant Heroes/Villains. Preserve source attribution, rumor uncertainty and knowledge limits.

## Owner-confirmed UI refinement (2026-11-30)

- Preserve the current native gameplay screen, header, reading column, staged choices and Continue. Replace the left-side status bubble with the phone icon; do not move unrelated controls. Preserve direct-status fallback for combat or unavailable-phone conditions when authoritative context is supplied. Custom icon artwork and precise dimensions remain pending.
- Retain the names accepted in the spoken design discussion, with plain function labels for clarity. Treat these as the selected working names, not a completed brand clearance or asset set.

| App | Function |
|---|---|
| Whisper | Messages |
| Threadline | Contacts |
| StreetHop | Transportation |
| Dayframe | Calendar |
| Pulsewire | News |
| Chronicle | Story journal and quests |

- Whisper must not contain a free-text input or player-authored message composer. Offer three to five meaningful prepared message choices when context supports them; fewer when necessary rather than inventing filler. Determine eligibility from the actual conversation, relationship, contact access, known information and circumstances. Use bundled authored text and approved typed substitutions only.
- Select one prepared message, optionally change the selection, then press Send. Selection and reading do not advance time or send a message. Send submits the selected eligible intent once through the authoritative action boundary. Revalidate stale options and permissions at submission. Send is the message-specific confirmation, not a second required Continue tap. Exact message action duration remains a reviewed engineering decision.
- NPC replies remain autonomous, including delay, refusal, silence and blocking. An ignore/close option is not a transmitted message. Do not invent recipient replies or make commitments merely by displaying a message option. Preserve message history and the underlying story selection when returning.

Illustrative noncanonical response choices to a real invitation: "Sure. Where should we meet?", "What did you want to talk about?", "Can we meet tomorrow instead?", "I'm busy right now." Display only options supported by the current state. An ignore option may be separate from Send.

## Proposed implementation boundaries (not additional owner decisions)
- Use the six working app names and functions above, plus Status and Maps (eight entries total). Custom icons and detailed app navigation remain open. Keep accessible labels, compact text and return-to-story behavior. No invented contact list, schedules, messages or destinations. Only approved locally bundled authored text and typed substitutions, no runtime AI.
- Treat contact exchange and mutual permissions as explicit possible interaction outcomes, not automatic unlocking on first encounter. Define the link eligibility rule and reciprocity through reviewed NPC relationship contracts. Do not equate relationship strength with consent. Use actual contact channels; no unsolicited personal messages from strangers under this rule. Define separately any public/service/emergency messaging exceptions before enabling them.
- NPC outreach follows the shared fictional clock and independent intent scheduler; browsing or reading never advances time. Messages, transport requests, appointments and related state changes use typed authoritative actions with appropriate fictional duration; follow the approved select-then-Send message UX and review timing and confirmation for other actions rather than creating a second clock or bypassing the authoritative transaction boundary. Delivery and response are separate events; do not guarantee immediate replies or meetings.
- Rides depend on actual services, origin/destination access, availability, fare and travel duration. No teleporting, phantom payment or fabricated availability. Calendar uses actual accepted commitments and their time windows; handle cancellation, conflict and rescheduling. News draws from prepared, eligible, scoped event records rather than fabricating events.
- Preserve message history, delivery states, contact permission/blocking, schedules and commitments across save/reopen/approved rewind. No hidden NPC motives, private calendar entries, or inaccessible investigation facts displayed.
- Character artwork was raised as a possibility, not approved. [GS-UI-002](UI_IMAGE_ASSETS_PROPOSAL.md) remains PENDING DESIGN DECISION. Do not generate or add portraits, or change text-only gameplay rules in this task.

## Suggested interface flow (text-only)
```mermaid
flowchart TD
 A[Novel screen] --> B[Phone icon]
 B --> C[Whisper and Threadline]
 B --> D[StreetHop]
 B --> E[Dayframe]
 B --> F[Pulsewire]
 B --> G[Chronicle]
 C --> L[Select prepared message]
 L --> M[Send once]
 M --> I[Authoritative action resolution]
 H[Prepare eligible action]
 D --> H
 E --> H
 G --> H
 H --> I
 I --> J[Committed outcome and updated views]
 C --> K[Return to story]
 D --> K
 E --> K
 F --> K
 G --> K
 J --> K
```

## Acceptance and implementation sequence
1. Read actual phone-related domain contracts and reserve affected interfaces. Build read-only scoped projections before enabling real actions. No mock data as playable facts.
2. Verify opening/closing/browsing preserves clock, story, scroll and staged choices. Phone cannot bypass current access or age requirements.
3. Verify unlinked NPC cannot initiate personal outreach; eligible linked NPC can do so based on its own intent; delay, refusal, ignore and blocking have distinct real effects. Player cannot force a response. Repeated requests do not duplicate messages or appointments.
4. Verify accepted appointment appears in calendar; canceled/conflicting/rescheduled events reflect real changes. Ride request succeeds or fails according to actual service; successful ride changes location/time/cost exactly once. Do not activate unreviewed services.
5. Verify news references actual permitted facts and labels uncertain reports; no omniscient disclosure. Reopen preserves messages and commitments; replay/rewind obeys shared world rules.
6. Run affected core/native tests, real gateway regressions, Android bundle and device flow checks where available; record evidence and independent review. Implement in bounded slices, mark missing dependencies BLOCKED rather than fabricating features.

Additional acceptance: verify the phone replaces the existing left status bubble without moving unrelated controls; six named apps plus Status and Maps are present; verify direct player-only status access during combat or unavailable-phone conditions when supported; Whisper has no text input; prepared messages are context-valid and selection is nonmutating; Send commits once, stale/blocked messages fail safely, and NPC replies remain independent. Verify ignore/close does not transmit a message and reopening preserves history. No fake conversations are counted as implementation evidence.

Open details: exact icon artwork, app visual hierarchy and final brand clearance; link/contact consent thresholds; notification controls; device ownership/age/access rules; transport service/fare contracts; service messaging exceptions; exact action durations and non-message submission behavior. Portrait decision remains separate.

## Handoff and completion record
Original handoff status: PENDING IMPLEMENTATION (historical documentation session only; superseded by the native preview increments below). Receiving agent verifies HEAD, claims a scoped branch/task, coordinates with affected domain peers, and updates this record to IN PROGRESS, BLOCKED/PARTIAL or COMPLETE only with evidence. Record agent, base/implementation commits, PR, changed paths, contract versions, actual tests and results, independent review, device checks, limitations and next task. Retain the record. No self-approval. No runtime AI, no invented implementation/test results. Reference e5afb89eabec80b6b479aec12b194b96b23bf75d, PR #131. Read ../../docs/OWNER_DECISIONS.md, ../../docs/AGENT_COORDINATION.md, ../../docs/GAMEPLAY.md and ../NARRATION_HANDOFF.md.

## Native phone preview increment — 2026-11-30

- Base: #131 at `24cffcc46f709c108b3e4ec9b093a7cf2c75789f`. Isolated implementation branch; no peer branch overwritten. Implementation commit `8ea548a205b7b42b16bf143c4bc561523e3a2661`.
- `mobile/index.js`: native phone shortcut and presentation overlay, keeps the story list mounted and hides background interactions/accessibility while open, routes Android hardware Back within phone, resets to story on Menu. No change to Continue, world gateway, saves, NPC state or clock. Actual device preservation of scroll/choice needs verification.
- `mobile/PhonePanel.js`: native phone home, eight app entries, existing `CharacterStatus` component (actual provided fields only), current location/date from existing public session view, explicit unavailable pages for Whisper/Threadline/StreetHop/Dayframe/Pulsewire/Chronicle. Maps is location text only, not a rendered geographic map. No fabricated contacts, news, deadlines, messages or ride availability.
- `mobile/phone_navigation.mjs` and `mobile/check_phone_navigation.mjs`: deterministic route transitions and minimal public date/location projection; 16/16 tests passed in JS isolate and Node v22.16.0. Executed `node --test check_phone_navigation.mjs` in a local directory containing exact fetched/reproduced files, checked against Git blobs `f79aaa8855d82db7199d5f8aa7c56d0fbfbf4bd6` and `2aaf30380f9dc84e6edcb7ba7870770c8e3df674`. Four implementation file readbacks matched written bytes. No native Expo bundle, APK, React component/device test or integration test executed in this increment.
- Preview visual decisions: existing violet/amber palette, three-column app grid, provisional text glyphs, full overlay. Device availability/ownership/age and combat context are not supplied by B2 view; direct-status fallback route is implemented and unit-tested but not yet wired to a real combat/unavailable-device condition. Status unknowns remain unknown. No calling, free-text messaging, new mechanics or paid dependencies added.
- Next: independent review of current changes (04 UI, 01 world/map, 02 NPC), Android bundle and device test; wire reviewed read-only Maps projection and geometry integration, then real scoped contact/message views with prepared Send once, followed by rides, calendar, news and journal. Do not activate unsupported actions or merge before review. Map registration remains candidate geometry. No new APK or actual save modified by this work.

## Independent review and bundle verification — 2026-12-01

- Independent reviewer `phone_review` accepted the read-only preview diff
  `24cffcc46f709c108b3e4ec9b093a7cf2c75789f..43ce915eb5db09a2d649c045ae094c1415ff0ec0`.
  Inspected story mount/selection preservation, background touch/accessibility
  suppression, Back navigation, public date/location projection and existing
  Status reuse. No blocking defect found within this bounded scope.
- Executed on Node v24.22.3: phone/preferences/character-draft tests **22/22**,
  including **16 phone navigation tests**. The receiving branch
  `work/godseed-documented-tasks-20261201` also passed the native baseline suite
  **43/43** and `npm run bundle:android` (634 modules). Expo dependency check
  passed. Dependencies are reproducibly recorded in `package-lock.json`.
- Review and bundle gates for this preview increment are satisfied; the task
  remains **PARTIAL**. Direct Status fallback has no combat/device-context
  caller. Native scroll preservation, screen-reader focus and physical-device
  checks remain unverified. The read-only review does not approve future map,
  communication, quest or world-action contracts.
- No APK assembled or device test performed in this checkpoint. Next: connect
  reviewed scoped domain projections/actions and verify the real fallback when
  combat/device availability exists. Preserve the separate reading-flow work.

## Readiness and regression refinement — 2026-11-30

- PR #132 branch `work/godseed-phone-preview-20261130`; verified pre-change HEAD `43ce915eb5db09a2d649c045ae094c1415ff0ec0`. Implementation HEAD `c3173fa0604c0535dae344491507dae1c025fbdf`. No world, save, app entrypoint, workflow or other-agent branch changes in this cycle.
- Explicit readiness labels now distinguish Status (available), Maps (location only), and six disconnected apps; unknown readiness fails closed. Status overlay now declares the same modal accessibility property as other phone pages. Actual Android accessibility and layout remain unverified. This is a presentation refinement, not new domain functionality.
- Ran Node v22.16.0 `node --test check_phone_navigation.mjs`: original 16/16 passed, expanded 18/18 passed; exact original and modified Git blob hashes matched local source. Modified blobs: navigation `bb34ace4ab45b7d754d62632094c0ef17bdd6335`, checks `aa30371a20688abc15fa2cd2319b758e62913a68`, panel `763d40c3c8f113790434dea980524d03998b67a3`. TypeScript JSX transpilation succeeded for exact modified panel (syntax only, not React Native runtime). No native bundle, APK, device or real gateway integration test run. Local git access failed DNS; connector source reads/writes succeeded.
- Independent review on #132 was empty at inspection. Existing native workflow only triggers on its integration branch and does not include phone checks. Request designated workflow editor add phone checks to normal native verification after review; do not trigger extra paid CI or bypass branch protection. No merge.
- Next dependency: consume a reviewed player-scoped stable location ID and registered map geometry; never infer a map pin from the location display label or unreviewed image coordinates. Then connect scoped contact/messages, schedule, news and journal projections. Device/combat context is absent; direct-status route is not wired to those conditions. Check phone opening while an already-submitted action is resolving in native acceptance; no claim that underlying in-flight resolution is paused by opening the UI.

## Merged-head review — 2026-12-01

PR #202 incorporates phone parent `152413cc628f379963a030efd206159e67d74c52`.
Independent reviewer `committed_narrative_review` accepted merged implementation
`b9c5c8f73f8f87fb8de7d6c99a2155c4bea680e9`: readiness labels and modal Status
metadata preserve UI/simulation boundaries; both prior records remain intact.
Independent renderer/SQLite/phone checks **34/34**; combined suite **87/87**;
Android export **635 modules** passed. This supersedes earlier pending code-review
wording for the read-only preview only. APK/device and live domain actions remain
outside this acceptance.
