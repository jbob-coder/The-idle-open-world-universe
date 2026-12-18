# GS-MAP-002 — Dynamic map markers and deferred building interiors

Owner discussion and confirmation, 2026-11-30. Depends on GS-MAP-001 and the approved coastal map registration. Domain 01 owns stable geography and event projections; 04 owns the map UI; 02 contributes NPC and society events. Independent review and implementation pending.

## Current stage: stable geography and event markers
- Every registered area, building and road has an immutable unique ID and a persistent map anchor; preserve the existing location IDs and shared-building relationships during migration. Complete the inventory and validate geometry before production use.
- Permanent location pins and temporary event icons are separate display layers. The location remains stable when the icon changes.
- Each event has its own stable event ID, event type, target reference (area/building/road ID), active period/status, and optional verified position along the target geometry. Use the target's anchor when no finer position is established; do not invent a roadblock position.
- Icon selection is driven by event type. Examples: roadblock, traffic accident, crime, fire, construction, rift, mission. These are candidate marker types, not claims of implemented event systems.
- Multiple simultaneous events at a location remain distinct; group markers or allow selection rather than silently overwriting one. Expiry or resolution removes only the temporary icon. Actual closures/access changes must come from authoritative simulation effects, not from the icon.
- Map UI uses player-visible facts only; avoid revealing undiscovered events, private NPC information or restricted locations. Viewing and selecting a pin does not advance time. Use code-rendered icons pending separate final icon art approval.
- Acceptance: stable anchor across event changes; invalid target rejected; two simultaneous events remain distinct; resolution removes correct marker; unknown events hidden; save/reopen preserves authoritative active state; no unauthorized navigation or clock mutation.

## Later stage: GS-BLD-001 — Building interior visual references (DEFERRED)
Owner explicitly requested a later game-development stage for internal diagrams/blueprints for each building, based on its building type.
- Use reusable versioned blueprint templates by type (residential house, apartment building, store, school, clinic, office, warehouse, etc.; examples only).
- Each individual building ID links to its specific persistent blueprint instance. A template is not a claim that every building has the same interior. Adapt floor count, footprint, entrances, rooms, circulation, and permitted access to the actual registered building.
- Floors, rooms, doors, stairs and other relevant internal anchors receive stable IDs as defined. Connect exterior access points to interior navigation without changing the established exterior geometry arbitrarily.
- Derive the internal visual map, narrative descriptions and traversable connections from the same instance data. Persist material changes and keep discovery/access rules separate from the full internal design.
- Develop progressively after the exterior map, building registry, navigation and dynamic map markers have been implemented and independently reviewed. Do not generate exhaustive interiors in the current stage. Final interior art, UI, detailed schemas and template catalog remain pending.

No gameplay, assets, saves or APK changed by this documentation. No new runtime tests executed.