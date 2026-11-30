# Godseed native preview — development only

Base: PR #127 @ 40134c01d0f024ef74ea33436a4f225ad3ec8a2b. Design sources: docs/INTERFACE.md, docs/CHARACTER_CREATION.md, docs/GAMEPLAY.md, docs/PROTOTYPE_PLATFORM.md.

The native shell uses the documented violet/amber title and centered menu direction; static fragments are a first pass, not final motion/geometry. The game view is text-only and uses actual gateway choices, committed receipt text and time/location. No fake health or money. New Game enters a clearly labeled engineering fixture; Continue resumes only the current process. Saved Characters/Settings and character creation are not implemented. Memory-only; closing the app loses the fixture. No SQLite replacement, production authority, real NPC roster, or release claim.

From repository root, with Node 22 and Android SDK/JDK configured:
- npm install --no-audit --no-fund
- npm run test:player
- npm run bundle:android
- npm run android

Expo SDK 54 / React Native 0.81 chosen provisionally for the first smoke pass; verify dependencies and generate a lockfile before reproducible builds. No cloud service needed. Android SDK/ADB were unavailable in the authoring environment; APK installation and physical A54 acceptance NOT RUN. No automated force-stop.

Next: resolve #128/#129 and independently review current head; implement native SQLite adapter against the authoritative store contract, approved identity/background/mastery/alignment panels, animation/reduced-motion and actual UI-device parity. Gate production on real multi-day baseline and valid actor data.
