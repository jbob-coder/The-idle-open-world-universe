# GODSEED — Scoped action catalog clarification
Owner clarification, December 10, 2026 (Puerto Rico).

This supersedes the mandatory intention -> target -> variant -> confirmation interpretation in ACTION_INTENT_SELECTION.md where inconsistent. The owner rejected that prototype, not the approved open-action layout.

Preserve OPEN_ACTION_INTERFACE_DECISION.md: full-width centered justified narrative, two contextual shortcuts, Other actions underneath, and compact controls. Other actions opens the existing separate catalog view with a top search/filter bar and dropdown or equivalent selectors. Add an explicit geographic scope selector: Current area / Other areas. The current location is always identified.

Current area: targets physically present and reachable within the current scene, with actions supported by the engine. Other areas: known destinations and supported remote interactions (e.g. phone); identify destination or target location and how the action reaches it. Do not allow a local physical action to target a distant object or NPC merely because it exists. Travel actions show destination, expected time and distance when known. Distinguish scene, building and district; scope derives from authoritative world state, not static labels. No global omniscient target list.

Selecting scope, search or an action family is nonmutating. Present explicit final actions and time before execution. Avoid imposing mandatory nested target menus or extra confirmation for every routine action. For ambiguous/serious actions, use specific choice and appropriate explicit confirmation to prevent unintended execution. The exact commit UX remains a design proposal pending owner review. Keep the full catalog discoverable and do not use scope as a class/alignment gate.

Acceptance: switching scope/filter/cancel consumes no game time; current targets never leak into the wrong area; distant physical interaction is denied unless a valid mechanic permits it; travel changes location only on a successful committed action; new local catalog refreshes from actual state. Preserve passive views, world authority, persistence, and no runtime AI. Artwork stays disabled. No code or APK change is implied. Prototype sample values are illustrative, not canon.
