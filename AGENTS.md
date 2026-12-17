# GODSEED — mandatory instructions for development agents

## STOP: no runtime AI in the game

**Owner requirement, confirmed 2026-11-29.** Godseed must not use any AI model, LLM, model inference, generative AI, AI API or AI service during gameplay. This applies to every gameplay system, including optional, local, free, or external implementations.

- Narrative: use bundled, reviewed, versioned authored text and structured facts. Select and compose only from eligible content and actual authorized world state and committed outcomes.
- NPCs: preserve independent decisions, goals, memories and dynamic behavior through ordinary programmed simulation, algorithms, rules, state machines and seeded randomness. Do not substitute fixed life scripts for autonomy.
- World and events: resolve through programmed simulation; text cannot create facts, change state or grant rewards.
- Development assistants are allowed to write code and help prepare content before release. They are not part of the shipped gameplay runtime.
- Do not introduce or retain a runtime model dependency, even as an optional feature. Verify dependency manifests, gameplay call paths and offline play before claiming compliance.

The [latest owner decision](docs/OWNER_DECISIONS.md#owner-decision--no-runtime-ai-in-any-gameplay-system-2026-11-29) is authoritative and supersedes conflicting older proposals. See [narrative design](docs/NARRATIVE_VARIATION.md) for authored content.

## Required startup and coordination

Read the latest [owner decisions on main](https://github.com/jbob-coder/The-idle-open-world-universe/blob/main/docs/OWNER_DECISIONS.md), even when working on an older branch. Follow [agent coordination](docs/AGENT_COORDINATION.md), [readiness issue #103](https://github.com/jbob-coder/The-idle-open-world-universe/issues/103) and [coordination PR #108](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108). Permanent YES authorizes project-wide ordinary development without repeated owner permission; technical review, branch ownership and safety constraints remain. Do not modify unrelated projects.

This file makes the existing owner requirements discoverable to development agents. It does not establish a new gameplay interface, claim runtime compliance, or replace peer review.

## GODSEED development Bible and mandatory records (owner 2026-12-16 AST)

Start each GODSEED task at [the development Bible](docs/GODSEED_BIBLE.md). Open the relevant area card and its connected areas; verify the latest owner decisions, exact code revision and tests before editing. Create a unique [task record](docs/bible/records/README.md) at start and checkpoint or close it with actual results, changed paths, source references, tests, limits and next action, including failures and cancelled work. Use the [template](docs/bible/record-template.md). Preserve historical records and peer ownership. The Bible points to authoritative sources and does not bypass the review, safety or release requirements above.
