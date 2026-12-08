# UI-03 approved screens — isolated review candidate

Base: e4bb2d2315df8fa15a712e6234d0a6099229aefb, latest successful isolated title/press APK review run 47763832389. Expo 54.0.34 / RN 0.81.5. Review branch only; not an approved shared host or a production release.

## Scope and critique
The previous app still rendered the legacy monolithic CharacterStatus, including age-derived starting values and obsolete combat/superhuman categories. The actual gateway at the pinned revision returns own_status: {}. An attractive screenshot cannot supply real health, stats, allocation, injury, level or ability state. This change replaces the routed Status surface, not the world authority. It adds Status home, Character and Attributes as native review layouts with all 28 canonical labels, true unknown states, local tabs/expansion, and origin-aware navigation. Other five detail layouts remain unapproved and use marked read-only interim views, preserving previously exposed activity/practice, creation choices and credit records without claiming gameplay progression. Legacy creation/store remains unchanged (still age-bearing on this APK branch). No allocation, training, ability, world-time, save, combat or health mechanics invented.

## Visual authority
Owner-approved Status home PNG SHA256 706c85d669fdc1f4bbf70eff5b3c88e64d5515aae291246eace5f8888b05ae99; Character 6d87b8ce021231ce5dfe3e8be2580900660e5d64be8937b710b025a1c0db35c3; Attributes 3d94568dc123af8734d70940adbf05780075ae1c021718ffa5be6ec33141a408. Exact references were locally hash-verified. Reuse cropped home icons in status-icons-review.webp, SHA256 34f4f942173ac6e88628e0f3d2f2d48d9e97ff3fb04ba57dac830d4390a54cd2, 128×96, 10 tiles of 32×32; resized/WebP encoded, not exact original pixels. Layout tokens are native approximations, not a claim of pixel parity. No painted dynamic values or full-screen mockup background. One vertical scroll with native 48dp buttons. Pending native visual comparison, source-to-APK verification and Galaxy A54 acceptance. Return restores phone or story caller; Android Back detail returns to Status home. Existing story component remains mounted. Scroll-restoration behavior requires Android verification.

## Verification
22/22 V8 source-function and integration-anchor checks executed before commit. Native Node test file mobile/check_approved_status.mjs added, not yet executed in Node at this checkpoint. Existing native gate must remain intact. No APK publication until all applicable actual device/emulator, visual and functional checks and peer review pass. Review-branch change only.

## Next
Run exact-source Node tests and build a disposable review APK using existing gate; verify actual status screens/controls and compare against owner images. Adopt scoped status authority from 01/03/04 before enabling values or allocation. Do not merge into the old host, replace user saves or generate unapproved screens.
