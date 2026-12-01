# GS-UI-003 — Narrative reading flow and choice presentation

**Status: PARTIAL — passage-start scrolling implemented; nondecision continuation and device acceptance pending.** Owner discussion 2026-11-30. Documentation only; separate implementation session. Native preview PR #131, inspected baseline fc9bddbda4c009fe260a59bdadf82d58f6c65ebe. Suggested lead: 04 narrative/player experience; coordinate 01 for prepared actions and receipts. Read ../../docs/INTERFACE.md, ../../docs/GAMEPLAY.md, ../../docs/AGENT_COORDINATION.md, ../NARRATION_HANDOFF.md and STORY_PROGRESSION.md.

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

## Implementation checkpoint — 2026-11-30

- Branch `work/godseed-reading-flow-20261130`; base #132 `43ce915eb5db09a2d649c045ae094c1415ff0ec0`. Implementation `db165d701da439e469cd8a4f75c28ae6a2ac2e0c`, React render-order hardening `d78672e70300a943cb06feb9eff038ee7ff95f70`.
- `mobile/index.js`: removes unconditional scrollToEnd, queues an anchor only after a confirmed append/recovered receipt and the new list renders. Uses first new passage's stable key and scrollToIndex viewPosition 0, keeps virtualized list and footer space. Manual drag, new action, phone navigation and menu cancel pending requests; initial history load, unchanged history and settings do not request scroll. Preserves palette, phone, choice design, current Continue and gateway. No mutation of game state or new actions.
- `mobile/reading_anchor.mjs` and `mobile/check_reading_anchor.mjs`: pure presentation helper, one approximate approach to unmeasured cell and at most three exact attempts; no timer loop. Local Node v22.16.0 command `node --test check_reading_anchor.mjs`: **6/6 PASS**; exact repository readback blob hashes e84a7c982810cfc1e91ee16126eacd838010a9f7 / 0795c5e52c45ef67d84e1ccc44f5a05e0c0fe96f match native-tested files. Tests use fake list API, not React Native renderer or physical device. Render-order change affects UI only, not tested helper blobs.
- Decision: use immediate nonanimated alignment for predictable reading and reduced-motion compatibility; temporary full viewport footer minimum to allow last passage start alignment. Device layout may require tuning. If a cell cannot be measured after three attempts, leave reader at current position rather than loop. No claim of pixel-accurate scroll, device performance, or overlay scroll restoration. No new APK/bundle or full native suite executed. Independent 04 review pending.
- Remaining: authored Continue-only passage contract (do not simulate it with fake WAIT or a hidden option); native short/long passage, manual scroll, font changes, phone return and Galaxy A54 tests. Integrator should include this test in existing native workflow after review. Keep this task PARTIAL until remaining acceptance is met. No changes to main/peer branches or actual saves.
