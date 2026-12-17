# Character creation and natural attributes

[Home](../GODSEED_BIBLE.md) · [Owner decision register](decisions.md) · [Task record template](record-template.md)

## Rules

V10 current roster has 15 natural attributes, all player values start at 1 and natural human cap is 20. Seven physical (strength, agility, endurance, durability, dexterity, balance, recovery); three mental (intelligence, perception, creativity); five social (charisma, empathy, leadership, deception, intimidation). No age mechanics, passive repetition growth or restored retired movement_speed. Intended core is not acquisition. Use contextual authored minimum/ALL/ANY checks and preserve feasible ordinary actions at 1.

## Observed state and limits

Explicit V10 review source; not default or full save migration. The PR #330 Charisma checkpoint reports 11/15 scoped functional effects on its own exact earlier source. Do not reuse that count as current-head acceptance. Genesis, individual remaining effects, owner-approved progression design and integration are separate gates. README's older 28 count is superseded.

## Authority and design sources

- [`docs/OWNER_DECISIONS.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/OWNER_DECISIONS.md)
- [`docs/ATTRIBUTES.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/ATTRIBUTES.md)
- [`docs/CHARACTER_CREATION.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/CHARACTER_CREATION.md)
- [`docs/CHARACTER_STATUS.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/CHARACTER_STATUS.md)
- [`docs/qa/NATURAL15_SCHEMA_CHECKPOINT.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/qa/NATURAL15_SCHEMA_CHECKPOINT.md)
- [`docs/qa/NATURAL15_CLOCK_DOMAIN_CHECKPOINT.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/qa/NATURAL15_CLOCK_DOMAIN_CHECKPOINT.md)

## Code and data entry points

- [`tools/natural_attributes_v10.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/natural_attributes_v10.mjs)
- [`tools/b2_training.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/b2_training.mjs)
- [`mobile/narrative_setup_review.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/narrative_setup_review.mjs)
- [`mobile/narrative_natural_attributes_review.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/narrative_natural_attributes_review.mjs)
- [`mobile/fresh_clock_initialization_candidate.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/fresh_clock_initialization_candidate.mjs)
- [`mobile/atomic_profile_migration_candidate.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/atomic_profile_migration_candidate.mjs)

These links pin the inspected review source, rather than granting approval to replace or activate it. Read the corresponding actual files at the exact target HEAD before editing.

## Tests to consider

- [`tools/check_natural15_requirements.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_natural15_requirements.mjs)
- [`tools/check_natural15_clock_domain.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_natural15_clock_domain.mjs)
- [`tools/check_natural15_gateway.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_natural15_gateway.mjs)
- [`mobile/check_narrative_natural_attributes_review.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/check_narrative_natural_attributes_review.mjs)
- [`mobile/check_age_free_creation.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/check_age_free_creation.mjs)

Inspect the runner and prerequisites first. Use Node for portable suites and native SQLite/device tooling when the scope requires it. These are existing runner references, not new test results.

## Connected areas

- [Clock, calendar and travel](01-clock-travel.md)
- [World, events and NPCs](02-world-events-npcs.md)
- [Health, injury and combat](04-health-combat.md)
- [Superhuman abilities, mastery and progression](05-abilities-progression.md)
- [Economy, work and inventory](06-economy.md)
- [Narrative, controls and presentation](07-narrative-interface.md)
- [World storage, identity and recovery](08-persistence-recovery.md)

## Acceptance focus

All 15 stable IDs, exactly 1 on eligible fresh generation, natural cap, authored requirement parity, no age or automatic stat growth, historical reads remain valid; one actual gameplay consumer and persisted outcome per attribute.

Record the task under [records](records/README.md). Link affected cards, exact sources, changed paths and executed evidence.
