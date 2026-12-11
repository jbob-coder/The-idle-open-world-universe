# GODSEED — First ten-chapter narrative arc
2026-12-11 AST. Documentation only. Proposed chapter content; owner confirmed mystery direction, with "last option" provisionally interpreted as allowing relevant free-roam milestones to advance chapters. Exact mystery cause, awakening scene and interpretation of unclear phrase "the 25" remain unconfirmed. No mechanic changes.
## Narrative contract
The main narrative objective is to investigate the mystery surrounding the cosmic phenomenon and its consequences. The story is pre-authored, text only, with prepared choices and conditional outcomes. No audio, artwork or runtime AI. Free roaming, ordinary work, training, relationships and exploration remain available independently of story progress. Chapters organize the main narrative, not mandatory daily schedules. Relevant free-roam accomplishments can satisfy authored story conditions; merely passing days or repeating unrelated work must not unlock discoveries. World events continue under shared clock; missed opportunities may require alternative authored paths. No fixed protagonist morality, forced combat, guaranteed power, invented NPC knowledge, or repeated cosmic event. Preserve latest age-free and one-core-ability decisions and actual meteorite eligibility rules. Do not import bridge awakening or other projects' canon.
## Grounding
Existing opening: Apartment B2, upper-floor landing, lobby. Existing documented geography: residential street, town services, grocery, community clinic, repair workshop, coastal road and fishing harbor. Verify live route admission and NPC availability before using them. Sources: mobile/b2_introduction.mjs; docs/WORLD.md; docs/NARRATIVE_VARIATION.md; docs/OWNER_DECISIONS.md; PR #325 at observed head 4e038d067dd33fe7998b5b8cd7ad79d77ff444ae. No new routes or named NPCs assumed.
## Chapter plan (proposed titles and plot, not canon)
| ID | Chapter | Main objective | Entry / completion | Free-roam integration |
|---|---|---|---|---|
| C01 | An Ordinary Morning | Establish ordinary life and notice the first verifiable sign of an unusual event | Existing B2 opening; complete on actual observation or credible report | Explore building, rest, work when available; alternative report if missed |
| C02 | The Unfamiliar | Determine what is known about the phenomenon | First clue; complete after acquiring a relevant corroborating fact | Meet residents or follow available public reports; no mandatory NPC |
| C03 | Across the Settlement | Investigate how local people and services were affected | Corroborated clue; complete after documenting a relevant local consequence | Grocery, clinic or workshop if accessible; ordinary work can reveal a clue when authored |
| C04 | Fragments of Evidence | Establish a credible link between unusual material or effects and the phenomenon | Local consequence; complete with verified evidence or a documented alternative source | Explore known areas, trade or seek testimony; no guaranteed meteorite |
| C05 | A Changing World | Discover how emerging abilities affect ordinary life | Relevant evidence; complete after witnessing or learning of a consequential ability event | Training or eligible awakening may supply evidence, but unawakened path remains viable |
| C06 | Conflicting Accounts | Compare incompatible explanations without assuming any is true | Ability-related evidence; complete after comparing credible sources | Relationships, work, visits and social choices may reveal different information |
| C07 | Toward the Coast | Follow a lead to the coastal corridor or harbor when accessible | Actionable lead; complete by investigating it or obtaining a valid substitute | Existing routes, actual travel costs, NPC schedules; no forced travel or invented shortcuts |
| C08 | The Price of Knowledge | Decide how to respond when others have competing interests in the evidence | Coastal lead resolved; complete through an authored decision and committed consequence | Negotiate, cooperate, withdraw or investigate another route as feasible; no forced fight |
| C09 | The Missing Connection | Combine discovered facts into a supported explanation of the local mystery | Prior evidence and decision; complete when required evidence predicates are met | Free-roam discoveries can satisfy predicates early; no hidden truth revealed automatically |
| C10 | Beyond the First Answer | Resolve the local story arc and expose the next credible question | Evidence synthesis; complete through an authored resolution with persistent effects | Continue ordinary life and optional exploration after the arc; ultimate cosmic cause not fixed |
## Shared progression and presentation
```mermaid
flowchart TD
 A[Story / ordinary life] --> B[Available contextual actions]
 B --> C[Validated committed outcome]
 C --> D[Update shared world and knowledge]
 D --> E{Authored chapter condition met?}
 E -->|No| A
 E -->|Yes| F[Append chapter transition and objective]
 F --> A
```
Display current main objective in narrative at relevant moments; journal may retain known objective and evidence when its design is approved. Do not add a permanent objective button or change approved story/Character/navigation layouts. Combat and NPC actions use same compact bottom action dimensions as story; exact shared metrics need source reconciliation and Android validation. NPC interaction catalogs derive from actual role, knowledge, relationship, current activity and authored availability, with distinct dialogue response variants; fifteen written voices not confirmed as a numeric requirement. Preserve refusals and independent NPC schedules.
## Content record and acceptance
Each chapter needs stable ID, prerequisites, entry passage, objective, eligible interactions, authored response variants, alternative/missed paths, evidence IDs, outcome conditions, world effects, next chapter dependencies and persistence checks. Author full prose after plot review. Validate ten unique IDs, connected prerequisite graph, no circular deadlocks, alternate unawakened path, free-roam milestone eligibility, no hidden knowledge, no duplicate rewards or event reruns, save/load restoration, and continued play after C10. These are proposed acceptance checks, not executed tests. The file is a story blueprint, not ten finished playable chapters. Exact plot cause, NPC casting, dialogue corpus, branching scripts, runtime availability and balancing are pending. No gameplay edits, merge, build or APK.
