# Text-only skeleton — character creation safety and screen review

2026-12-10 AST. #108 reservation 7609033515. Exact #325 base ed5fa6a7fa329e0f595f70710268d1829ffedbc7. Adopt existing panel correction 66bae6495820a270b0e5e9249c4b374374a66b64 (blob 6113f9a14248c44e2e26c7bf06838d648d613bdb), not new architecture. Original panel 3274245d2a15be3d9715b344043630c831baf751; existing runner 2f386f9e6c4abf91eecb59402af0a5e1cd9d972f already present in #325. The correction was previously released in #108 7470190225 and omitted from current skeleton; recover its exact source rather than rewrite. Scope only CharacterPanels.js and this evidence. No artwork changes, gameplay changes, host changes or release claim.

## Screen diagram — input/output boundary
```
GODSEED / Character creation
  Current stage + text instructions  [OUTPUT]
  Current values / available points  [OUTPUT]
  Editable field / selection options [INPUT]
  Selected choice / validation note  [OUTPUT]
  Continue / Back                    [INPUT]
  Review -> Submit                   [INPUT]
  During pending: freeze all draft, navigation and submission inputs
  Error: retain draft, show reason; no auto retry/reset
```
One vertical scroll owner. Preserve age-free active flow; legacy generic panel unchanged except prior exact guards. Do not add decorative art, icons or animation. Existing stage-progress indicators are functional state, not artwork. Alternatives: combine all fields in one long form (rejected for now; preserves fewer existing step validations), remove input lock (rejected; profile can diverge during async submission), adopt released guard (chosen). No visual layout changes necessary for this safety gate.

## Broader static screen inventory at exact #325
| Surface | Input / output arrangement and review |
| --- | --- |
| Main menu | Four primary actions, text/outlined slot; peer review/build pending. |
| Character creation | Input fields and step navigation in one scroll; missing busy guard recovered here. |
| Settings / saved characters / test worlds | One scroll per page; saved state separate from navigation. Settings-to-saves Back currently leads to menu; navigation consistency needs owner/editor review, not edited here. |
| Introduction | Text and Continue inside one scroll, menu toolbar. |
| Story / history | Latest outcome plus authoritative actions in one list; separate history. Current location above outcome. Modal suppresses underlying touch/accessibility. |
| Status | Own read-only facts, page navigation; numbered placeholder icons need explicit text labels on controls; existing status/asset-quarantine editor owns paths. |
| Phone / maps | Text location/route history, phone actions; one parent scroll, peer quarantine owns remaining asset scope. |
| Dayframe | Separate peer reservation and checkpoint 7609019933; do not duplicate. |
| Retained/blocked storage | Explicit unavailable/retry text; small-screen accessibility and scroll not executed. |
This is source inspection, not complete screen render or accessibility audit. Do not imply installed-device proof. No approval to restore artwork even if tests pass.

## Verification
Actual existing test body executed in V8 with import/fs/test/assert adapters; injected draft setters exactly as runner defines. Baseline 0/7; recovered 7/7, 33 assertion calls. No React render, native Node, Expo, Android, actual database or device verification. Exact runner: node --test mobile/check_creation_panel_busy.mjs. No APK build dispatch. Current build of #325 remains pinned to older exact head; don't modify it or promote it as integrated. Existing test remains byte identical.

## Self-instruction
Read current #108, #297, #325 and owner decision 73a5cf49 before selecting work. Artwork remains disabled indefinitely; tests never authorize restoration. Preserve original media, use only empty labeled outlined slots, no new decorative art. Prefer recovering previously reviewed functionality rather than rewriting. Respect file reservations and one authoritative source/build. Verify actual player choices, state, navigation and save/reopen. Next designated editor adopt exact panel blob, peer Dayframe and text quarantine on selected M3/50-core host; perform one integrated build and device acceptance. Revisit decision if evidence changes; preserve this rationale. Nonblocking layout polish deferred. Rollback via reviewed revert; no user save mutations.
