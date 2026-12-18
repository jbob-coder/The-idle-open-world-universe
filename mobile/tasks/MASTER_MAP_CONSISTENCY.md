# GS-MAP-001 — Master geography and consistent map rendering

**Status: delegated architectural decision; PENDING IMPLEMENTATION and independent review.** 2026-11-30. Owner delegated the decision after discussing inconsistencies in generated maps. Documentation only. Baseline PR #131 at 21f3ba4a308affac0de2fcdd3c11e826e301eaa1; see [WORLD.md](../../docs/WORLD.md), [AGENT_COORDINATION.md](../../docs/AGENT_COORDINATION.md), [GS-PHONE-001](SMARTPHONE_AND_COMMUNICATION.md). Domain 01 owns geography and routes; domain 04 consumes scoped map projections; domain 02 supplies dynamic conditions. Do not change other branches or active saves.

## Required standard for future map expansion

1. One versioned, editable authoritative geography dataset. Preserve stable IDs, coordinate frames, units, parent relationships and explicit route endpoints. Existing WORLD.md baseline is 26 anchors and 25 links; the 180 × 65 km island envelope is not a shoreline or land area. Preserve B2 local origin, elevation and regional anchor. Do not promote draft imagery to canon.
2. Progressive expansion, not exhaustive world geometry. Establish minimum terrain, coastline, road alignment and building footprints only where required for a coherent visual map or gameplay. Unknown features stay unknown; do not invent them during rendering. Use shared boundary/road IDs and explicit transforms between local, regional and world scales. Preserve original routes and coordinates when adding features; corrections require versioned change record, dependency review and compatible save migration if affected.
3. Separate static geography from dynamic world state and player knowledge. Closures, construction, destruction and access changes are explicit time/versioned simulation effects, not silent base-map edits. A visual map must not expose unknown private interiors, NPC positions or undiscovered facts. Do not imply that all characters start in B2.
4. Deterministic visual rendering from the same authoritative data at every scale. Use a reusable vector style system, fixed coordinate transformations, appropriate scale-dependent detail and stable symbols/labels. Preserve Godseed's visual identity while evaluating legibility and aesthetic quality on mobile. Artistic references or generated decorative textures may support style only; never use generated images as the source of topology, placement, distances or names. Artwork and in-game phone-map availability remain separate pending decisions.
5. Validate before accepting each geography revision and before releasing rendered maps. Fail closed on invalid changes; keep last valid revision. No promise of perfect consistency without implementation and evidence.

## Validation and acceptance (NOT RUN)

- Unique IDs, finite coordinates and declared units, valid parent containment without cycles, no duplicate conflicting anchors/routes, endpoints exist and route access/direction is explicit.
- Where geometry is established: valid non-self-intersecting polygons, peer-area non-overlap except explicitly modeled shared features or vertical layers, valid road junctions, land/water and bridge/tunnel exceptions, route path length consistent with declared distance and tolerance. Unknown geometry is marked unverified, not silently passed.
- Compare old/new versions: reject unintended movement, deletion, renumbering, route changes and coordinate-frame changes; preserve shared boundaries and cross-region links. Require reviewed migration when necessary.
- Generate local and regional views from the same revision; compare common anchors and route IDs, coordinate transforms, distances, orientation, and label placement. Same dataset/style/version must produce reproducible geometry; visual regression checks and human review cover legibility and attractiveness, including small screens.
- Verify navigation and actual travel time use authoritative routes, not visual shortcuts. Player-visible map respects discovery and access; dynamic changes remain consistent across map, narrative and saves. Test offline use and physical A54 performance if a player-facing map is approved.
- Preserve existing text-first gameplay, minimal scene descriptions and independent NPC simulation. No runtime image generation needed.

## Execution sequence

Existing location/route data
  → validate and version geography
  → add minimal required spatial geometry
  → validate changes and coordinate transforms
  → render consistent editable vector views
  → automated checks + independent visual review
  → accept revision or retain last valid map

First implementation increment: inspect actual world registry and schema in domain 01, reconcile with WORLD.md, select a bounded B2 settlement fixture, implement baseline/version validator and deterministic renderer from that data. Do not replace a working route system or create a parallel simulation authority. Agree geometry tolerances and renderer/style through peer review; design the coastline and footprints separately without shifting established anchors. Publish evidence and dependencies to tracker. No source code, generated maps, assets or tests changed by this handoff.

## B2 text-only discovery increment — 2026-11-30

PARTIAL candidate on #167 fb8b0f8ceba680a423320748123fd5fba6c75d1b, reservation #108 7298667040. Use one existing scoped traversal projection for Chronicle and map; preserve public journal shape. Stable IDs only for visited anchors and completed routes, current in-transit distance and actual available movement labels. No undiscovered anchor registry, coordinates, route access assumption, new navigation action, save field or clock mutation. Phone Maps now displays text-only discovered route history; current-location-only fallback if projection unavailable. Tests cover actual legacy/clock gateway, return/reopen, staged selection and blocked or inconsistent frame. Native workflow inventory extended, trigger unchanged. This is not the authoritative geographic dataset, geometric renderer, dynamic event layer or approved coastal map. Independent 01/04 review, native/device tests pending. APK currently building earlier #165 source; this increment is not included.

Exact source `739f096a16a386f17af3b5c08eb36c215262b412`: 29/29 V8 adapter groups passed (4 actual discovery map gateway/session, 5 Chronicle, 20 phone navigation). Both legacy and clock travel/return, exact reopen, no writes on staged selection, visited-only anchors and private-state exclusion checked. Adapter substitutes test/assert and fixture file loading; no native UI or complete suite claimed for this increment. Initial connector call cap interrupted commit creation after branch creation; verified base unchanged and recovered without overwriting history.
