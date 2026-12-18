# GS-UI-002 — Generated image assets: decision proposal

**Status: PENDING DESIGN DECISION — not approved for implementation.**
**Session scope:** document the possibility only. Do not generate, import, replace, purchase or implement assets under this task until the owner explicitly resolves the design and intended usage.
**Recorded:** 2026-11-30. Reference branch integration/godseed-native-preview-20261130, PR #131, baseline 3215a12f0715fb8cb0efb3b5ab92a171b90a29e1.

## Purpose and current constraints

Explore whether development-time image generation and subsequent editing/cropping could supply reusable UI image assets for Godseed. An image asset is a stored visual resource (for example a PNG icon), not the behavior of an interactive control. The current title/menu glyph field is a procedural animated text layer, not a static image or video asset. Retain its approved code-driven design unless the owner explicitly changes it.

The existing [owner decisions](../../docs/OWNER_DECISIONS.md) require a text-only gameplay experience without images, graphical world scenes or gameplay animation. This proposal does not override that rule. Even decorative images inside the gameplay interface require a scope decision; the proposed menu/title use also requires approval of the specific change. Preserve the approved [interface](../../docs/INTERFACE.md), narration-first layout, and no-runtime-AI policy.

## Options to decide

- A — Keep code-rendered text, vector shapes and icons only. Small, scalable, consistent and easy to theme.
- B — Allow generated decorative image assets for title/menu surfaces only; leave gameplay entirely text-based.
- C — Allow a narrowly specified set of decorative UI assets (such as icons, ability symbols, button textures or borders), including gameplay UI only if explicitly approved. Keep narrative, choices, status text and all interaction code-driven. No scene illustrations or graphical world by implication.

These are alternatives, not selected designs. Recommendation for discussion: start with A or B, compare on-device readability and cost, and expand only with owner approval.

## Proposed asset pipeline (conditional, not implemented)

1. Agree on permitted surfaces, visual style, asset inventory and visual reference; assign stable asset IDs.
2. Generate original artwork at development time, using permitted references; avoid copied IP, trademarks, and unnecessary personal data. Record source, generation/editing method and applicable usage terms.
3. Edit, crop or isolate the intended elements; remove unwanted backgrounds where appropriate. A sheet of icons may be split into separate files, but inspect each crop for clipping, stray pixels, consistent padding and legibility. Use actual alpha transparency rather than a painted checkerboard.
4. Choose file format by purpose: PNG for lossless transparent raster icons, WebP for suitable decorative backgrounds after compatibility/quality checks, and actual vector artwork for scale-independent simple shapes. A raster generation does not become a true vector merely by renaming the file. Define logical dimensions, density targets, safe insets and compression limits after device testing.
5. Organize approved exports under a proposed asset directory such as mobile/assets/ui/; keep an asset manifest with ID, file path, purpose, dimensions, format, version, provenance and review status. Keep bulky source files out of Git when appropriate; use approved storage and document source links. No new storage or paid service is authorized by this note.
6. Review art consistency with the violet/amber palette, contrast, small-screen readability and accessibility. Keep labels as real text. Keep native buttons, hit targets, focus, disabled states, responsive sizing and navigation implemented in code. Assets never determine gameplay outcomes.
7. If approved, bundle only the reviewed local exports, check missing/duplicate files, measured APK size and rendering/memory performance on the target Android device. Confirm offline operation, no runtime image generation/network dependency, reduced-motion behavior, and no regressions in gameplay and persistence. Provide fallback UI if an optional asset cannot load.

## Decision record (owner to resolve)

- Approved option / allowed screens:
- Asset categories and style:
- Whether any exception to text-only gameplay is intended:
- Asset size/quality budget and device verification:
- Storage and provenance policy:
- Implementation agent / branch / PR:
- Status: PENDING DESIGN DECISION.

After a decision, update this record with the actual approved boundaries and create or authorize a separate implementation task. The receiving agent must record exact changes, test results, limitations and independent review before marking implementation complete. Retain the decision and evidence rather than deleting them. No asset file, gameplay code, prototype, build or test is created or claimed by this documentation.
