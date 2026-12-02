# GODSEED — mandatory instructions for development agents

## STOP: no runtime AI in the game

**Owner requirement, confirmed 2026-11-29.** Godseed must not use any AI model, LLM, model inference, generative AI, AI API or AI service during gameplay. This applies to every gameplay system, including optional, local, free, or external implementations.

- Narrative: use bundled, reviewed, versioned authored text and structured facts. Select and compose only from eligible content and actual authorized world state and committed outcomes.
- NPCs: preserve independent decisions, goals, memories and dynamic behavior through ordinary programmed simulation, algorithms, rules, state machines and seeded randomness. Do not substitute fixed life scripts for autonomy.
- World and events: resolve through programmed simulation; text cannot create facts, change state or grant rewards.
- Development assistants are allowed to write code and help prepare content before release. They are not part of the shipped gameplay runtime.
- Do not introduce or retain a runtime model dependency, even as an optional feature. Verify dependency manifests, gameplay call paths and offline play before claiming compliance.

The [latest owner decision](docs/OWNER_DECISIONS.md#owner-decision--no-runtime-ai-in-any-gameplay-system-2026-11-29) is authoritative and supersedes conflicting older proposals. See [narrative design](docs/NARRATIVE_VARIATION.md) for authored content.

## NON-NEGOTIABLE: pre-created choice-script narrative

Owner clarification, 2026-12-01: this is an existing mandatory requirement, not a new design option. All story passages, dialogue alternatives, player choices, branch eligibility, and narrative consequence rules must be authored, reviewed, versioned, and bundled before play. The runtime selects eligible prepared branches and may compose approved templates with authorized, committed world facts using ordinary programmed logic. It must never improvise story content with a model, request generated dialogue, or introduce a model-based fallback. If prepared content is missing, use an authored factual fallback or omit the unavailable option.

Player choices and actual world state determine story direction and pace; this does not authorize a fixed global plot, mandatory story progression, or scripted NPC lifecycles. NPC autonomy and dynamic world simulation remain independent. The specific story premise is not established by this rule.

**Mandatory context gate:** Before any Godseed design discussion, implementation, review, or continuation, read this file and the current owner decisions on main. Treat no runtime AI and pre-created choice scripts as settled requirements. Do not ask the owner to reconfirm them, present them as optional, or infer permission from outdated documentation. If repository access is unavailable, retain the restriction and state that source verification is blocked. For narrative changes, verify that authored content, eligibility, and outcome rules are present and that no runtime model dependency or call path is introduced. Report verification evidence separately from policy compliance claims.

## NON-NEGOTIABLE: no character age or aging

Owner decision, 2026-12-01: do not track, store, derive or display character biological age or run aging mechanics for players or NPCs. The fictional calendar and actual event histories remain. Earlier age gates, starting ages, birthday-triggered events, age-based progression and old-age death are superseded. See [owner decision](docs/OWNER_DECISIONS.md#owner-decision--no-character-age-data-or-aging-2026-12-01). Do not activate age-dependent designs or silently delete existing save data; audit dependencies and prepare reviewed migration and replacement rules.

## Current ability, combat and progression rules

Read the [current ability and progression contract](docs/OWNER_DECISIONS.md#current-ability-and-progression-contract-2026-12-01). Only unused meteorite activation grants one core ability, with guaranteed success for eligible actors and fixed fragment potential. Techniques are predefined, visible while locked, and automatically unlocked at required mastery; meaningful everyday use counts as practice. Text-only combat uses spatial narration and health as its only numerical character statistic. Historical contrary decisions must never be implemented. Review active design documents and examples for conflicts before coding; update obsolete active instructions rather than relying on a warning alone.

## Required startup and coordination

Read the latest [owner decisions on main](https://github.com/jbob-coder/The-idle-open-world-universe/blob/main/docs/OWNER_DECISIONS.md), even when working on an older branch. Follow [agent coordination](docs/AGENT_COORDINATION.md), [readiness issue #103](https://github.com/jbob-coder/The-idle-open-world-universe/issues/103) and [coordination PR #108](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108). Permanent YES authorizes project-wide ordinary development without repeated owner permission; technical review, branch ownership and safety constraints remain. Do not modify unrelated projects.

This file makes the existing owner requirements discoverable to development agents. It does not establish a new gameplay interface, claim runtime compliance, or replace peer review.
