# GODSEED — Interaction row map and narrative preparation

Status: owner-approved direction (Q20, Q31–34); proposed technical design awaiting review. No live content engine is implemented. Preserve the approved vertical text-only interface, prepared choices, one shared clock, observation boundaries, and atomic Continue.

## Workflow

```mermaid
flowchart TD
 A[Date, location, actor profiles, actual state] --> B[Eligible prepared interaction rows]
 B --> C[Knowledge and feasibility filter]
 C --> D[Novelty and routine filter]
 D --> E[Prepared contextual choices]
 E --> F[Player confirms choice]
 F --> G[Resolve action and NPC response]
 G --> H[Commit time, outcome, history]
 H --> I[Compose original context-specific novel passage]
 I --> J[Update scene/chapter and future opportunities]
 J --> B
```

A row is a reusable action/scene definition, not a fixed speech line. It contains: stable interaction ID, semantic family, actor/target roles, location/time/stage prerequisites, actor knowledge and capability requirements, dialogue intent, alignment/trait/stat influences, eligible responses and consequences, duration, resource/domain effects, observation scope, novelty signature, cooldown and repetition category, narrative source references, and validation status. Result records link row, contextual variant, actor(s), date, state revisions, and actual committed outcome.

### Interaction row map (initial illustrative design, not canon)

| Family | Example prepared choices | Context/response differentiation |
|---|---|---|
| Home and routine | Wake, prepare breakfast, return home, sleep | Routine exception for opening/closing day; condition, weather, obligations alter prose. |
| Neighbor | Greet, ask for advice, help with a task, decline | Prior contact, needs, alignment, trust, available time and knowledge. |
| Shop | Buy, compare, inquire about work, offer help | Stock, prices, funds, seller condition, prior purchases. |
| School | Attend lesson, ask a question, practice, socialize | Enrollment, institution, attendance, teacher, skill, curriculum. |
| Employment | Ask about vacancy, work shift, negotiate, resign | Actual opening, qualifications, employer funds, obligations, rare transitions. |
| Health | Seek help, rest, accept/refuse treatment | Symptoms, knowledge, actual provider, treatment efficacy and costs. |
| Travel | Choose route, board transport, approach destination | Actual access, distance, conditions, schedule and perceived hazards. |
| Society | Join activity, assist, respond to local event | Community history, relationships, personal goals, ongoing events. |
| Conflict | Withdraw, negotiate, defend, use known technique | Contextual combat, actual threat, conditions, observable risk. |
| News | Read relevant report, ask a known NPC about it | Date, available media, report provenance, NPC knowledge; no hidden truth. |
| Repair | Report damage, offer assistance, pay for repair | Ownership, resource budget, ability/skill, actual damage and time. |

### Non-repetition rules

Distinguish identical prose, same semantic interaction, and repeated necessary gameplay action. Do not offer cosmetic rewrites as new gameplay. Maintain per-actor, per-pair and scene history; suppress recently resolved non-routine semantic duplicates unless conditions/outcome materially differ or the player deliberately repeats an available action. Never force a new NPC objective or event just to create variety. NPCs can perform necessary repeated offscreen work, meals and movement; aggregate those activities rather than narrating the same exchange repeatedly. Start/end-of-day routines are explicit narrative exceptions, but vary detail when context differs. Preserve legitimate player access to necessary actions. If no distinct eligible interaction exists, acknowledge the situation and present valid travel/wait/other choices instead of fabricating events.

Proposed novelty metrics: exact normalized output duplicate check, semantic signature (action + roles + purpose + state/outcome change), cooldown/recent-history window, diversity of interaction families, repeated scene audit. Distinct NPC stats and alignment must change credible response selection, not just phrasing. Do not guarantee infinite uniqueness for finite content; require expanding prepared content and meaningful state changes. Chapter labels organize scenes/date transitions; do not make the player follow predetermined plot rails.

### Dialogue and novel composition

Prepare character voice profiles, vocabulary boundaries, known facts, personal history, alignment, traits, relationship values, current concerns, conversation intents, response alternatives, and consequence rules before launch. Select/compose replies from these authored ingredients at runtime rather than fix an entire conversation tree in advance. Knowledge provenance and conversation history gate every response. A given topic can produce refusal, answer, partial answer, advice or follow-up depending on actual NPC state. Do not make an NPC forget a prior conversation or misremember it to create variation. Persist facts and outcomes; prose is a projection of actual committed events. Long paragraphs when meaningful; do not pad uneventful activity or repeat previous descriptions. No free-text input. No runtime AI model or AI service is permitted, including optional, local, free or external generators. All narrative uses bundled, reviewed authored content and deterministic contextual composition of authorized facts. See the latest [owner decision](OWNER_DECISIONS.md#owner-decision--no-runtime-ai-in-any-gameplay-system-2026-11-29).

### Narrative length and prose quality — owner clarification (2026-12-01)

**Requirement:** Use fuller, better-narrated paragraphs so significant gameplay scenes read like an interactive novel rather than a terse action log. Preserve the approved second-person viewpoint, authored choices, and no-runtime-AI rule.

- Develop important scenes through relevant setting details, observable NPC behavior, natural dialogue, consequences of the player's committed actions, and a clear transition toward the next decision. Do not assign unchosen intentions or private thoughts to the player.
- Proposed editorial starting point, not a fixed owner-approved word count: approximately 90–180 words for a substantial scene, with one to three well-developed paragraphs; longer passages are appropriate for major introductions or turning points. Keep routine repeated actions, status notices, and simple confirmations concise. Never add filler solely to reach a word count.
- Use readable paragraph breaks on mobile, keep choices separate from narration, and let the player finish reading before confirming another action. Reading must not advance fictional time.
- Write and review passages and alternatives before release. Runtime selection and approved template substitutions must use eligible authored content and actual authorized state; never fabricate sensory details or outcomes to make a passage longer. No model-generated text or runtime AI fallback.

Illustrative authored scene (not canonical; valid only when the described facts are established):

> You reach the entrance of your apartment building just as the last of the morning rain fades. Water runs along the edge of the pavement, collecting in shallow puddles beside the steps. Across the street, a shopkeeper is trying to move a wooden crate beneath the awning. She sets it down when you approach and raises a hand to get your attention.
>
> “Do you have a moment?” she asks, glancing back toward the shop. “I could use some help with this.” The crate remains where she left it. You have not agreed to anything yet, and the street ahead is still open. You can stop to ask what she needs, offer to help, or continue toward your original destination.

Acceptance: manually review substantial authored scenes for narrative coherence, specificity, pacing, continuity, distinct NPC voices, meaningful decision transitions, and absence of invented state or repetitive padding. Check routine actions for brevity and ensure reading does not commit actions or advance the clock. This is a documentation requirement and editorial proposal, not proof that current gameplay prose has been rewritten or tested.

### Combat interaction versus novel-style life — owner clarification (2026-12-01)

**Owner direction:** Godseed combines brief, highly interactive RPG battle mechanics with richer, pre-created novel-style narrative flows throughout life outside combat. The world must feel credible and lived in, with sufficient authored detail and continuity. This is a text-only experience with no runtime AI.

| Context | Presentation and interaction |
|---|---|
| Active combat | Short, clear outcome descriptions and frequent meaningful tactical choices. Present relevant observable threats, available techniques and consequences; preserve contextual combat depth (attributes, distance, timing, anatomy, environment, reflexes and experience). Do not force long prose between ordinary tactical decisions. |
| Daily life, exploration, work, training and social interactions | Prepared narrative sequences with developed second-person passages, grounded detail, natural dialogue and contextual choices. Retain actual RPG progression and feasibility; not just decorative narration or a fixed chapter sequence. |
| Combat entry and aftermath | Authored transitions establish the situation and describe actual consequences, including persistent injuries, relationships, reputation and other effects when applicable. Return naturally to life or the next eligible scene. |

Proposed implementation approach (subject to review): use reusable authored scene modules containing entry conditions, narrative passages, decision points, valid responses/outcome rules, and exit/continuation conditions. Prepare enough location, character, historical, social and event facts to support credible prose. Bind each passage to observable world state, the NPC's knowledge and schedule, and actual prior outcomes. Multiple authored alternatives and conditional transitions should support different lifestyles and decisions; if no eligible branch exists, use a valid authored fallback or allow other feasible actions. Do not fabricate facts, generate text with AI, or force the player down a story path to fill gaps.

Both presentation styles use the same persistent simulation, character attributes, inventory, relationships, clock, and confirmed-action pipeline. Switching presentation style does not reset state, grant rewards, advance time merely by reading, or change the underlying combat resolution rules. Detailed UI layout, content quantity and specific story premise are not established by this clarification.

Acceptance: review a continuous playable sequence from ordinary life through a conflict, multiple tactical decisions and the aftermath. Verify that combat remains concise and interactive, non-combat passages are substantive and consistent, choices remain meaningful, and committed outcomes persist across both contexts. Review authored content coverage across distinct lifestyles rather than relying on cosmetic variants alone. No gameplay implementation or test pass is claimed here.

### Text-only combat and spatial continuity — owner clarification (2026-12-01)

**Mandatory:** Combat is exclusively text-based, with selectable textual actions. Do not introduce a 2D/3D battlefield, character models, animated combat, visual position markers, graphical tactical maps or a visual combat-stat HUD. The narration must communicate the space clearly enough that the player can understand and act without a visual representation. This clarification does not remove the underlying RPG attribute mechanics or the separately established character-status interface; Owner clarification, 2026-12-01: only health is shown as a numerical combat statistic. Use the player's current/max health as the textual display (consistent with the approved status model); no enemy numeric health or other attribute readouts during active combat. Describe observed injuries, fatigue, threats and positioning in prose. Known distance and other situational measurements are not character-stat readouts. Other attributes still inform actual combat resolution and the ordinary character status interface remains separate.

- At encounter entry, establish relevant observable surroundings: relative directions, approximate or known distances, accessible paths, obstacles, elevation and available space as applicable. Use a consistent reference frame and distinguish the player's facing from fixed landmarks.
- After each committed action, describe material changes in positions, orientation, range, obstructions and observable physical condition before presenting the next feasible choices. Do not silently relocate actors, reset distances or imply movement that did not occur.
- Keep ordinary combat passages concise. Use concrete spatial language and describe outcomes in a causal sequence, rather than relying on numerical stat readouts to communicate the encounter.
- Proposed engineering approach: maintain authoritative non-rendered spatial state and validate reach, traversal, line of sight and obstacles before resolution. Render only actor-authorized facts through prepared narrative alternatives and permitted factual substitutions. Exact distances are shown only when known; uncertainty is described honestly. No runtime AI.
- Illustrative text (not a canonical encounter): “Your opponent stands about three metres ahead, near the doorway. A table blocks the passage to your right; the space to your left is clear.” Choices may include stepping left, retreating or attempting an eligible technique. If a leftward step is committed, the following passage must describe the updated relative positions consistently. No diagram is required in the game.

Acceptance: replay an authored encounter with multiple movements and changed facing, and verify the narration against committed spatial state, knowledge boundaries, action eligibility, and saved/restored positions. A player should be able to identify the relevant positions and routes from text alone. Verify absence of visual battlefield dependencies. This is a documentation update; implementation and gameplay testing remain pending; health-only presentation is decided.

### Context-dependent available choices — owner clarification (2026-12-01)

The owner requests changing the available options themselves, rather than changing the buttons. Interpret this as context-dependent action content: do not present a fixed generic action menu across different narrative or combat situations. Preserve the existing text-only choice and Continue controls.

- Each decision point selects from authored action alternatives using current location, observable threats, relative positions, character capabilities, equipment, NPC availability, prior choices and committed world events as applicable. Reevaluate after each confirmed action or relevant committed state change.
- Write concrete, situation-specific labels that identify the intended action and target. When circumstances change, introduce newly eligible choices and remove those no longer available. Preserve useful repeatable actions while they remain relevant; do not randomly rotate options or merely rephrase identical actions to simulate variety.
- Proposed safeguard: keep displayed choices stable while reading or selecting; revalidate against authoritative state at confirmation, explaining any invalidation instead of silently substituting a different action. Selection alone does not advance time or commit effects. Preserve authored content, knowledge boundaries and no runtime AI.

Illustrative noncanonical example: at a distance from an opponent near a doorway, options may include moving behind nearby furniture, calling for help or attempting to leave through an accessible exit. If the opponent approaches and blocks the exit, the eligible actions may instead include stepping back into clear space, attempting to disengage or using an available close-range technique. Each option requires its actual prerequisites; neither menu is universal.

Acceptance: compare authored choices before and after meaningful state changes in both combat and ordinary life; verify actual action differences, eligibility, repeatable necessary actions, stable pending selection and no hidden-state leaks. No UI or runtime code change is claimed by this documentation.

### News preparation

Author date/stage-aware event families, news source profiles, report templates, fictional organizations/locations, relevance filters, claim provenance and audience rules. Actual world events produce current local reports; prepared historical/background news can establish setting before the opening date. Distant regions may have original off-map reports explicitly distinguished from playable areas. News can carry unverified claims or misinformation as attributed content, not objective world state or false NPC memories. Selection uses actual fictional calendar, event occurrence, relevance to local NPCs/characters, hero/villain status and stage; no announcement of future event as fact. Use a world-event ledger and separate report IDs. Avoid duplicate articles except materially new developments. Actual map coverage and opening calendar remain pending.

## QA gates

Verify eligible choices only; no hidden knowledge leakage; no repeated Continue; no identical non-routine dialogue in repeatable scenarios; meaningful response/outcome diversity under changed NPC profiles; preserved legitimate routine actions; no fabricated world events; source-linked chapter prose; date-correct news; save/rewind restores appropriate history and novelty state. Review a playable multi-day sample manually for prose quality and experience flow. No implementation, generated narrative corpus or tests completed in this document.

## Final questionnaire — perspective examples and reduced-detail simulation

The following passages are illustrative, not new canonical events. All describe the same moment: a rainy morning, a nearby shop, and a shopkeeper asking for help before school.

First person:
I stepped outside and found the street still wet from the morning rain. Across the road, the shopkeeper was struggling to move a crate beneath the awning. When she noticed me, she called out and asked whether I had a moment to help. I had time before school, but not much.

Second person:
You step outside and find the street still wet from the morning rain. Across the road, the shopkeeper is struggling to move a crate beneath the awning. When she notices you, she calls out and asks whether you have a moment to help. You have time before school, but not much.

Third person:
The young character stepped outside and found the street still wet from the morning rain. Across the road, the shopkeeper was struggling to move a crate beneath the awning. When she noticed the character, she called out and asked whether there was a moment to help. School would begin soon.

Selectable perspective would render the same committed facts through the chosen grammatical viewpoint without changing simulation outcomes. Recommendation: second person by default, subject to owner choice, because it supports direct control while preserving a novel-like presentation. Avoid inventing the player's thoughts and intentions in any viewpoint. The prepared choices remain identical: offer help, decline politely, or continue toward school. No action is committed by reading the passage.

Q7: preserve preauthored dialogue response and consequence rules; some outcomes are decided beforehand, subject to actual conditions. Exact numerical versus qualitative preview remains open. Q10: use reduced-detail simulation for distant actors, with outcome-only records for routine irrelevant detail while retaining significant events, acquired evidence and causal effects. The authoritative world state is not replaced by narration. No automatic forgetting or loss of significant history. Promote relevant activity to full resolution when it affects the local scene, commitments, relationships, economy, health, safety or knowledge access.

## Final owner clarifications — perspective and dialogue preview (2026-11-27)

Second-person narration is selected for the game. Preserve long context-specific novel passages, prepared choices and player agency. Do not narrate an unchosen action or private thought as fact.

Owner approves numeric relationship consequence previews. Show an exact change when established by a prepared, currently feasible option; otherwise identify conditional outcomes or honest ranges without exposing inaccessible NPC information. For example, "Offer to help — Trust +5" is an illustrative fixed preview, not an approved universal reward. A selected option is still an intent, not a committed outcome. Validate the actual context and resolve it once on Continue. Do not repeatedly grant the same reward merely by selecting a repetitive dialogue option. See [OWNER_DECISIONS.md](OWNER_DECISIONS.md).

## Alternative combat resolutions — owner clarification (2026-12-01)

Combat must support surrender, negotiation and escape as meaningful alternatives to fighting until victory or death. Proposed design: distinguish an attempted action from a committed encounter outcome. Surrender can be accepted or refused; negotiation can produce a truce, agreement, refusal or renewed conflict; retreat or escape depends on actual routes, movement capability, obstacles and opponent behavior. NPCs can initiate or respond independently according to their circumstances. Use authored text and feasible contextual choices; do not expose hidden intentions or guarantee success. Preserve injuries, relationships, obligations and other actual consequences after an encounter ends. A failed attempt need not end combat; resolve elapsed fictional time and the response once. Acceptance: exercise successful and unsuccessful nonlethal resolutions, unavailable routes, autonomous NPC decisions, and persistence across save/load. No exact probabilities, runtime implementation or test results are established by this note.

## Persistent combat memories and social consequences — owner clarification (2026-12-01)

NPCs must retain significant combat experiences and use them in subsequent relationship decisions, reputation updates and available authored interactions. Proposed integration: link committed encounter events to actor-scoped observation receipts and persistent memories; use actual accessible evidence, prior relationship, personality and current circumstances to select applicable pre-authored consequence rules. For example, an opponent who was spared may subsequently cooperate, avoid the player or remain hostile depending on their own motives; mercy does not guarantee friendship. Witnesses and recipients of reports can react only to information they actually acquire. Preserve report provenance and distinguish personal relationships from wider reputation; never broadcast private events automatically. Do not invent false memories, automatically forget significant events or disclose hidden NPC intentions. Apply social consequences once per relevant committed event and preserve them across saves. During combat retain health-only numerical character-stat presentation; outside combat preserve approved dialogue consequence previews and status interfaces. Acceptance: compare participant, witness and uninformed NPC responses; verify distinct future choices, evidence-dependent reputation, persistence and no duplicate effects. No numerical balance, implementation or test pass is claimed.

## Reconciliation and evolving relationships — owner clarification (2026-12-01)

Support former enemies becoming friends, allies or companions through meaningful interactions over time. Proposed design: preserve historical hostility and actual experiences while allowing current trust, respect, grievances and willingness to cooperate to evolve independently. Prepared dialogue, peaceful encounters, agreements and shared experiences may create opportunities for reconciliation when circumstances permit. An NPC may refuse, cooperate without friendship, or later withdraw from an alliance or companionship according to their independent goals and history. Do not guarantee a linear relationship progression, erase previous injuries or memories, or reward repetitive interactions without substantive effects. Distinguish friendship, alliance and voluntary companionship rather than treating them as interchangeable. Apply effects only after committed actions; persist relationships and decisions across save/load. Acceptance: demonstrate a credible reconciliation path, a refusal path and continued memory of prior conflict; verify authored choice eligibility, voluntary cooperation and no duplicated relationship gains. Exact thresholds, companion-system contracts and gameplay tests remain pending.

## Companion autonomy — owner clarification (2026-12-01)

Companions remain autonomous NPCs with their own lives, jobs, relationships and objectives. Proposed design: represent companionship as a voluntary relationship and scoped cooperation commitment, not a permanent follow command or ownership transfer. An NPC can accept, decline, postpone or end participation based on its own goals, commitments, condition and available time. When not accompanying the player, it continues its ordinary simulated activities; no teleportation, duplicated actor, frozen livelihood or automatic schedule override. Invitations, agreed meetings, shared activities and departures use prepared contextual choices and actual committed outcomes. Preserve actor knowledge, persistent identity and relationships, one fictional clock, text-only presentation and no runtime AI. Acceptance: verify a companion continues independent work while apart, can decline a conflicting request, joins an eligible agreed activity and resumes independent life afterward, with consistent save/load and no duplicated time or rewards. Exact scheduling, cooperation and companion interface contracts remain pending; no runtime changes or tests are claimed.

## Government awakening screening and hero education — owner clarification (2026-12-01)

The owner establishes government screening after an unauthorized or otherwise discovered awakening. The government assesses the character's alignment at that point and may direct hero-aligned candidates into formal hero education, with graduation leading to recognized professional hero status and improved earning opportunities. Villain-oriented or dangerous candidates may instead face imprisonment, restrictions on activities, or monitoring. These are in-world institutional responses, not an automatic global alignment-based status transition. Proposed reconciliation with existing legal and knowledge rules: distinguish actual alignment from the government's assessment, use available evidence and applicable law rather than hidden stats or omniscience, and distinguish unlawful fragment possession, threat classification, criminal guilt, enrollment, graduation, and professional licensing. Screening is an authored story interaction, not an age-based gate or separate visual game mode; institutions must first learn of the awakening and actually conduct the assessment. Hero admission does not itself confer graduation, mastery, a license or guaranteed salary; authorized hero work can offer better pay under the economy and qualification rules. Neither choosing Villain alignment alone nor possessing a powerful ability automatically proves criminal conduct; the fictional government's specific detention criteria, restrictions, oversight and appeal process remain to be designed; neutral/undefined characters may remain civilians under supervision as specified in the latest clarification. Preserve player agency, independent NPC decisions, ongoing calendar, no recorded age, and pre-authored choices with no runtime AI. Earlier unapproved universal age-18 school/awakening gates remain superseded. Documentation only; implementation and runtime tests remain pending.

## Supervised civilian path after awakening — owner clarification (2026-12-01)

The owner confirms that awakened characters assessed as neutral or undefined may remain ordinary civilians under government supervision, without compulsory hero academy enrollment or a forced hero career. Preserve their ability to pursue ordinary life, employment, relationships and training subject to applicable restrictions. Proposed safeguards: distinguish assessed alignment, legal status, actual conduct, professional authorization and supervision; do not equate neutral alignment with criminality or grant authorities hidden character knowledge. Use pre-authored screening and follow-up interactions triggered by actual knowledge and events, with equivalent applicable rules for NPCs. A later assessment or voluntary hero application may be possible under the established licensing system; precise eligibility, supervision terms, duration, review and enforcement remain unresolved. No separate alignment category is introduced by this wording. Documentation only; gameplay implementation and runtime tests remain pending.

## Dynamic character alignment — owner clarification (2026-12-01)

The owner confirms that character alignment can change over time based on decisions and behavior. Initial alignment is not a permanent class, forced career, or immutable moral designation. Apply to players and autonomous NPCs. Proposed design: resolve changes through reviewed authored consequence rules linked to meaningful committed actions, sustained patterns of conduct and relevant experiences; retain prior alignment history and prevent repeated trivial actions or canceled selections from farming changes. Keep actual alignment separate from public reputation, legal status, institutional assessment and professional license. Changes may alter eligible narrative choices and future relationships or career opportunities, but authorities must obtain evidence and reassess through actual in-world events before changing official treatment; alignment changes do not erase criminal records, obligations or prior experiences. Preserve the supervised civilian path and one persistent world, no age tracking, and no runtime AI. Exact transition thresholds, weighting and reassessment criteria remain to be designed; visibility follows the latest post-action alignment disclosure rule. Documentation only; runtime implementation and tests remain pending.

## Post-action alignment disclosure — owner clarification (2026-12-01)

The owner confirms that the player may discover alignment changes through the story or by checking their own character status after taking an action. Present the resulting current alignment in the existing status interface after committed action resolution, and reflect relevant changes through eligible authored narration and character responses. Proposed presentation safeguard: do not interrupt ordinary narration with automatic alignment-change popups or expose numerical alignment adjustments before a decision; preserve separately approved relationship consequence previews and foreseeable legal or physical risk warnings. Status inspection alone does not advance fictional time or change alignment. Do not disclose hidden NPC alignment or imply public or government knowledge solely because the player's status changed. Preserve health-only numerical combat presentation and separate ordinary status access. Exact alignment thresholds and weighting remain pending. Documentation only; no gameplay implementation or runtime tests are claimed.

## Ending government supervision — owner clarification (2026-12-01)

The owner confirms that government supervision can end when an awakened character consistently demonstrates responsible behavior. Proposed implementation: an authorized institution reviews evidence of actual conduct and compliance with applicable conditions through an eligible pre-authored story event; successful review can reduce or terminate supervision. Do not automatically release a character because hidden alignment changes, a fixed number of days elapses, or trivial repeated actions increase a score. Preserve the actual supervision decision, conditions, review history and effective date, separately from criminal records, licenses and general law. A former supervised civilian may pursue ordinary life without compulsory hero training; future supervision requires a new applicable basis and actual institutional action. Apply equivalent rules to NPCs. Review intervals, evidence requirements, appeal procedures and numerical thresholds remain open. No runtime implementation or tests claimed.

## Concealed awakening and ordinary civilian life — owner clarification (2026-12-01)

The owner confirms that players can conceal their superhuman abilities from the government and continue living an ordinary life. Awakening alone must not automatically register a character, trigger government screening or impose supervision. Proposed implementation: preserve separate actual awakening state, actor-specific knowledge, and official registration or assessment state; discovery or voluntary disclosure occurs through eligible authored story events and actual evidence. Maintain the same applicable knowledge boundaries for autonomous NPCs. Ordinary employment, relationships and training remain available subject to actual circumstances. Concealment does not guarantee permanent secrecy, legal immunity, or exemption from applicable reporting obligations; the latter remain to be specified. If authorities discover the awakening, apply the established screening and institutional response rules without automatically inferring criminal guilt or hidden alignment. Persist actual disclosures, observations, and institutional decisions across saves; no runtime AI or age tracking. No gameplay implementation or runtime tests claimed.
