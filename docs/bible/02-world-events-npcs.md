# World, events and NPCs

[Home](../GODSEED_BIBLE.md) · [Owner decision register](decisions.md) · [Task record template](record-template.md)

## Rules

Independent NPC decisions derive from scoped knowledge, circumstances, goals, schedules and permitted rules. A player action does not force an NPC response or reveal private thoughts. Opportunities must have eligibility, meaningful alternatives and actual outcomes; events can proceed without player intervention. No runtime AI and no empty-life simulation requirement.

## Observed state and limits

A reference five-layer NPC architecture exists; the active Clock gateway exercises a scoped synthetic NPC and authored interaction/incident fixtures. Do not treat these fixtures as complete world genesis, universal NPC simulation, a full production event catalog, or verified group Leadership.

## Authority and design sources

- [`docs/NPC_ARCHITECTURE.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/NPC_ARCHITECTURE.md)
- [`docs/NPC_MEMORY.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/NPC_MEMORY.md)
- [`docs/NPC_OPPORTUNITIES.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/NPC_OPPORTUNITIES.md)
- [`docs/NPC_EXECUTION.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/NPC_EXECUTION.md)
- [`docs/POPULATION_AND_EMPLOYMENT.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/POPULATION_AND_EMPLOYMENT.md)
- [`docs/qa/GODSEED_FIRST_PLAYABLE_DECISION_REVIEW_20261215.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/qa/GODSEED_FIRST_PLAYABLE_DECISION_REVIEW_20261215.md)

## Code and data entry points

- [`tools/npc_perception_reference.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/npc_perception_reference.mjs)
- [`tools/npc_cognition_reference.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/npc_cognition_reference.mjs)
- [`tools/npc_opportunity_reference.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/npc_opportunity_reference.mjs)
- [`tools/npc_planning_reference.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/npc_planning_reference.mjs)
- [`tools/npc_execution_reference.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/npc_execution_reference.mjs)
- [`tools/m1a_npc_clock_windows.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/m1a_npc_clock_windows.mjs)
- [`tools/m1a_conversation.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/m1a_conversation.mjs)
- [`tools/rpg_handcart_review.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/rpg_handcart_review.mjs)
- [`tools/quest_lifecycle_reference.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/quest_lifecycle_reference.mjs)

These links pin the inspected review source, rather than granting approval to replace or activate it. Read the corresponding actual files at the exact target HEAD before editing.

## Tests to consider

- [`tools/check_npc_perception.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_npc_perception.mjs)
- [`tools/check_npc_cognition.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_npc_cognition.mjs)
- [`tools/check_npc_planning.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_npc_planning.mjs)
- [`tools/check_npc_execution.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_npc_execution.mjs)
- [`tools/check_m1a_npc_clock_windows.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_m1a_npc_clock_windows.mjs)
- [`tools/check_rpg_handcart_gateway.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_rpg_handcart_gateway.mjs)

Inspect the runner and prerequisites first. Use Node for portable suites and native SQLite/device tooling when the scope requires it. These are existing runner references, not new test results.

## Connected areas

- [Clock, calendar and travel](01-clock-travel.md)
- [Character creation and natural attributes](03-character-attributes.md)
- [Economy, work and inventory](06-economy.md)
- [Narrative, controls and presentation](07-narrative-interface.md)
- [World storage, identity and recovery](08-persistence-recovery.md)

## Acceptance focus

Causal NPC history; consent/refusal; no hidden fact leaks or invented money; correct event availability and expiry; one resolution; stable resume/reopen; distinct actors for social/group features.

Record the task under [records](records/README.md). Link affected cards, exact sources, changed paths and executed evidence.
