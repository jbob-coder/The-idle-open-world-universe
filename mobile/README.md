# Godseed native preview — development only

**Pending phone and quest handoffs:** [GS-PHONE-001 — smartphone and communication](tasks/SMARTPHONE_AND_COMMUNICATION.md); [GS-QUEST-001 — chapter journal and quests](tasks/CHAPTERS_AND_QUEST_JOURNAL.md). Separate implementation sessions; portrait artwork remains undecided.

**Undecided UI proposal:** [GS-UI-002 — generated image assets](tasks/UI_IMAGE_ASSETS_PROPOSAL.md). Pending owner design decision; not authorized for implementation or a change to text-only gameplay.

**Pending owner-design handoffs:** [GS-STORY-001 — opening and story progression](tasks/STORY_PROGRESSION.md); [GS-ALIGN-001 — alignment and NPC perception](tasks/ALIGNMENT_PERCEPTION.md). Separate implementation sessions only.

**Pending delegated task:** [GS-NARR-001 — narration implementation](tasks/NARRATION_IMPLEMENTATION.md). Documentation only; a separate agent/session must implement and verify it.

**Agent entry point for narration:** [Narration implementation and verification](NARRATION_HANDOFF.md). Follow this guide when extending story presentation; preserve the authoritative simulation and scoped receipts.

Base: PR #127 @ 40134c01d0f024ef74ea33436a4f225ad3ec8a2b. Design sources: docs/INTERFACE.md, docs/CHARACTER_CREATION.md, docs/GAMEPLAY.md, docs/PROTOTYPE_PLATFORM.md.

The native shell uses the documented violet/amber title and centered menu direction; static fragments are a first pass, not final motion/geometry. The game view is text-only and uses actual gateway choices, committed receipt text and time/location. No fake health or money. New Game enters a clearly labeled engineering fixture; Continue resumes only the current process. Saved Characters/Settings and character creation are not implemented. Memory-only; closing the app loses the fixture. No SQLite replacement, production authority, real NPC roster, or release claim.

From repository root, with Node 22 and Android SDK/JDK configured:
- npm install --no-audit --no-fund
- npm run test:player
- npm run bundle:android
- npm run android

Expo SDK 54 / React Native 0.81 chosen provisionally for the first smoke pass; verify dependencies and generate a lockfile before reproducible builds. No cloud service needed. Android SDK/ADB were unavailable in the authoring environment; APK installation and physical A54 acceptance NOT RUN. No automated force-stop.

Next: resolve #128/#129 and independently review current head; implement native SQLite adapter against the authoritative store contract, approved identity/background/mastery/alignment panels, animation/reduced-motion and actual UI-device parity. Gate production on real multi-day baseline and valid actor data.

## Standalone ARM64 test APK
The branch-specific GitHub Actions workflow uses a standard public-repository Linux runner and local Gradle, not a paid EAS build. It bundles the real JavaScript session, generates the Android project, assembles a release-mode preview signed with the template's development key, verifies package ID, signature, embedded JS and ARM64 library presence, and publishes an Actions artifact with APK, lockfile and SHA-256. No production signing credentials or real save files. The separate package ID com.godseed.preview avoids replacing the normal game. No installation or hardware proof until explicitly tested. Run the same script locally after npm install with JDK 17 and Android SDK configured: bash mobile/build-preview-apk.sh. Retain the generated lockfile for reproducibility; the branch does not yet pin transitive packages. Test-only distribution, not a store release.

## First owner device feedback (2026-11-30)
Owner reports the first standalone test APK opens, buttons work and game time advances, and considers the test APK successful. This is owner-reported basic smoke evidence, not full device QA or performance measurement. Owner requests no predicted time duration in choice labels, no Clear selection button; choose either available action, optionally switch to another, then Continue. Preserve actual clock and committed outcomes; no change to durations or engine. Internal cancel/recovery API remains available for safe navigation. The initial APK on Google Drive remains the original baseline; the revised build needs separate verification.

## Title/menu motion — owner refinement 2026-11-30
Multilingual fragments drift gently upward and sideways, fading in and out in five staggered layers. No bounce, fake loading delay, extra button, or gameplay-clock effect. Native opacity/transform animation, static reduced-motion fallback, stop while inactive or outside title/menu. Device animation smoothness and visual parity require owner retest. Exact previous APK remains available.

## Character creation and full status preview
Native identity prompts (name, age 5–18, optional alias), expandable selected background/custom draft, independent six-point mastery allocation with left-side controls, alignment and review. Back preserves drafts. Developer B2 shortcut remains; creation drafts do not initialize the world or grant stats. Random background generation, final ability selection, age-aware world generation and persistence remain unimplemented. Three-dot panel now full scrollable, authoritative actor/date/location only, unknown stats explicitly unavailable, human/superhuman categories separate, no stamina/mana, conditional professional track omitted because fixture has no active player job. Return to story preserves mounted narrative list and staged choice. No fake attributes. Device testing required.

## Single durable B2 test world
Experimental native SQLite adapter, separate database godseed-b2-preview-v1.db in the app documents directory, explicit create/open, SHA-256 canonical bytes, sequential CAS and preserved receipt prefix. No auto reset or destructive recovery. Continue and Saved Characters resume only this test fixture, with fresh random command IDs across process sessions. New Game unavailable after first test save (no deletion or overwrite). No user identity grants, three-slot rewind, production save migration or non-rewindable judgement implementation. Unsubmitted choice is not persisted; committed passages restored from actual receipts. Node SQLite parity tests plus native bundle/build required; real close/reopen on Android pending. Snapshot remains full and bounded by B2 gateway, not segmented or production-ready.

## Local reading settings and typed status
Settings menu now persists story font size, left/justified alignment and menu-animation preference in the Expo SQLite key/value store, separate from world checkpoints. Restore defaults affects preferences only. System reduced motion takes priority. Player session forwards the already validated own_status subset; header and full status use real name, HP, clean/dirty Credits, intended alignment and background when supplied, otherwise show unknown. Zero is not unknown. B2 does not currently supply those character fields. No gameplay grants or new authority. Tests include corrupted settings, exact formatting and rejection of private fields. Device settings and visual checks pending.

## Persisted creation choices
New preview DB v2 stores a validated, checksummed creation profile in the same transaction as the initial world checkpoint; v1 DB remains readable and unchanged without profile. Identity, age, alias, background/custom draft, intended alignment and six allocation points survive reopen. Header uses selected name only as a preview label when no engine name exists; status distinguishes creation choices from current authoritative stats. No effect on B2 time, stats, relationships, abilities or world generation; developer shortcut creates a null profile. Corruption fails closed. Three new Node SQLite regressions; native build and device test required.

## Novel-style presentation v1
Bundled second-person opening and deterministic B2 movement/wait/arrival prose derived only from validated committed receipts and existing WORLD.md location descriptions. No engineering units in supported gameplay passages or transit header. Mechanics, fictional time, receipt bytes, and canonical diagnostic rendering unchanged. Unsupported future outcomes fall back to the validated original text rather than omit effects or invent facts. No new route permission, external model, actual world generation or new NPC behavior. Real gateway regression covers selection, committed movement, wait, arrival and identical reopen. Versioned preview renderer is not a production content migration system.
