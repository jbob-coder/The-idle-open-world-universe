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

## Capability and scope gate

Owner-approved 2026-12-06: read [agent operating standard GAS-01](docs/AGENT_OPERATING_STANDARD.md) before accepting or resuming tasks. Until main incorporation, follow the current owner-authorized revision linked in #108/#312 even on older branches; after incorporation read latest main. Reuse verified unchanged pinned material; read changed and relevant sections. Record verified capability, exact ownership, acceptance and blocker resolution. Apply with the existing charter and latest owner decisions; no additional routine owner approval, no bypass of independent technical review. Code ownership limits writes, not relevant test reach. Investigate and test across all relevant direct and indirect dependencies, including other agent domains and full-host regressions, within actual access and safety limits. Record coverage gaps and arrange qualified runners. Human supervision is exception-based.

## Completion accountability

An accepted task remains OPEN until its defined acceptance criteria are verified or it is explicitly cancelled or superseded through authorized decision. A qualified replacement may explicitly accept the remaining obligation, but transfer does not close the task (see GAS-01 section 5B). Finish existing critical-path work before unrelated expansion. Track parent outcomes, child tasks, required evidence, actual target integration, pending gates and next executable action. A development cycle, test batch or handoff is not functional completion. Resume unfinished work on the next active session; preserve all technical and safety gates. Never fabricate results or promise background execution.
