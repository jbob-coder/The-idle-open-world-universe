# GODSEED — text RPG design

Current design baseline: 2026-11-26. This is the new contemporary alternate-Earth, superhuman, novel-style living-world game direction. Development reference modules exist; a complete playable game and Android application do not yet exist. Older branches and their history are not restored or modified.

## Start here

**Agents: [progress-first startup](docs/AGENT_COORDINATION.md#progress-first-execution-and-targeted-reading-2026-11-27).** Read the latest owner directive, current PR/handoff and [implementation readiness #103](https://github.com/jbob-coder/The-idle-open-world-universe/issues/103); inspect the relevant code and tests, then deliver the smallest safe implementation increment. The index below is a reference map, not a mandatory full-repository reading list.

| Document | Purpose |
|---|---|
| [Narrative gameplay](docs/GAMEPLAY.md) | Narrative gameplay |
| [Character status and capabilities](docs/CHARACTER_STATUS.md) | Character status and capabilities |
| [Character creation](docs/CHARACTER_CREATION.md) | Character creation |
| [Loading screen and main menu](docs/INTERFACE.md) | Loading screen and main menu |
| [Human attributes and progression](docs/ATTRIBUTES.md) | Human attributes and progression |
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
| [Ability catalog requirements](docs/ABILITY_CATALOG.md) | 10,000 distinct abilities, respective skill trees and hidden conditions; catalog pending |
| [Playable prototype and platform options](docs/PROTOTYPE_PLATFORM.md) | Functional local vertical slice and selected native Android development direction |
| [Four-peer autonomous development charter](docs/AGENT_COORDINATION.md) | Equal-authority ownership, peer review, safe execution and integration protocol |
| [Agent 01](docs/agents/AGENT_01.md) · [Agent 02](docs/agents/AGENT_02.md) · [Agent 03](docs/agents/AGENT_03.md) · [Agent 04](docs/agents/AGENT_04.md) | Independent activation prompts and branch-specific responsibilities |

## Authority and continuity

**Latest owner decisions (2026-11-26 questionnaire):** [OWNER_DECISIONS.md](docs/OWNER_DECISIONS.md) overrides conflicting older text, especially intentional full-world rewind, non-rewindable Divine Judgement tracking, accurate NPC memory, capped/disableable NPC creation, prepared contextual choices only, and the 10,000-ability requirement. Read it before implementation. Follow-up delegation establishes pregame biological settings, provisional population generation budgets, passive classification and a Node.js-to-native-React-Native development direction. Remaining design choices are delegated within established requirements. Under the latest owner directive (2026-11-27), independent peer review replaces routine human approval; agents are authorized to implement and integrate verified compatible work once applicable technical gates are met.

These files preserve all 19 top-level sections of the previously saved design record, grouped by subject. Within a subject, later dated owner decisions supersede older conflicting proposals. The original issue remains a historical record; future approved changes should be recorded in these version-controlled files. Preserve proposal/example/pending labels; example values are not canon. The original source is [issue #76](https://github.com/jbob-coder/The-idle-open-world-universe/issues/76).

Current character-creation sequence: identity → background → independent field mastery → alignment (Hero, Villain or Undefined). Class and final review remain open. Do not collect, derive or display age. Unawakened characters acquire a single core ability through guaranteed activation of an unused meteorite in a prepared story event, not pregame selection or a shockwave. See [Character creation](docs/CHARACTER_CREATION.md) and [current progression contract](docs/OWNER_DECISIONS.md#current-ability-and-progression-contract-2026-12-01). Preserve the left status bubble and mastery controls.

Current world foundation: Apartment B2, 26 distinct location anchors, 25 explicit routes, no detailed map. Individual stat variation and natural ceiling 20 are approved; progression is experience- and capability-based. Exact progression formulas, combat mechanics, remaining superhuman rules, full local population/economy and verified platform integration remain pending. Spatial rifts connect to other dimensions, provide XP opportunities, may have hidden clearance conditions or time limits, and display a clearance notification only after actual completion. Early classification is unavailable; later technology may enable it. Exit and closure after clearance remain open. First roster, residence anchors, reference work windows and budget scenarios are documented; the shared time/interruptions and warning contract is documented; next define activity durations, NPC scheduling and progression. Actual service availability, counterparty funding and opening state remain pending. Do not assume an engine or import legacy game data.

Currency direction: Credits with clean and dirty balances; NPCs do not automatically know provenance. See [economy](docs/ECONOMY.md) for the approved knowledge rule and proposed perception interaction.

## Latest questionnaire follow-up

The [owner decisions](docs/OWNER_DECISIONS.md) are authoritative, including the latest December 1 rules. No recorded age or aging, no runtime AI, prepared text-only narrative and combat, health as the only numerical combat character stat, one guaranteed meteorite awakening, visible locked techniques, automatic mastery unlocks, meaningful everyday practice, and independent NPC lives. The questionnaire is closed; detailed specifications, peer review and implementation validation remain pending. Earlier contrary decisions are historical only.

## Verification scope

Original design sections are preserved as historical records, subject to later approved decisions. Development-only reference code and tests are present; the latest verified runtime test increment is 97 Node.js checks described in [journal segmentation](docs/WORLD_JOURNAL_SEGMENTS.md). The questionnaire update is documentation only; no runtime tests were rerun. No playable game or Android runtime has been verified.
