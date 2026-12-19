# Character creation and natural attributes

[Home](../GODSEED_BIBLE.md) · [Owner decision register](decisions.md) · [Task record template](record-template.md)

## Rules

**Approved current design (2026-12-18 AST): Natural-11.** Player values start at 1, natural human cap 20. Six physical (strength, agility, endurance, durability, dexterity, recovery); three mental (intelligence, perception, creativity); two social (charisma, empathy). Balance/stability merges into Agility. Leadership, Deception and Intimidation remain contextual actions using approved existing attributes and relevant actor/world facts; see [owner decision](../OWNER_DECISIONS.md#latest-owner-decision--approved-guide-supersedes-conflicting-repository-design-2026-12-18-ast). No passive repetition growth or restored retired movement_speed. Intended core is not acquisition. Use authored minimum/ALL/ANY checks and preserve feasible ordinary actions at 1. Existing age-free implementation is a candidate limitation, not a new story decision; chronology is reconciled separately.

## Observed state and limits

**Historical candidate, not the current design:** V10 still implements 15; neither default activation nor full save migration is accepted. Original completed Empathy run [49714752106 / job 153143635785](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/49714752106/job/153143635785), checkout `b89b1d8099919aac6f429e1b502dd9070c355c9c`, 70/70 domain/gateway plus 9/9 selected native SQLite tests, no failures/skips/cancellations; supports 12/15 scoped earlier effects, not new-roster acceptance. Existing PR #330 head `6d436be68865b022c0de3c256e262711e76afb4f` remains draft. Natural-11 implementation, schema version, action adaptation, migration, genesis, progression, device and integration are separate gates. Do not relabel old tests as 11/11 acceptance.

## Authority and design sources

- [Owner-approved guide precedence and Natural-11](../OWNER_DECISIONS.md#latest-owner-decision--approved-guide-supersedes-conflicting-repository-design-2026-12-18-ast)
- [Reconciliation task record](records/20261218-natural11-guide-reconciliation.md)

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

Validate exactly the 11 approved stable IDs on eligible fresh generation, all starting at 1 and cap 20; no automatic stat growth. Verify Agility covers prior Balance requirements without changing valid historical replay; contextual Leadership, Deception and Intimidation remain meaningful and NPC-independent. Verify actual consumers and durable outcomes, UI projection, versioned receipt/replay, migration without resetting or redistributing prior investments, and separate acceptance of affected domains. Do not remove historical IDs or activate progression. All checks for Natural-11 are pending.

Record the task under [records](records/README.md). Link affected cards, exact sources, changed paths and executed evidence.
