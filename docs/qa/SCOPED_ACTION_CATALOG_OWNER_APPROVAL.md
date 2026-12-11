# GODSEED — Owner approval: scoped action catalog
Owner design session: December 10, 2026 (Puerto Rico).
Status: OWNER APPROVED — design baseline, not a release approval.

## Evidence
After reviewing the interactive area-based action catalog sample, the owner stated "Yes, approve" (session transcript 00:42:18–00:42:19) and explicitly requested repository documentation (00:42:27–00:42:31).

## Approved interface baseline
- Preserve the open-action interface, large centered reading column, substantial justified narrative paragraphs, compact action rows, and absence of decorative separators or redundant prompts.
- Main world view: current location and time, narrative, two context-sensitive shortcuts, then Other actions. Preserve the separate World, Inventory and Phone navigation. The demonstration Reset control is prototype-only and is not a production requirement.
- Other actions opens a separate catalog. Upper controls include Current area / Other areas scope selector, text search and action category dropdown. Display the scope relative to the actual current location.
- Current area exposes interactions with nearby, reachable NPCs and objects. Other areas exposes supported travel destinations and legitimate remote interactions, not arbitrary physical interaction with distant targets. The sample demonstrated travel; remote interactions remain a supported-design requirement, not a demonstrated implementation.
- Every executable action displays its expected time cost before commitment. Travel time must be grounded in route distance and applicable movement conditions when available. The sample's locations, distances, times, and outcomes are illustrative.
- Browsing, filtering, scope switching, opening passive views and backing out do not advance world time. Actual committed actions do. Keep action selection clear so the player knows what target and behavior will result; do not reinstate the rejected mandatory nested target-selection flow. Safeguards for consequential actions still require integration review.
- Maintain freedom to pursue supported gameplay domains, without arbitrary alignment or quest gates. Artwork stays disabled until the owner personally restores or explicitly authorizes it. No runtime AI.

## Decision precedence
This record confirms SCOPED_ACTION_CATALOG_CLARIFICATION.md and preserves OPEN_ACTION_INTERFACE_DECISION.md and PLAYER_FREEDOM_ACTION_WORLD_REQUIREMENTS.md. Where inconsistent, the scoped catalog clarification supersedes the mandatory nested selection interpretation in ACTION_INTENT_SELECTION.md. Keep earlier documents as historical records.

## Acceptance and handoff
Inspect the current skeleton branch and coordinate with its designated integrator before edits. Validate actual state-backed scope, travel, explicit action selection, single-commit time advancement, persistence/recovery, text scaling, navigation, and long-session usability on Android. Do not substitute prototype outcomes for implemented mechanics. Owner approved the design direction, not a merge, release, artwork restoration, or claim of passing tests.

This documentation-only change does not modify gameplay, start a build, or establish Android acceptance.
