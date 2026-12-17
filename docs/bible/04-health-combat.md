# Health, injury and combat

[Home](../GODSEED_BIBLE.md) · [Owner decision register](decisions.md) · [Task record template](record-template.md)

## Rules

Health and injury outcomes must be tied to admitted actions and the same Clock. Natural Endurance max HP = 24 + 4 × (endurance − 1) in current V10; Recovery covers eligible natural HP restoration. Durability review per positive physical impact uses 0/1/2/3/4 HP mitigation for ranks 1–4/5–8/9–12/13–16/17–20, minimum loss 1. Do not infer weapon, injury or encounter tuning from these numbers. Use text-based, contextual tactical actions and actual actor eligibility.

## Observed state and limits

Scoped H1 health and M3 tactical review fixtures exist; clinic treatment and abilities have separate admission checks. Final health, wounds and combat calibration and complete genesis are open. Do not claim installed Android or final balance.

## Authority and design sources

- [`docs/GAMEPLAY.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/GAMEPLAY.md)
- [`docs/ATTRIBUTES.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/ATTRIBUTES.md)
- [`docs/qa/M3_H1_CLOCK_ADMISSION.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/qa/M3_H1_CLOCK_ADMISSION.md)
- [`docs/qa/M3_H1_HEALTH_REVIEW.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/qa/M3_H1_HEALTH_REVIEW.md)

## Code and data entry points

- [`tools/h1_health_review.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/h1_health_review.mjs)
- [`tools/h1_clock_binding_review.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/h1_clock_binding_review.mjs)
- [`tools/natural_durability_review.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/natural_durability_review.mjs)
- [`tools/m3_encounter_review.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/m3_encounter_review.mjs)
- [`tools/m3_grip_brace_review.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/m3_grip_brace_review.mjs)

These links pin the inspected review source, rather than granting approval to replace or activate it. Read the corresponding actual files at the exact target HEAD before editing.

## Tests to consider

- [`tools/check_h1_health_review.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_h1_health_review.mjs)
- [`tools/check_h1_clock_gateway_review.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_h1_clock_gateway_review.mjs)
- [`tools/check_natural_durability_review.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_natural_durability_review.mjs)
- [`tools/check_natural15_gateway.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_natural15_gateway.mjs)
- [`tools/check_m1_m3_status_health_convergence.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_m1_m3_status_health_convergence.mjs)

Inspect the runner and prerequisites first. Use Node for portable suites and native SQLite/device tooling when the scope requires it. These are existing runner references, not new test results.

## Connected areas

- [Clock, calendar and travel](01-clock-travel.md)
- [World, events and NPCs](02-world-events-npcs.md)
- [Character creation and natural attributes](03-character-attributes.md)
- [Superhuman abilities, mastery and progression](05-abilities-progression.md)
- [Economy, work and inventory](06-economy.md)
- [Narrative, controls and presentation](07-narrative-interface.md)
- [World storage, identity and recovery](08-persistence-recovery.md)

## Acceptance focus

Player and NPC apply compatible rules; HP/injury/eligibility and action outcomes agree before and after save; Rejected or uncommitted actions grant no effects. A committed interruption preserves only the time and authorized partial effects actually resolved. No unexecuted effects or duplicate damage or recovery.

Record the task under [records](records/README.md). Link affected cards, exact sources, changed paths and executed evidence.
