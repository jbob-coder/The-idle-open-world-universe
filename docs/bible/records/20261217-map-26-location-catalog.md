# GODSEED — Catálogo de 26 lugares (2026-12-17 AST)

- Task/permit ID: 20261217-map-26-location-catalog
- Permit: ACTIVE; owner speech, 2026-12-17 AST, clarified the 26 existing locations, requested descriptions and a readable table for the dashboard. No authorization to add locations, change the graph, alter NPCs, clock, gameplay, UI or saves.
- Opening phrase: GODSEED. Leer, ejecutar, verificar y documentar. / GODSEED. Leer, ejecutar, verificar y documentar. / GODSEED. Leer, ejecutar, verificar y documentar.
- Repository: jbob-coder/The-idle-open-world-universe; main d870121cccc2e12896d75009eb9f809fec8bd2d5; documentation branch docs/godseed-map-26-location-catalog-20261217; source candidate #330 6d436be68865b022c0de3c256e262711e76afb4f (draft, review only).
- Primary scope: [Clock/travel map](../01-clock-travel.md), descriptive world catalog, not runtime integration.
- Writable paths: docs/bible/map-location-catalog.md; docs/bible/01-clock-travel.md (catalog navigation only); this task record. No additional collaborating write scopes. Read-only: [NPCs and world](../02-world-events-npcs.md), [presentation](../07-narrative-interface.md), route design JSON, WORLD.md, LOCAL_LIFE.md, tests. No changes to game data, code, location IDs/home assignments, APK, saves, branches #329/#330, or admin setting.
- Acceptance: all 26 existing location IDs exactly once; exact English source names, Spanish descriptions drawn from sources, direct links and cumulative authored design distance from B2; distinguish unresolved access, reference household from live presence, and fixed time still pending. Verify graph, no invented connections or approved new facts. Record source pins and real test results. Dashboard presentation: human-readable Markdown table (not a new runtime dashboard).
- [Area permits](../owner-area-permits.md); [active integration hold](../09-delivery-qa.md).

## Owner scope amendment — 2026-12-17 AST
- Owner explicitly expanded scope: “Quiero que crees otros 26 lugares.” Subsequent speech mentions six; interpret as the six existing local functional groupings in WORLD.md (residential building, residential street, town center, inland neighborhood, coastal corridor, waterfront). Clarification may be needed if the owner meant a different six; do not claim the 12-area visual-registration candidate is six areas. This is a reversible design proposal using the existing six groupings.
- New authorized output: 26 original descriptions + 26 new location design rows, stable new IDs LOC-0027–LOC-0052 and proposed adjacency RTE-0026–RTE-0051, no alteration of old IDs/routes. Source geometry is legacy review-only, and the approved-image migration candidate has 12 proposed visual areas; do not invent map pixels, fixed distances or route times for new places before actual registration/calibration or approval. No runtime changes or unrelated systems. Revised writable scope: catalog Markdown, separate review-only expansion JSON under docs/bible/map/, map Bible card, task record. No source data or APK/saves edited.

## Checkpoint — design catalog completed

- Result: 26 existing location descriptions and 26 new proposed places across the six legacy functional groups; 52 rows in [catalog](../map-location-catalog.md), review-only structured additions in [map JSON](../map/location-expansion-52.review.json). Original graph remains unchanged. New 26 routes unresolved with distance/time/pixel null; no actual new runtime map entry.
- Verification at candidate 6d436be68865b022c0de3c256e262711e76afb4f: copied the exact fetched route data, WORLD.md, local route compiler and checker into isolated temporary directory; Node v24.24.0, `node tools/check_local_route_design.mjs`, exit 0; 10/10 passed (exact source topology/names; seven B2 distances/reverse; 50 legs/unresolved access; stairs/vehicles; no residence permission; unknown routes; duplicate/disconnected rejection; invalid modes/distances/access; malformed fields; immutable graph). No new runtime or APK test.
- Eight independent structural assertions on combined DESIGN metadata executed by generation script, 8/8 passed:
  - PASS original 26 location records, 25 route records unchanged by append-only proposal
  - PASS exactly 52 unique location IDs and 51 unique route IDs
  - PASS no duplicate undirected route pairs
  - PASS all proposal endpoints resolve and all 52 anchors graph-reachable from B2
  - PASS 26 proposed route endpoints, unknown metrics and unresolved access
  - PASS 26 new locations with descriptions, no map pins/area assignment or access inferred
  - PASS all six legacy functional groups represented
  - PASS exact historic name, 26 existing location descriptions and distances
- Sources: actual pinned [WORLD](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/WORLD.md) and [LOCAL_LIFE](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/LOCAL_LIFE.md); [approved image migration direction](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/tasks/COASTAL_MAP_OWNER_APPROVAL.md), [candidate registration](https://github.com/jbob-coder/The-idle-open-world-universe/blob/7bd04335e4de5b7853f1280f63d18891df889cdc/mobile/tasks/coastal_image_registration_v2.json). No new image pins, no physical-scale assumptions; the 12 visual area IDs remain distinct from six functional groupings.
- Actual paths: this record; docs/bible/map-location-catalog.md; docs/bible/map/location-expansion-52.review.json; navigation link in docs/bible/01-clock-travel.md. No unrelated area touched. No game code, source world JSON, NPC data or APK changed; existing hold stays active.
- Permit status: ACTIVE for document review/readback; owner may close. Next: independent documentation/design review, present owner table; future placement, access, time and gameplay adoption require separately authorized work and integration conditions.

## Owner closure — 2026-12-17 AST
- Permit: CLOSED at the owner's explicit instruction (voice transcript: “Mapa se cierra, bregamos por la Biblia”). Do not assign travel durations, add or revise locations/routes, alter map data, or merge this candidate under the closed permit. No deletion or rollback of prior work. The owner can reopen it later with specific authorization.
- Previous independent design review PASS at exact prior head 5137e8b050a197703ff458cb726d5ae80b3d4f71: verified 52 anchors/51 logical links, source correspondence, 19 relative links, no unsupported access/time/distance/pin assertions. This closure is a record-only change, not a new functional map generation or claim of technical re-review.
- Preserve draft PR #334 and original/proposed map catalog for later review; no active game integration. New active scope is story documentation in the Bible, with map read-only only if strictly relevant.
