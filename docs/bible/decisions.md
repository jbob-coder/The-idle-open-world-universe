# Current decisions and source precedence

[Home](../GODSEED_BIBLE.md)

Use latest explicit owner decisions, then applicable approved domain contracts and actual executable source for current implementation. Keep the implementation/evidence status separate from intent. When a later decision conflicts with a prior one, retain the earlier reference as history. Do not fabricate approval or silently choose between contradictory active instructions.

| Decision | Current instruction and scope | Source |
| --- | --- | --- |
| Core game | Text-first original hero/villain RPG, exploration and meaningful character opportunities. Work is optional clean income. No compulsory realistic employment simulation. | [Current design README](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/README.md), [owner decisions](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/OWNER_DECISIONS.md) |
| Runtime AI | No AI models, inference, AI APIs or generated runtime content in gameplay; use authored content plus deterministic programmed systems and seeded variation. | [Main AGENTS](https://github.com/jbob-coder/The-idle-open-world-universe/blob/73a5cf491447ddfa91eff4c58c4c3af6c3a650bb/AGENTS.md), [owner decisions](https://github.com/jbob-coder/The-idle-open-world-universe/blob/73a5cf491447ddfa91eff4c58c4c3af6c3a650bb/docs/OWNER_DECISIONS.md) |
| Age | No new stored or derived age mechanics; preserve valid historical evidence and migration policy. | [Natural-15 design](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/ATTRIBUTES.md), [owner decisions](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/OWNER_DECISIONS.md) |
| Attributes | 15 stable natural attributes (7 physical, 3 mental, 5 social), initial player values 1, cap 20; 13 retired. No automatic natural growth via repeated use. Older 28-count design and legacy speed stat superseded. | [Current Natural-15 section](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/ATTRIBUTES.md), [V10 checkpoint](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/qa/NATURAL15_CLOCK_DOMAIN_CHECKPOINT.md) |
| Progression | Complete individual effects of all 15, then present full progression design for owner review before implementing awards. Do not adopt older XP or growth examples as approved current policy. | [V10 checkpoint](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/qa/NATURAL15_CLOCK_DOMAIN_CHECKPOINT.md), [PR #330](https://github.com/jbob-coder/The-idle-open-world-universe/pull/330) |
| Acquisition | One acquired core per actor; intended power differs from acquired power. 50 distinct executable cores delivery scope, Echo Census AB-00002 banned. | [Current catalog](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/ABILITY_CATALOG.md) |
| Clock | Pause on reading/selecting; one fictional calendar and actual resolved duration. True events can interrupt while preserving partial progress. | [Time and activity](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/TIME_AND_ACTIVITY.md) |
| Presentation | Text-only skeleton, no restored artwork until owner explicitly authorizes. Narrative predominates, concise meaningful options, versioned grounded results. | [Owner decisions](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/OWNER_DECISIONS.md), [first playable decision review](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/qa/GODSEED_FIRST_PLAYABLE_DECISION_REVIEW_20261215.md) |

## New owner instructions captured in voice, 2026-12-16 AST

These record direct owner input from the active GODSEED conversation. Canonical domain text and engine reconciliation are pending. Do not claim that the source pin already implements them.

- Use a normal continuous 24-hour clock with predetermined durations per action, including actions shorter than an hour. Abstract travel with set times per connection, with a single destination selection rather than repeated short movement confirmations. Preserve elapsed/remaining travel if an interruption occurs.
- Aim for roughly 80% quiet travel and 20% meaningful interactive opportunities. Avoid trivial menus and useless events. Finding money during a journey was given as an example, not an approved payout, wallet scenario or new money-creation rule.
- Engineering interpretation for review: evaluate that optional opportunity chance once per entire trip rather than once per route fragment, and continue if there is no eligible meaningful event. Required route/access failures and already-existing world events remain distinct. A deterministic replayable choice and lasting consequences still require implementation and tests. No universal ten-minute cap was approved.
- Maintain the Bible as an active development reference. **Every task must be documented in the Bible**, with its sources and connected systems, start, result or failure, tests, limitations and next step.

## Open or conflicting source

- Candidate README cites 28 natural attributes while its newer owner/attribute document establishes 15. Use Natural-15 for current design and preserve old-version compatibility.
- Fixed journey durations and optional encounter pacing: source still uses rate-based travel intervals. The newer voice decisions require reconciliation rather than retroactive claims.
- Earlier Shadow, progression and age examples from older design are not evidence of the active implementation. Follow the pinned sources and newer explicit decisions.
- PR #330's Charisma checkpoint reports 11/15 on earlier exact runtime d28f98314cccdb52bc4f4170c2bcf8141ae7ebf1. A later head or a separate local experiment does not inherit the result. Read live QA/handoffs.
