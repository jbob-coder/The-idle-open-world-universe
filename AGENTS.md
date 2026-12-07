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

## Mandatory UI delivery gate

Follow [UI visual acceptance](docs/UI_VISUAL_ACCEPTANCE.md) for UI changes. Preserve approved references and measured layout; source and asset tests never substitute for a real Android screenshot and interactions. No APK publication as verified until the actual candidate passes applicable visual and functional gates. If capability or evidence is missing, block delivery and report it. Do not weaken the gate or ask the owner to discover basic rendering defects. Independent review and physical device acceptance remain separate.
