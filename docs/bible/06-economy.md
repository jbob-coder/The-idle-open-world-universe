# Economy, work and inventory

[Home](../GODSEED_BIBLE.md) · [Owner decision register](decisions.md) · [Task record template](record-template.md)

## Rules

Employment is optional clean income and may be left voluntarily. Preserve earned but unpaid wages. Use scoped authorized balances and provenance; NPC knowledge is separate from the actual financial ledger. Do not invent prices, payouts or possessions. Purchases/services require valid provider, funds, eligibility and committed outcomes.

## Observed state and limits

Scoped B2 employment, purchase, exit, opening finance, clinic and inventory review candidates exist. Realistic compulsory employment and universal daily-life simulation are outside the current RPG-first direction.

## Authority and design sources

- [`docs/ECONOMY.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/ECONOMY.md)
- [`docs/LOCAL_LIFE.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/LOCAL_LIFE.md)
- [`docs/POPULATION_AND_EMPLOYMENT.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/POPULATION_AND_EMPLOYMENT.md)
- [`docs/qa/M1_ECONOMY_FEATURE_REVIEW.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/qa/M1_ECONOMY_FEATURE_REVIEW.md)
- [`docs/qa/CLINIC_PAID_SERVICE_REVIEW.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/qa/CLINIC_PAID_SERVICE_REVIEW.md)

## Code and data entry points

- [`tools/b2_economy_review.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/b2_economy_review.mjs)
- [`tools/b2_employment_exit.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/b2_employment_exit.mjs)
- [`tools/b2_employment_reapplication_review.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/b2_employment_reapplication_review.mjs)
- [`tools/b2_finance_history.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/b2_finance_history.mjs)
- [`tools/b2_clinic_service_review.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/b2_clinic_service_review.mjs)
- [`tools/own_inventory_custody.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/own_inventory_custody.mjs)

These links pin the inspected review source, rather than granting approval to replace or activate it. Read the corresponding actual files at the exact target HEAD before editing.

## Tests to consider

- [`tools/check_b2_employment_gateway_review.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_b2_employment_gateway_review.mjs)
- [`tools/check_b2_employment_exit.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_b2_employment_exit.mjs)
- [`tools/check_b2_finance_history.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_b2_finance_history.mjs)
- [`tools/check_b2_opening_finance_gateway.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_b2_opening_finance_gateway.mjs)
- [`tools/check_clinic_treatment_clock_review.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_clinic_treatment_clock_review.mjs)

Inspect the runner and prerequisites first. Use Node for portable suites and native SQLite/device tooling when the scope requires it. These are existing runner references, not new test results.

## Connected areas

- [Clock, calendar and travel](01-clock-travel.md)
- [World, events and NPCs](02-world-events-npcs.md)
- [Character creation and natural attributes](03-character-attributes.md)
- [Health, injury and combat](04-health-combat.md)
- [Narrative, controls and presentation](07-narrative-interface.md)
- [World storage, identity and recovery](08-persistence-recovery.md)

## Acceptance focus

Conserve money and inventory; no duplicate wages or purchases; quit preserves entitlement, service and time commit atomically; verify public/vs/private knowledge and historical finance projection.

Record the task under [records](records/README.md). Link affected cards, exact sources, changed paths and executed evidence.
