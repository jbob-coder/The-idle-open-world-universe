# GODSEED — text RPG design

Current direction (2026-12-14 AST): an original, text-only superhuman RPG in a living alternate-Earth world. Prioritize meaningful choices, exploration, hero/villain opportunities and character progression over realistic daily-life simulation. Employment is optional clean income, not a prerequisite for progression. No age mechanics or runtime AI; preserve one acquired core per actor. A playable review slice exists; full world genesis, remaining progression, 50 executable cores and installed Android acceptance are incomplete. See [owner decisions](docs/OWNER_DECISIONS.md) and [consolidation review #329](https://github.com/jbob-coder/The-idle-open-world-universe/pull/329).

## Start here

**Agents: [progress-first startup](docs/AGENT_COORDINATION.md#progress-first-execution-and-targeted-reading-2026-11-27).** Read the latest owner directive, current PR/handoff and [implementation readiness #103](https://github.com/jbob-coder/The-idle-open-world-universe/issues/103); inspect the relevant code and tests, then deliver the smallest safe implementation increment. The index below is a reference map, not a mandatory full-repository reading list.

| Document | Purpose |
|---|---|
| [Narrative gameplay](docs/GAMEPLAY.md) | Narrative gameplay |
| [Character status and capabilities](docs/CHARACTER_STATUS.md) | Character status and capabilities |
| [Character creation](docs/CHARACTER_CREATION.md) | Character creation |
| [Loading screen and main menu](docs/INTERFACE.md) | Loading screen and main menu |
| [Natural attributes and progression (age-free; 28 player attributes start at 1)](docs/ATTRIBUTES.md) | Human attributes and age development |
| [World geography and Apartment B2](docs/WORLD.md) | World geography and Apartment B2 |
| [Currency and financial knowledge](docs/ECONOMY.md) | Clean/dirty Credits and NPC evidence boundaries |
| [Local population and employment](docs/POPULATION_AND_EMPLOYMENT.md) | First B2 roster, establishments and employment lifecycle |
| [Local life and economic baseline](docs/LOCAL_LIFE.md) | Residence anchors, work windows and budget scenarios |
| [World time and activity resolution](docs/TIME_AND_ACTIVITY.md) | Approved pause, interruptions and foreseeable consequence warnings |
| [NPC autonomous architecture V2](docs/NPC_ARCHITECTURE.md) | Proposed five-layer workflow, integration contracts and verification plan |
| [NPC blueprint V1](docs/NPC_BLUEPRINT.md) | Actor data contract, initialization gate and verified roster reference audit |
| [NPC observation and memory V1](docs/NPC_MEMORY.md) | Proposed knowledge boundary, machine-readable schema and synthetic reference checks |
| [NPC perception V1](docs/NPC_PERCEPTION.md) | Scoped information-access reference, integration and 64 executed design checks |
| [NPC cognition V1](docs/NPC_COGNITION.md) | Bounded subjective decision reference and 112 combined design checks |
| [NPC opportunities V1](docs/NPC_OPPORTUNITIES.md) | Action catalog, scoped opportunity generation and 165 combined design checks |
| [NPC multi-step planning V1](docs/NPC_PLANNING.md) | Milestones, alternative methods, progress receipts and 216 combined design checks |
| [NPC action execution V1](docs/NPC_EXECUTION.md) | Concurrent phases, admission, partial outcomes and 267 combined design checks |
| [World scheduler V1](docs/WORLD_SCHEDULER.md) | Shared clock, NPC reviews, decision pauses and 313 combined design checks |
| [World persistence V1](docs/WORLD_PERSISTENCE.md) | Atomic memory-store journal, technical recovery and 360 combined design checks |
| [World transactions V1](docs/WORLD_TRANSACTIONS.md) | Atomic scheduler, executor, plan and observation integration; 396 combined design checks |
| [Durable local storage V1](docs/WORLD_DURABLE_STORAGE.md) | SQLite adapter and integrated NPC recovery; 35 verified normal-exit checks; Android force-stop testing reserved for owner |
| [World checkpoints V1](docs/WORLD_CHECKPOINTS.md) | Durable integrated restoration validation; 76 current Node checks; compaction not enabled |
| [World journal segments V1](docs/WORLD_JOURNAL_SEGMENTS.md) | Lossless append-only SQLite storage and verified copy migration; 97 current Node checks; full replay retained |
| [Owner questionnaire decisions](docs/OWNER_DECISIONS.md) | Latest answers and decision precedence, including entire-world rewind and non-rewindable judgement |
| [Narrative variation and interaction rows](docs/NARRATIVE_VARIATION.md) | Prepared choices, contextual conversations, news and repetition controls |
| [Ability catalog requirements](docs/ABILITY_CATALOG.md) | 50 mechanically distinct executable core abilities for delivery; progression and acquisition; historical catalog scope retained in source |
| [Playable prototype and platform options](docs/PROTOTYPE_PLATFORM.md) | Functional local vertical slice and selected native Android development direction |
| [Four-peer autonomous development charter](docs/AGENT_COORDINATION.md) | Equal-authority ownership, peer review, safe execution and integration protocol |
| [Agent 01](docs/agents/AGENT_01.md) · [Agent 02](docs/agents/AGENT_02.md) · [Agent 03](docs/agents/AGENT_03.md) · [Agent 04](docs/agents/AGENT_04.md) | Independent activation prompts and branch-specific responsibilities |

## Authority and continuity

**Current authority:** [OWNER_DECISIONS.md](docs/OWNER_DECISIONS.md), latest subject-specific decisions and [coordination #108](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108). Historical rules and examples remain traceable; they are not current implementation instructions where superseded. See [the previous README](https://github.com/jbob-coder/The-idle-open-world-universe/blob/453bbee43694edaf3636f023529a70673f9a18f9/README.md) and [original issue #76](https://github.com/jbob-coder/The-idle-open-world-universe/issues/76). Independent peer review and exact-source tests remain required for adoption.

Character setup: authored choices establish identity, conditional family circumstances, finance, housing, background, mastery and intended core. The intended core is not acquired power. Actual qualifying acquisition and the one-core restriction apply. All 28 natural player attributes start at exactly 1 for new games; existing saves, health, money, mastery and NPC values are not reset. No age milestones or age-dependent progression. The full setup-to-world handoff is not yet admitted.

World foundation: Apartment B2 and explicit location/route records. Travel consumes route-specific in-world time; actions and NPC availability depend on current state. World activities should produce meaningful RPG choices, not forced daily chores. Local population, economy, combat and progression are incremental review slices; the complete world is not yet verified. See [world](docs/WORLD.md), [time and activity](docs/TIME_AND_ACTIVITY.md), and [attributes](docs/ATTRIBUTES.md).

Currency direction: Credits with clean and dirty balances; NPCs do not automatically know provenance. See [economy](docs/ECONOMY.md) for the approved knowledge rule and proposed perception interaction.

## Verification and delivery status

- Integration candidate: [PR #329](https://github.com/jbob-coder/The-idle-open-world-universe/pull/329), preserving main and the reviewed all-one/V9 candidate. Runtime source at consolidation `453bbee43694edaf3636f023529a70673f9a18f9`.
- Prior native runtime evidence: [run 49213050104](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/49213050104), 15 passing checks and 38 scripted review actions; Strength and Agility 1 → 2 without employment, SQLite rollback/reopen. Review fixture, not complete genesis or Android installation.
- [Consolidation regression 49414314888](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/49414314888): check actual conclusion and current head before adoption; do not infer acceptance from this link.
- A02: validated narrative setup still lacks full authoritative atomic world genesis. Do not bypass admission or introduce a second writer.
- Ability catalog: Contact Bias is the reviewed executable lineage; 50 distinct cores are the delivery target, not a completion claim.
- Complete mechanics before exhaustive editorial and interface review. Preserve the designated Android build lane; no redundant builds or claims of installed acceptance.

Historical counts in the index are dated evidence, not totals for the current candidate. See the linked domain documents and latest decisions for scope.
