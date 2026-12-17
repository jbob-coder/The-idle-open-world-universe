# World storage, identity and recovery

[Home](../GODSEED_BIBLE.md) · [Owner decision register](decisions.md) · [Task record template](record-template.md)

## Rules

One authoritative world writer and atomic compare-and-swap (CAS). Bind world, epoch, actor, revision, choice and command identity. Reject stale or mismatched data; retry/reconcile exact command; retain immutable historical outcomes and compatible readers. Save recovery must never issue extra actions. Preserve player data and other branches.

## Observed state and limits

The active review gateway plus memory and durable/segmented SQLite references are present. Whole-save migration, full genesis, production leases/ownership and Android acceptance remain separate gates. Historical test runs are evidence for their own SHA only.

## Authority and design sources

- [`docs/WORLD_PERSISTENCE.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/WORLD_PERSISTENCE.md)
- [`docs/WORLD_TRANSACTIONS.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/WORLD_TRANSACTIONS.md)
- [`docs/WORLD_DURABLE_STORAGE.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/WORLD_DURABLE_STORAGE.md)
- [`docs/WORLD_CHECKPOINTS.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/WORLD_CHECKPOINTS.md)
- [`docs/WORLD_JOURNAL_SEGMENTS.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/WORLD_JOURNAL_SEGMENTS.md)

## Code and data entry points

- [`tools/world_persistence_reference.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/world_persistence_reference.mjs)
- [`tools/world_transaction_reference.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/world_transaction_reference.mjs)
- [`tools/durable_world_store.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/durable_world_store.mjs)
- [`tools/world_journal_segments.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/world_journal_segments.mjs)
- [`tools/m1a_demo_gateway.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/m1a_demo_gateway.mjs)
- [`mobile/pending_action_journal.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/pending_action_journal.mjs)
- [`mobile/fenced_pending_journal_candidate.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/fenced_pending_journal_candidate.mjs)
- [`mobile/durable_epoch_reservation_candidate.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/durable_epoch_reservation_candidate.mjs)

These links pin the inspected review source, rather than granting approval to replace or activate it. Read the corresponding actual files at the exact target HEAD before editing.

## Tests to consider

- [`tools/check_world_persistence.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_world_persistence.mjs)
- [`tools/check_world_transaction.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_world_transaction.mjs)
- [`tools/check_durable_world_store.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_durable_world_store.mjs)
- [`tools/check_world_journal_segments.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_world_journal_segments.mjs)
- [`tools/check_m1a_clock_durable.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_m1a_clock_durable.mjs)
- [`tools/check_durable_world_recovery.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_durable_world_recovery.mjs)

Inspect the runner and prerequisites first. Use Node for portable suites and native SQLite/device tooling when the scope requires it. These are existing runner references, not new test results.

## Connected areas

- [Clock, calendar and travel](01-clock-travel.md)
- [World, events and NPCs](02-world-events-npcs.md)
- [Character creation and natural attributes](03-character-attributes.md)
- [Health, injury and combat](04-health-combat.md)
- [Superhuman abilities, mastery and progression](05-abilities-progression.md)
- [Economy, work and inventory](06-economy.md)
- [Narrative, controls and presentation](07-narrative-interface.md)
- [Platform, QA and release](09-delivery-qa.md)

## Acceptance focus

Atomic commit/rollback; same command exact result without second write; stale and foreign epoch denial; cold reopen replay; migration losslessness; no real save modifications or destructive recovery; controlled normal process exit.

Record the task under [records](records/README.md). Link affected cards, exact sources, changed paths and executed evidence.
