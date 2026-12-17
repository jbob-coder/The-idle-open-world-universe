# Clock, calendar and travel

[Home](../GODSEED_BIBLE.md) · [Owner decision register](decisions.md) · [Task record template](record-template.md)

## Location catalog

[Owner dashboard table: 26 existing + 26 proposed places](map-location-catalog.md). Review-only descriptive expansion, preserves the existing graph; new location/route IDs, physical registration, access and travel durations are not active runtime.

## Rules

One shared fictional clock. Reading, selecting and real waiting do not advance it. Each admitted action has a declared duration and advances only by its resolved time. Preserve partial progress and count NPC time concurrently. Use stable location and route IDs and actual route admission. A route design is not permission.

## Observed state and limits

The review graph has 26 locations and 25 bidirectional route records; the B2/clinic review uses only admitted routes. The current walking helper uses distance and a rate and still slices travel (inside up to 3 s, batched clinic routes up to 30 s). V10 removes the natural movement-speed attribute. The destination-level fixed-time/80–20 design in the decisions file is pending implementation.

## Authority and design sources

- [`docs/TIME_AND_ACTIVITY.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/TIME_AND_ACTIVITY.md)
- [`docs/WORLD.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/WORLD.md)
- [`docs/WORLD_SCHEDULER.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/WORLD_SCHEDULER.md)
- [`docs/qa/CLINIC_APPROACH_REVIEW.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/qa/CLINIC_APPROACH_REVIEW.md)

## Code and data entry points

- [`data/world/local_route_design.json`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/data/world/local_route_design.json)
- [`tools/world_calendar.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/world_calendar.mjs)
- [`tools/local_route_design.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/local_route_design.mjs)
- [`tools/local_travel_interval.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/local_travel_interval.mjs)
- [`tools/clinic_approach_review.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/clinic_approach_review.mjs)
- [`tools/m1a_demo_gateway.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/m1a_demo_gateway.mjs)

These links pin the inspected review source, rather than granting approval to replace or activate it. Read the corresponding actual files at the exact target HEAD before editing.

## Tests to consider

- [`tools/check_world_calendar.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_world_calendar.mjs)
- [`tools/check_local_route_design.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_local_route_design.mjs)
- [`tools/check_local_travel_interval.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_local_travel_interval.mjs)
- [`tools/check_clinic_batched_walk_gateway.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_clinic_batched_walk_gateway.mjs)
- [`tools/check_b2_discovered_map.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_b2_discovered_map.mjs)

Inspect the runner and prerequisites first. Use Node for portable suites and native SQLite/device tooling when the scope requires it. These are existing runner references, not new test results.

## Connected areas

- [World, events and NPCs](02-world-events-npcs.md)
- [Character creation and natural attributes](03-character-attributes.md)
- [Narrative, controls and presentation](07-narrative-interface.md)
- [World storage, identity and recovery](08-persistence-recovery.md)

## Acceptance focus

Preview and committed elapsed time agree, except an actual interruption; no advancement on read/rejection; blocked route rejected; far-off locations remain undiscovered; no double charge on resume/retry; NPC time and persisted records agree.

Record the task under [records](records/README.md). Link affected cards, exact sources, changed paths and executed evidence.
