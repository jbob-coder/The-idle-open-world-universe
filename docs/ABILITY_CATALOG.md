# Current ability delivery authority — 2026-12-13 AST

**Active target: 50 distinct executable core abilities, not 10,000 design records.** The historical specification below is preserved for provenance; it must not be used as current implementation instructions where it conflicts with newer owner decisions.

- Current owner direction: [#108 7675233306](https://github.com/jbob-coder/The-idle-open-world-universe/issues/108#issuecomment-7675233306) — RPG-first meaningful world events, optional clean income, age-free, one core, text-only, no runtime AI, 50-core delivery.
- Owner correction [#108 7658945358](https://github.com/jbob-coder/The-idle-open-world-universe/issues/108#issuecomment-7658945358) — Echo Census AB-00002 banned, do not rename/revive; Thermal Relay and all other unadmitted cores require gameplay-value, text-RPG applicability and implementation-complexity review before adoption.
- Historical age-18 awakening, hidden-technique visibility, old catalog size and older acquisition examples are not current authority. Use the latest verified acquisition/mastery decisions and actual versioned adapters. Intended ability is not acquired power; retain one acquired core and actual qualifying acquisition.
- Current reviewed executable lineage admits only Contact Bias (AB-00001); its techniques and levels count as one core, not multiple abilities. The 50-core release target is **incomplete**. The current review fixture is not final production admission. New gameplay effects require actual acquisition, action admission, meaningful outcomes, mastery, persistence/replay, UI feedback, native/device acceptance and affected review; a definition or passing static check alone does not count.
- The new contextual Grip combat fixture is an additional use of this same core; see docs/ATTRIBUTES.md for exact source, tests and current verification status. It does not increase the number of admitted cores.
- Keep historical evidence. Do not silently turn old proposals into current requirements. See [owner decisions](OWNER_DECISIONS.md) and [#108 7668070405](https://github.com/jbob-coder/The-idle-open-world-universe/issues/108#issuecomment-7668070405) for mechanics-first and final editorial/UI acceptance.

---

# GODSEED — 10,000-ability catalog and skill-tree requirements

Status: owner-requested deliverable (Q12, Q13, Q20, Q26), specification only. 10,000 actual ability records, trees and hidden conditions are NOT yet generated or verified. Existing original-IP, one-core-ability, technique levels, mastery and acquisition rules remain authoritative. No final rarity or balance constants are chosen here.

## Catalog definition

Create exactly 10,000 distinct original core abilities with stable IDs AB-00001 through AB-10000. Do not count different levels, techniques, cosmetic variations, synonyms or the same mechanism with different names as different core abilities. Each ability needs an independent mechanical identity and defined limits. Rare shared core abilities may manifest differently by individual, without counting manifestations as new core abilities. Both owner-approved acquisition paths (cosmic awakening and type-specific glowing meteorite) remain; assignment probabilities and acquisition eligibility must be defined, including the notable age-18 awakening milestone.

Each record contains: stable ID, original name, mechanical concept, category tags, activation requirements, effects and targets, range/duration/phase rules, limitations/counterplay, compatibility with attributes and anatomy, environmental interactions, acquisition eligibility, rarity policy, manifestation parameters, skill-tree reference, hidden unlock-condition references, known/unknown disclosure policy, balance review and validation status. No stamina or mana meter is introduced. No automatic universal power at age 18.

## Skill trees

Every ability has its own directed acyclic skill graph with a root and reachable branches. Nodes represent techniques or permanent modifiers, not extra core abilities. Each node includes stable node ID, ability ID, technique name, numbered selectable level, mastery prerequisites, prerequisite node IDs, hidden condition IDs, effect/phase specification, cost/risks/constraints, counters, progression evidence and visibility rule. Keep seven mastery tiers separate from numbered levels and character level. Preserve learned lower levels and prevent display of undiscovered nodes/levels. Individual discovery and rare NPC innovations must follow valid prerequisites and actual world evidence, not automatic grants. New combinations should be compositions of valid learned techniques, with compatibility checks.

Hidden condition records: stable ID, private typed predicates over authoritative state/events, required counters/thresholds, temporal scope, eligibility and exclusions, trigger/once-only behavior, permitted player hint, reveal policy. Examples of predicate classes (not fixed content): repeated appropriate practice, relevant demonstrated mastery, environmental exposure, specific observed circumstances, combinations of milestones, recovery from relevant training. No secret condition is exposed to actor/narrative projections unless validly discovered. No arbitrary unlock based on prose or reload farming.

Q26: rare permanently active passive unlock from training is approved in direction. Classification and allowed superhuman scope need confirmation; proposed permanent trained passive trait is separate from an acquired core ability and does not violate one-ability limit. No actual permanent passive rate or formula selected.

## Production and QA plan

1. Establish original mechanical taxonomy and effect primitives; design distinct effect combinations only where gameplay genuinely differs. Agree on meaningful distinctions, skill-tree size/depth and rarity policy. Avoid copying existing IP.
2. Produce a small reviewed pilot catalog (proposed 100 records) with complete trees and private conditions; test interactions, hidden visibility and progression before scaling.
3. Expand in versioned batches with deterministic IDs and duplicate-mechanism audits; each ability must pass structural and semantic review, not merely a name generator. Keep draft and approved status separate.
4. Validate exact 10,000 unique core IDs, unique names/mechanism signatures, every tree reference, reachability/no cycles, cross-ability isolation, all hidden-condition references, valid effect primitives, caps, counterplay, progression and reveal behavior. Exercise sample ability interactions and automated property checks. Catalog completion requires review and tests, not just record count.

Storage proposal: immutable definitions partitioned by ID range/category, indexed by core ability ID and loaded on demand. Per-actor state stores at most one core ID, personal manifestation, learned nodes, progression evidence and discovered condition IDs. Do not duplicate the 10,000 trees into every actor save. Hidden conditions are private simulation data, not ordinary UI text; an offline client cannot guarantee secrecy from someone inspecting its own files. Persist catalog version and stable IDs; migrations must not reroll existing actors. No runtime catalog generation on every game start. No ability data or tests have been produced in this documentation increment.

## Delegated passive classification

Following owner delegation, allow permanent natural trained traits and modifiers specific to an actor's existing acquired core ability. The latter cannot be independent powers; no second core ability is granted. Natural ceilings, hidden conditions, rare evidence-based unlocking and no repeat reward for the same milestone apply. Numeric rarity and modifier balance remain provisional until tested. This resolves the classification question above; actual ability records and passive implementation remain pending.

## Owner-approved development cadence

Final questionnaire Q9 selects verified batches alongside gameplay development. A complete catalog is still required: 10,000 distinct core abilities, each with its own skill tree and hidden conditions. A reviewed smaller catalog may support early prototypes; unimplemented entries must not be represented as usable powers. The previously proposed 100-record pilot remains an engineering starting target, not a completed batch or fixed owner-approved size.

The player selects an intended ability before gameplay, locked until the cosmic phenomenon. Chance awakening at age 18 and post-phenomenon glowing meteorite acquisition are permitted. Reconcile the preselected ability with type-specific meteorites before implementing assignment; do not grant an unrelated second core ability or automatic age-18 power.

## Final acquisition clarification (2026-11-27)

The intended preselected ability is a candidate for natural awakening and is not an acquired power. The owner explicitly permits an unawakened character to acquire a different core ability through a type-specific glowing meteorite. Validate the actual meteorite type, ownership/access and acquisition conditions; possession alone is not guaranteed awakening. The one-core-ability limit prohibits granting a second independent power after acquisition. Automatic replacement of an existing core ability is not approved. Preserve the actual acquired ability ID and progression; no second natural awakening grant after meteorite acquisition. See [OWNER_DECISIONS.md](OWNER_DECISIONS.md). Exact chance and acquisition rules and the 10,000 actual records remain to be implemented.

## Historical scope notice retained from main (2026-12-10)

The notice below is preserved for provenance; the current authority at the top of this file and later owner decisions control implementation and acceptance. Source: [main at 73a5cf49](https://github.com/jbob-coder/The-idle-open-world-universe/blob/73a5cf491447ddfa91eff4c58c4c3af6c3a650bb/docs/ABILITY_CATALOG.md).

> **Current owner scope (2026-12-10 AST): 50 mechanically distinct core abilities, implemented in the delivered APK.** See [latest owner decision](OWNER_DECISIONS.md#owner-decision--initial-50-core-ability-apk-scope-2026-12-10-ast). The historical 10,000-record and proposed 100-pilot counts below are not current delivery gates; do not expand the catalog at the expense of integrating and testing the 50. Historical age/chance/preselection statements are superseded by later owner rules. Preserve stable IDs, one core per actor, executable progression and actual gameplay effects; catalog entries alone are not implementation.
