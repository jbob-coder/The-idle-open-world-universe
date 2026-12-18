# GS-UI-003 — Narrative reading flow and choice presentation

**Status: PARTIAL — GS-UI-003 first-new-passage anchor candidate.** Owner discussion 2026-11-30. Documentation only; separate implementation session. Native preview PR #131, inspected baseline fc9bddbda4c009fe260a59bdadf82d58f6c65ebe. Suggested lead: 04 narrative/player experience; coordinate 01 for prepared actions and receipts. Read ../../docs/INTERFACE.md, ../../docs/GAMEPLAY.md, ../../docs/AGENT_COORDINATION.md, ../NARRATION_HANDOFF.md and STORY_PROGRESSION.md.

## Owner-confirmed direction

- Keep the existing Godseed design and palette, not the white presentation-card concept. Retain current native theme tokens, dark charcoal, violet selection and muted amber Continue; do not recolor the game to match generated imagery.
- Keep the existing choice-control design. In particular, do NOT introduce the arrows/chevrons in the latest generated mockup, replace existing markers, or copy its borders, fonts, layout or sample story verbatim. Images are non-authoritative visual exploration, not assets or pixel-perfect specifications.
- Remove the generic "What do you do?" prompt from ordinary narrative choices. Do not remove genuine contextual questions spoken by characters or required confirmations.
- Present choices as natural, concise actions or dialogue in context, without a questionnaire feel. Display choices only when meaningful player input is required. When the next passage is predetermined, Continue alone advances it; never auto-select a meaningful action or fabricate a dummy choice.
- Selecting an option stages it; Continue confirms it once. The player can switch selections before confirming. Preserve prior decision to omit Clear selection and predicted durations. No reading, scrolling, opening status/phone or selecting alone advances fictional time.
- After Continue, append new narrative below prior history; automatically bring the beginning of the new passage into view, not the end of all content. Preserve earlier passages for scrollback. Do not leave the reader stranded at the old passage or skip the opening lines of new text.
- Preserve existing header, status bubble and phone placement immediately beside it on the left (GS-PHONE-001), menu and reading settings. Keep the header stable and restore the reading position and staged selection after opening/closing overlays. Do not change unrelated UI or title/menu design.

## Proposed implementation details (delegated; not new owner visual approvals)

Use stable passage IDs and layout measurements after the confirmed result is rendered. Anchor the start of the new passage below the fixed header; avoid repeated scroll-to-end on content-size changes. Provide enough trailing scroll space for short passages to align correctly. Cancel or supersede stale scroll requests on new navigation; honor user-initiated scrollback and reduced-motion preferences. Maintain the existing choice appearance and accessible touch targets. Avoid artificial scrolling delays; exact animation, spacing and font defaults remain subject to native-device review. Preserve existing user-adjustable text size and alignment rather than forcing the mockup typography. A fixed Continue region is a candidate layout detail, not permission to redesign the existing control.

```text
Read passage (clock paused)
  |
  +-- Meaningful decision? -- yes --> Select / change existing choice
  |                                      |
  +-- no: authored continuation --------+
                                         |
                                      Continue
                                         |
                            Validated result / receipt
                                         |
                           Append passage once; layout
                                         |
                           Scroll to NEW passage start
                                         |
                                Read (clock paused)
```

A presentation-only continuation must not create a fake world effect. A real action uses the authoritative gateway and elapsed time; if continuation semantics are unsupported, coordinate the contract rather than invent a client-side action. Failure/stale result must not append fabricated prose, duplicate effects or move the reader as if successful.

## Acceptance checks (NOT RUN)

1. Existing palette, markers, header and controls preserved; no chevrons, generic prompt, new cards or generated assets.
2. Decision passage offers real prepared options; select/switch does not mutate time/state; Continue submits exactly once; no selection cannot silently commit.
3. Nondecision passage shows Continue alone and advances the authored narrative; no fake choice or clock effect.
4. Short and long new passages start in view after layout; repeated Continue does not leave reader behind or jump to the end; history remains accessible.
5. Manual scroll, font/alignment changes, long histories, screen resize and reduced motion do not cause unrelated auto-jumps.
6. Phone/status return preserves exact reading position and staged choice; failed/duplicate/stale submissions do not append twice or scroll incorrectly.
7. Verify affected core/native suites and real Galaxy A54 reading/scroll behavior using the existing test fixture; record exact HEAD, commands, results and independent review. No real save alteration.

## Handoff

No gameplay code, image assets, palette tokens or release gates changed by this document. Implementation and actual device testing are pending. The owner rejected copying the generated mockup wholesale. Treat this written requirement and existing approved interface sources as authoritative.

## Implementation increment — 2026-11-30
- Base #132 `43ce915eb5db09a2d649c045ae094c1415ff0ec0`, isolated `work/godseed-ui003-reading-anchor`; reservation #108 comment 7297238561.
- Replaced unconditional scroll-to-end with an append-only stable-key anchor to the first new committed passage, viewport-height footer space, bounded virtualized-cell retry and manual/overlay/menu cancellation. Existing controls, palette and latest single-phone placement retained. No new world actions or time semantics.
- Six portable presentation-policy tests pass in V8 test adapter and native Node v22.16.0 (`node --test check_reading_anchor.mjs`, 6/6 TAP, zero failures, exact source/test Git blobs f069b7bb83716a064be2104a91ab478c9fe00da2 and 2b797e423dd9ad4572ec39685e6833c62c09777d); native React layout, Expo bundle, and physical A54 scroll/reflow/overlay verification not run. Exact source readback required. Nondecision authored continuation remains BLOCKED on reviewed narrative continuation contract; no fake choice or clock effect. Independent 04 review required. Do not mark COMPLETE.
