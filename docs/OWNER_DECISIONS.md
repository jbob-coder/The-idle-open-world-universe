# GODSEED — Owner questionnaire decisions, 2026-11-26

Authority: owner answers to questions 1–39 in the project conversation. This record supersedes conflicting earlier proposals in the relevant subject documents. It does not activate systems, select a final platform, change existing save data, or approve unspecified balance values. References to "chapter" below mean novel presentation rather than mandatory story progression. The separate design documents linked below contain engineering proposals, not additional owner approvals.

## Decision register

| Question | Recorded decision |
|---|---|
| 1 | Both natural births/immigration and procedural generation for newly discovered regions, with coherent histories. |
| 2 | All listed modes: NPC-led building and organization formation from needs/resources, conditional opportunities, and major world events. |
| 3 | Combine causally emerging and random world events. |
| 4 | NPC ambitions may change depending on circumstances; not mandatory or constant. |
| 5 | Personality evolves with experience, relationships, trauma and age. |
| 6 | No simulated forgetting, misremembering, misunderstanding or deliberate generation of false beliefs as a normal memory mechanic. Preserve accurate records of acquired information; no omniscience. See memory clarification below. |
| 7 | NPCs may refuse duties, leave jobs, commit crimes or disobey based on their own circumstances and judgment. |
| 8 | Unanswered; exact biological need list remains open. Previously approved injury/health rules remain. |
| 9 | Natural recovery, medical treatment and applicable superhuman healing. |
| 10 | Aging, possible physical decline, retirement and natural death. Preserve the existing age-40 plateau; do not impose an automatic universal decline at 40. |
| 11 (additional population instruction) | NPC creation can be stopped or disabled; creation must respect a finite population limit and occur only below that limit. Exact count, scope, and treatment of natural births remain open. |
| 11 (combat) | Full contextual combat: attributes, distance, timing, anatomy, environment, technique, reflexes, experience. |
| 12 | Same ability may manifest differently by individual; shared ability types are rare. |
| 13 | NPCs may independently discover new techniques/combinations, rarely. |
| 14 | Delegated to assistant: experience improves judgment, reaction selection and technique efficiency through relevant practice, independently of general level; no automatic success or time reversal. Numeric formulas pending. |
| 15 | Destructible structures can be repaired. Mark damage; settlements spend resources to repair, or a character with a relevant ability may perform repair. No guaranteed irreversible destruction. |
| 16 | Combine reference prices/wages with dynamic supply/demand, scarcity, production, transportation, competition and business economics. Implement incrementally; no arbitrary infinite funds. |
| 17 | NPC job search, negotiation, resignation, promotion and founding businesses are permitted but rare as changes/events, not forced each review. Frequency pending. |
| 18 | Buying, renting, selling, inheritance and loss of property. |
| 19 | Keep banks simple; preserve approved code-protected storage. No complex loans, investments, interest or insurance required for initial scope. |
| 20 | Multidimensional relationships based on individual history and context. Create interaction row map and prohibit repetitive interaction/narration patterns. Create 10,000 abilities, respective skill trees and hidden conditions (full catalog deliverable pending). |
| 21 | NPCs may form relationships, marry, have children, separate and establish households. |
| 22 | Distinct reputation bars for individual, community, organization, region and public/media scope, with separate balanced limits and evidence-dependent changes. |
| 23 | Different fictional crime types have distinct evidence and enforcement paths. Some require investigation; others may be handled differently based on case. Show player observable warning/evidence/flag indicators, never inaccessible investigative details. |
| 24 | Early-age player starts follow school and high school; university if eligible/possible, then employment or other available paths. Age 18 is a notable awakening milestone; awakened characters may attend a hero university. No automatic universal awakening or admission is inferred. |
| 25 | Qualifications may be required for some roles, with other legitimate approaches possible. |
| 26 | Overtraining risks diminishing returns, fatigue, injuries and lasting consequences; a small chance of permanently active passive ability unlock. Preserve one core ability; passive classification and unlock rules need clarification. |
| 27 | Rifts arise from a combination of random, world-condition and unknown causes. |
| 28 | Lower/middle rifts need not have full civilizations; higher-energy/higher-level rifts may contain complex ecosystems/civilizations. Mark advanced scope COMING SOON. |
| 29 | Creatures can grow, reproduce, migrate and develop independently while rifts remain open. |
| 30 | Stabilized rifts may become permanent, very rarely and later in the game. |
| 31 | Prepared contextual choices only; no free-text/free-style actions. Narrative information and documentation must be developed before implementation continues. |
| 32 | Long novel-style paragraphs when appropriate; distinct chapter/scene content and varied experiences. Routine start/end of day may repeat; abundant diverse context-sensitive activities in between. Chapters organize narrative, not forced paths. |
| 33 | No fixed predetermined conversation sequence or identical repeated output. Conversation outcomes and phrasing depend on NPC profile, alignment, stats and context. Prepare and document dialogue ingredients and resolution beforehand. |
| 34 | Prepare news content/rules before game start; date, game stage, relevance, local NPCs, actual heroes/villains, events and geography determine selection. Distant-world reports can suggest scale beyond built locations without representing those places as playable. Exact map scope and news coverage pending. |
| 35 | Ordinary confirmed loading restores the entire world to its saved state, within the same original world seed; the god watches reload behavior. Supersedes prior no-intentional-rollback recommendation. |
| 36 | Reload-abuse tracking persists outside rewindable state and resets after 15 actions without regression. |
| 37 | Delegated to assistant: use the stuck detection design below; offer optional reset after 18 qualifying rounds. |
| 38 | First playable prototype must support working systems around the player, diverse available actions, and evaluation of narrative quality and experience flow. No fixed choice of A/B/C; scope is a functional local slice. |
| 39 | Owner requests platform options and reasons, not a final platform selection. |
| 40 | No question or answer supplied; no decision inferred. |

## Clarifications and delegated design

### Population
Proposed capacity contract: configure a finite limit on generated/active population, reserve capacity atomically before generation, enforce the disable switch at the creation boundary, and preserve every established identity. No forced deletion, despawn, or killing to free space. Distinguish historical/deceased records from live population. Owner must decide exact cap, whether it is regional/global, and how births/immigration behave at the cap before final implementation. Disable stops creation, not existing NPC life.

### Memory and news
Q6 overrides earlier proposals allowing memory corruption, forgetting and automatically false beliefs. Accurate memory of an observed report does not make its content an authoritative fact: rumor/misinformation may exist as attributed content per Q34, without changing actual events or inventing a memory. Unknown and unverified claims remain unknown; no automatic promotion to fact. Dialogue uses what the actor actually knows. No AI mind-reading or hidden-truth access.

### Experience and passive unlock
Q14 delegated: relevant successfully resolved experience improves judgment and efficiency within skill/condition limits; different task types build distinct proficiency. Failed attempts may teach observed information, not grant arbitrary skill or resource bonuses. Overtraining passive unlock must be rare, condition-based and compatible with the one-core-ability rule. Proposed distinction: a permanent trained passive trait is not a second superhuman core ability; whether a passive can itself be superhuman and its permitted scope remain to be decided. Preserve no new stamina/mana meter. Exact rates are not approved.

### Saves, judgement and stuck detection
Owner Q35 resolves ordinary load scope: three save slots, erase one explicitly before creating a fourth, two confirmations, entire simulation restored to chosen snapshot, including date, NPCs, relationships, economy, objects, RNG and activities. One seed/universe. Technical crash recovery remains separate from intentional Load. Preserve non-rewindable god ledger, slot-management metadata and selected authoritative timeline pointer outside the rewindable simulation. Archived future records may be retained for diagnostics but must not affect restored characters or duplicate assets. Existing journal API currently cannot implement this policy; design separate branch/epoch identity and save-slot snapshot contracts before changing it.

Existing warning at 8 qualifying repetitions of the same reload and death after 20 more (28 total working interpretation) remain. Q36: reset after 15 actions without regression. Recommended technical definition (delegated safeguards, not new balance rule): count successfully committed meaningful forward gameplay actions after the last regression, exclude UI navigation, reading, canceled choices, retries, technical recovery and deliberate no-progress spam; a regression interrupts this streak. Track stable save/encounter identity, not mutable slot number. Judgement death should not be erasable by reloading the penalized character; exact enforcement after death and change of character requires review. No new penalty for routine recovery. No forced process termination.

Q37 delegated: count a committed gameplay round only if the actor is at the same blocked location/encounter and a legitimate attempted action cannot make meaningful progress because of unresolved obstruction, invalid navigation, or lack of a viable path. Reset the streak when progress occurs, the obstruction clears, or encounter changes. Exclude voluntary sleep, reading, study, work, waiting, menus and technical retries. After 18 qualifying rounds offer optional reset to the previous save point; no automatic rewind. Proposed exemption from abuse tracking for a verified stuck-recovery reset, to avoid punishing a genuine blocker. Log cause and checkpoint identity. Exact meaning of repeated but productive actions is covered by variation rules, not stuck detection.

## Documentation and implementation gate

- [Narrative variation and interaction row map](NARRATIVE_VARIATION.md)
- [Ability catalog requirements and skill tree architecture](ABILITY_CATALOG.md)
- [Prototype scope and platform alternatives](PROTOTYPE_PLATFORM.md)

Do not resume gameplay coding until the owner has reviewed the documentation and the remaining blocking design choices are resolved or explicitly delegated. Existing reference work, data and history are preserved. No implementation or runtime testing is claimed by this decision record.

## Follow-up owner decisions — delegated design

The owner requests biological-need options before starting the game and delegates the population limit, permanent passive classification and development platform. The numbered "10." in the follow-up is interpreted as the next question number, not a maximum population of ten; the owner may correct this interpretation.

- Q8: provide a pregame simulation settings screen for biological needs. Proposed options: hunger, thirst, sleep, fatigue, hygiene and mental-health simulation. Illness, localized injuries, age development and death retain previously approved core mechanics. Present clear explanations and sensible defaults. No requirement to expose a new stamina/mana resource. Whether optional settings apply to the player alone or the entire simulated world remains a follow-up question; do not implement until resolved. Store the chosen settings with the world/character configuration as appropriate, not in disposable cache.
- Population (delegated initial engineering choice): start with the 12 documented NPC reference profiles after they pass activation checks. Use a configurable global living-NPC creation cap of 128 and a per-region generation budget of 32 for the first prototype. These are provisional engineering limits, not canon population figures or measured performance limits. Count living NPC identities, including offscreen living NPCs, separately from the player and deceased history. Reserve capacity for scheduled births or arrivals before committing them; creation disable and global/region generation checks apply to new admissions. Existing NPC travel and activity are not blocked by the generation budget; never delete established actors or force deaths to make room. Defer new creation at the limit; protect accepted birth commitments from later settings changes. Existing reference executor has a separate 256-actor implementation ceiling and cannot yet dynamically add actors. Benchmark and revise before larger-world release.
- Permanent passives (delegated): allow both natural trained traits and permanent modifiers of the actor's own acquired core ability. Natural traits remain within natural attribute limits; superhuman modifiers remain bound to the one existing core ability. Passive unlocks are rare, evidence-based, nonrepeatable for the same milestone, and cannot grant an unrelated second core ability. No numeric chance or guaranteed reward for harmful overtraining. Exact balance needs tests.
- Platform (delegated): choose a platform-neutral JavaScript/TypeScript simulation core, Node.js development prototype first, followed by native React Native/Expo Android UI with SQLite adapter. No HTML/WebView game medium. Verify SDK compatibility, actual device performance and native storage behavior before finalizing release dependencies; use Kotlin as fallback only if evidence warrants a change. No paid services assumed. Owner-only Android force-stop testing remains mandatory.

The remaining questionnaire is limited to at most ten high-impact questions per owner request. Gameplay coding remains paused for the documentation-first gate; delegated decisions are not implemented in this update.

## Final questionnaire — partial owner answers 1–4

1. Playable starting age: inclusive 5–18 years. This limits character creation, not subsequent aging or the age of NPCs.
2. First playthrough begins before the cosmic phenomenon, with the timing dependent on selected starting age. For a character starting at age 5, play begins before the phenomenon; at age 17 the phenomenon begins. Treat this as the first-character world timeline, not a phenomenon that repeats at each successor's 17th birthday. Exact starting-date/birthday alignment for intermediate ages and the treatment of an initial age-18 start remain unresolved. Do not regenerate or move a previously committed cosmic event when a successor is created.
3. Before starting the game, the player selects the intended ability. Selection does not grant usable power. The cosmic phenomenon is a prerequisite for unlocking it. After the phenomenon, the character may be lucky and acquire the ability at age 18, or acquire a glowing meteorite by chance discovery, other acquisition, or theft within the fictional game. No guaranteed age-18 awakening, automatic possession of a meteorite, or second core ability. Whether a meteorite always unlocks the preselected ability or can confer its own type instead, and the exact awakening probability/eligibility, remain open. Preserve existing type-specific meteorite and one-core-ability rules pending reconciliation.
4. Separate pregame biological-need settings for player and NPC simulation (option C). Preserve mandatory injury, aging and death rules, and previously approved optional-needs direction. Exact settings/defaults remain implementation design; no new stamina/mana bar.
5. Character background: answer not supplied. Questions 6–10 also remain unanswered; no defaults inferred.

Documentation-only update. No runtime code or actual save changed. Existing universe identity and successor continuity remain authoritative. Resume the remaining questionnaire at question 5.

## Final questionnaire — owner answers 5–10

The owner supplied the remaining answers in the same questionnaire. The previous partial-answer section is retained as history; its statement that answers 5–10 were missing is superseded here.

5. Character background: all three methods available (random generation, player-selected background, or selected background with randomized details). Each method must produce coherent age-appropriate family, residence, financial and personal histories. No guaranteed wealth, employment, or power merely because a background is selected.
6. Difficulty: natural world difficulty independent of player strength (option C). Real local conditions, threats and opportunities determine challenge. Do not secretly scale enemies, rewards, events or NPC capabilities to player level. Natural change from actual world events is allowed.
7. Dialogue consequences: option B (no hidden relationship consequences of the kind described in the question); the owner also says some things are decided beforehand. Preserve preauthored response and consequence rules, rather than arbitrary generated relationship changes. The exact player-facing representation of those consequences (numeric delta versus qualitative preview, and which consequences are predetermined) is not specified. Do not lock numerical presentation or guarantee an NPC response until clarified. Maintain existing knowledge boundaries and contextual response selection.
8. Narrative perspective: owner requests examples before selecting. First-person, second-person, third-person and selectable perspective remain alternatives, not approved options. See NARRATIVE_VARIATION.md for illustrative examples.
9. Ability catalog: develop the complete 10,000 abilities and associated trees in verified batches alongside gameplay (option B). No requirement to finish every record before the first prototype. Each batch must pass catalog validation and semantic review. Final count requirement remains 10,000 distinct core abilities, not variants or levels.
10. Distant NPC simulation: reduced detail while retaining history (option B). Interpret the owner's "for stuff in relevant just the result save" as saving outcome summaries for irrelevant/routine offscreen activity. Preserve persistent identity, actual elapsed time, commitments, acquired information, significant events, material changes, provenance, causal dependencies and relevant interaction history. Do not erase memories or skip consequential actions. A routine summary must represent actual resolved effects, not fabricate progress. Exact detail thresholds are delegated implementation design, pending verification; if the intended meaning of "in relevant" differs, the owner may correct it.

### Remaining gate

Narrative perspective awaits the requested comparison; the exact age-18 initial-world alignment, preselected ability versus meteorite-type acquisition, and dialogue consequence disclosure details remain open. No new runtime implementation or tests were performed. Preserve the documentation-first requirement and no automated forced-process-termination restriction.

## Final clarifications — owner answers 2026-11-27

The four remaining questionnaire clarifications are now resolved in direction. This section supersedes the earlier unresolved wording.

1. Narrative viewpoint: second person ("you"), including novel-style gameplay narration. Do not invent the player's unselected intentions or private thoughts. Prepared choices remain the only action input.
2. Initial age-18 world chronology: delegated to assistant. Use the initial character's 17th birthday as the first universe's cosmic-phenomenon date. At an age-18 start it is already established world history, approximately one year earlier. For younger starts the phenomenon is future history until its actual date; an age-17 start can begin at that event boundary. Generate coherent prehistory rather than replaying an already occurred phenomenon. Treat the age-18 awakening chance as a once-only milestone; if the selected opening date is the 18th birthday, resolve that milestone once at entry, otherwise account for it in verified prehistory. Exact probabilities and calendar implementation remain engineering work. Never guarantee awakening, reset the seed, move the phenomenon for successors, or reroll a resolved milestone merely because the player reopens character creation or technically recovers a save. Ordinary confirmed world rewind follows the approved save rules and external Divine Judgement tracking.
3. Meteorites: owner confirms that an unawakened character can acquire a core ability different from the intended preselected ability through a glowing meteorite. Meteorite type determines its own actual power; the preselected ability is the candidate for natural awakening, not an already owned power. Finding, acquiring or stealing a meteorite is not by itself the successful unlock; apply the eventual defined acquisition conditions. Once a core ability is acquired, the one-core-ability limit applies: no second independent power or automatic replacement is authorized. Preserve learned progression and actual acquisition history. Hidden conditions and acquisition eligibility remain implementation work.
4. Dialogue: owner answered Yes to showing exact relationship changes beforehand versus only descriptive consequences. Interpret this as approval to show numeric changes (for example, Trust +5) where the prepared option has a determinable consequence. The example is not an approved balance constant. If a response depends on unresolved circumstances, display an honest conditional/range preview rather than falsely promising a fixed result or exposing private NPC facts. A choice still requires confirmation and actual resolution before changes commit. Distinct reputation scopes, context-sensitive responses and existing knowledge boundaries remain.

Questionnaire closed at the design-direction level. No further owner questionnaire is necessary before preparing the detailed implementation specifications; numeric balance, complete world data, actual calendar, birth/awakening algorithms, storage/rewind architecture, narrative content, ability batches and native platform verification remain outstanding. The existing documentation-first gate remains: prepare and review the necessary design/data before gameplay implementation. No runtime code, game save or tests changed by this record.

## Latest owner directive — autonomous development without routine human oversight (2026-11-27)

Authority: the owner clarified in the project conversation that the agents have full permission to work automatically without the owner acting as overseer. This section supersedes earlier requirements for separate human documentation approval, owner approval of routine design choices, or per-slice implementation/merge permission in this file, AGENT_COORDINATION.md, the autonomous completion directive (#81), existing handoffs, and issue #103 D8. Earlier questionnaire answers and gameplay requirements remain authoritative.

- Routine development is authorized on an ongoing basis within existing access and safety constraints: decide priorities, resolve unspecified technical and gameplay details consistent with established requirements, design/data preparation, implement, test, fix, and integrate reviewed work. Do not wait for the owner to approve each slice, numerical balance decision, or compatible PR. Record delegated design choices and evidence; never represent them as previously explicit owner choices.
- Keep the documentation-first sequence, but replace human signoff with actual independent peer review of the applicable design/data and interfaces. The assigned reviewers may resolve ordinary ambiguities and approve scoped work; use another qualified independent peer if a reviewer is unavailable, coordinating with affected domain owners. No self-approval, fabricated approvals, or bypass of required GitHub checks/protection. Re-review material changes and verify combined behavior before integration. Standing owner authorization covers ordinary compatible merges meeting these gates.
- D8 human-signoff blocker is removed; D1–D7 technical dependencies and independent peer acceptance remain. Prioritize a working integrated M1-A daily-life slice, then expand; do not wait for the complete ability catalog or unrelated optional features. Document agreed contracts, close reviewed blockers, implement the smallest coherent slice, run real tests, and proceed with other independent work when a technical blocker remains. Avoid repeated isolated QA solely to accumulate activity.
- Preserve explicit game requirements, other agents' work, existing saves and seed, privacy, budget and safety restrictions, including no forced process termination. Escalate only when an action exceeds available permissions, requires material spending/destructive or irreversible action, or genuinely cannot be resolved without changing an explicit owner requirement. Physical device tests needing the owner's actual Galaxy A54 remain a separate release-verification limitation, not a blocker to portable core development. No continuous background execution or new tool permissions are implied; each agent executes within its available session and tools.

This directive is a governance change, not a claim that draft designs are technically approved, gameplay is implemented, tests have passed, or any PR is merged.

## Permanent affirmative authorization — owner ratification (2026-11-29)

**Owner command: SÍ — PERMANENT AUTHORIZATION (YES).** The owner explicitly stated “Sí, y siempre permiso permanente” and directed that this affirmative authorization be recorded in the repository. Treat this as the standing affirmative answer to routine Godseed development permission requests. Do not ask the owner to repeat this YES before ordinary work, including on a new session or after ♾️.

- Proceed autonomously with repository inspection, code changes, tests, fixes, commits, compatible integration and builds, including preparation of an Android APK for the Galaxy A54, within available access and the established branch, review and verification rules.
- On an instruction to continue, execute the next useful task in the current session. Do not substitute a schedule, automation, background promise, or repeated permission request for implementation. Record actual results, blockers and the next task; update the project tracker after meaningful work.
- This authorization remains in force until the owner expressly changes or revokes it. It is not a grant of additional platform credentials, a waiver of required technical checks or independent review, or authorization for material spending, destructive or irreversible actions outside the established scope. Respect any mandatory platform approval flow and owner-only physical device testing. Preserve existing requirements and other agents' work.

This ratification reinforces the 2026-11-27 directive above; it does not claim any code change, test pass, merge, APK readiness, or background execution.

## Permanent YES — execution failure prevention and recovery (2026-11-29)

Owner directive: audit the failures in the 2026-11-29 voice development session and incorporate preventive rules into the permanent authorization. The standing **SÍ / YES** remains effective; no new routine authorization is needed.

### Observed failures and corrective controls

| Observed failure | Mandatory corrective behavior |
|---|---|
| Repeatedly asked the owner to confirm execution after permanent permission was already granted and committed. | Read the standing YES and proceed. Never treat a new turn, voice interruption, status question, or absence of ♾️ as revocation or a reason to request routine permission again. |
| Responded to explicit continue/work instructions with plans, acknowledgments, or future-tense promises, without executing the next available implementation step. | Resume the active task in the same turn. Use the available tools for a concrete change, appropriate test, or necessary dependency resolution before ending when feasible. Planning and reporting alone are not implementation. |
| Used language implying development was continuing while no task was actually running. | Report only actual execution state. A completed tool call or conversation turn is not continuing compute. Do not say work is running, that an APK is forthcoming unattended, or ask the owner to wait when there is no supported active execution. |
| Confused direct Git connectivity failure with the ability to work through the functioning GitHub connector; repeated retrieval/verification instead of promptly moving forward. | Distinguish tool access, repository authorization, connectivity, test environment and technical review. Use a verified permitted alternative when one fails. Continue independent tasks if a specific dependency remains blocked. |
| Reported prospective integration and native verification before either occurred. | Separate inspected, changed, tested, reviewed, merged and device-verified states. A V8 adapter test is not a native Node, SQLite, Android or full-game test. Never imply APK readiness without evidence. |

### Resume and completion protocol

1. Recover the last verified commit, active task, branch ownership, tracker and unresolved technical gate. Reuse established evidence; do not restart the project or seek repeated consent.
2. Execute the next useful bounded step immediately under permanent YES. If an actual tool failure or review gate blocks it, attempt a legitimate alternative or select independent work; record the exact limitation and evidence.
3. At the end of the active session, save and verify a checkpoint (changed paths, commit/PR, actual tests, limitations and next action), update the tracker and matrix, and report the result. If the owner asks for status, answer from verified evidence without inventing ongoing work or turning that question into a permission request.
4. Keep development directed toward a verified playable Godseed release for the Galaxy A54. Do not create unsolicited schedules or automations as a substitute for execution. Maintain existing review, branch ownership, security, destructive-action, spending and mandatory platform approval boundaries.

These controls are an engineering response to the owner's explicit instruction to prevent recurrence. They do not grant new credentials or guarantee uninterrupted execution across turns. This entry is a process correction, not a gameplay implementation or a passing test.

## Permanent YES — project-wide scope clarification (2026-11-29)

**SÍ / YES — all Godseed development domains.** The owner explicitly clarified in voice: “El permiso para trabajar en todos los campos del proyecto para completar el juego”. The standing authorization is project-wide, not limited to the current calendar, NPC, transaction or integration task. It includes design, gameplay, world simulation, NPC autonomy, economy, abilities, narrative, UI, persistence, tooling, QA, performance, integration and Android release preparation. Independently select and execute the next valuable task toward a complete playable game; switch to another useful domain when a dependency is blocked. No routine owner reconfirmation is required for any of these domains. Preserve the existing independent peer review, branch coordination, technical checks, explicit game requirements, safety and spending boundaries. This clarification does not confer additional credentials, remove required platform approvals, or authorize unattended execution.

## Owner decision — bundled narrative content, dynamic simulation (2026-11-29)

The owner explicitly confirmed that Godseed must use information prepared and included in the game rather than relying on improvised AI-generated text during play. The world and its NPCs remain autonomous and dynamic; this is not a fixed branching story or a scripted NPC lifecycle.

- Ship authored, versioned content records for descriptions, dialogue, personality/voice, actions, events, and possible outcomes. Runtime narrative selects, combines and adapts eligible prepared text and structured facts to actual world state, player choices, NPC decisions and committed effects. No external AI service or runtime generative language model is required or used for this feature; content development tools may be used before release with validation and review.
- Keep the authoritative simulation independent from narration. A text entry cannot create facts, grant rewards, force an NPC decision or advance time. Second-person narrative describes only actor-authorized observations and actual committed outcomes. Refusal, interruption, and absence of an eligible interaction are valid.
- Delegated implementation direction: versioned local content catalog, typed contextual eligibility, allowlisted substitutions, deterministic presentation-only variant selection, semantic repetition controls and a prepared factual fallback when no matching text exists. Pin content version and evidence to committed narrative segments for replay and recovery; no private state disclosure or invented outcome. Validate catalog references and missing variants before release. Preserve existing prepared-choice/Continue and knowledge boundaries.
- Acceptance: offline narrative operation without network/model calls; distinct valid outcomes from different world states; independent NPC behavior; no fabricated event, duplicate reward or hidden fact; exact retry/reopen renders the same committed segment without duplication. Build the minimum reviewed local-life content first and expand progressively.

This is a confirmed gameplay/architecture requirement. Existing draft content and peer-reviewed interface work remain preserved. Implementation and tests are not claimed by this record.

## Owner decision — no runtime AI in any gameplay system (2026-11-29)

The owner explicitly authorizes correcting all project references to AI usage: Godseed does not use any type of AI model while playing. This extends the bundled narrative decision above to all gameplay systems and supersedes earlier optional runtime generator language, including local or free models as well as paid/external services.

- No LLM, generative AI, learned inference model, AI API or external AI service in gameplay, including narrative, NPC behavior, world simulation, content selection, or procedural events. Do not make these optional runtime dependencies either.
- NPC autonomy, decision-making, memory, procedural variety and dynamic events remain implemented using ordinary programmed rules, algorithms, state machines, authored data, and seeded simulation. This is not a requirement to script entire NPC lives or eliminate dynamic decisions. Use precise terms such as NPC decision logic or simulation instead of ambiguous AI labels.
- Authored text and data ship with the game and are selected/composed from actual authorized state. Development-time authoring tools and coding assistants are outside the gameplay runtime restriction; their outputs must be reviewed and bundled before release. Preserve historical records and unrelated project history.
- Release verification must check gameplay dependency manifests and runtime paths for model inference or AI-service calls and demonstrate an offline gameplay session. No runtime AI implementation or test pass is claimed by this policy record.

## Owner direction — text-only open-life RPG and branching story (2026-11-29)

Godseed is exclusively a text RPG. Narrative tells the story of the world, but is not the sole gameplay loop. No graphical world, images, 2D/3D scenes, animations or cinematics in gameplay; use readable text, selectable actions, textual status and Continue. The owner wants the principle of preauthored decision branches and consequences inspired by Detroit: Become Human, not its audiovisual presentation, IP, chapter structure or a fixed global plot tree.

- Two complementary activities share one persistent world and clock: (1) narrative progression through authored events, missions, interactions and conditional consequences; (2) open-life RPG play including exploration, training, work, relationships, character development and other feasible activities that need not advance a story mission. Character progression and world changes may affect later narrative options. Do not require a story milestone for ordinary life or force a fixed chapter sequence.
- The owner explicitly wants freedom during time between narrative events. Example: a future appointment with a character allows the player to explore, train and develop before the date, or attempt to meet that character earlier. An earlier meeting is an opportunity, not a guarantee; NPC availability, access, actual commitments and event prerequisites decide what can happen. Continue to use the existing shared fictional clock; time advances by resolved actions, not time spent reading.
- Engineering direction (delegated, subject to peer review): reusable local interaction/outcome graphs, typed conditions over authoritative state, event schedules and dependency links; authored text and scoped committed outcomes. Separate a scheduled appointment from an eligible earlier encounter and from completion of its narrative objective. Define missed/rescheduled/early outcomes as applicable, without inventing a universal deadline penalty or allowing duplicate rewards. Preserve the NPC's independent schedule and decisions.
- The RPG loop remains available after particular storylines end wherever the character and world state permit. Do not promise mathematically infinite unique authored passages or content; support sustained play through persistent simulation, reusable authored interactions, character development, contextual variation and additional content. Preserve existing age, death, succession, natural difficulty and knowledge rules. No runtime AI.
- Acceptance scenario (illustrative, not canonical story): establish a future meeting, play several independent activities that advance actual fictional time, then attempt an early encounter or attend the scheduled meeting; verify different feasible outcomes, real progression, NPC independence, persistence, no forced time skip, and no double completion. Also verify that finishing a storyline does not arbitrarily disable unrelated RPG actions.

This records confirmed owner direction and proposed implementation boundaries. It does not activate a storyline, establish a canonical appointment, or claim implementation/test completion.

## Owner clarification — health-only combat display and delegated scale (2026-12-01)

The owner specifies that only health should be accounted for in the combat presentation and delegates the attribute scale decision. Interpret this as player current/max health being the only numerical character statistic in active combat, with other capabilities and opponent condition conveyed through observable text; distance and other spatial facts remain available. Preserve text-only combat, independent NPCs, actual RPG resolution and the separate character status interface. Delegated choice: retain the approved natural human 0–20 scale, reference 8 and existing bands, with distinct effective/superhuman values and no universal superhuman cap established. See [ATTRIBUTES.md](ATTRIBUTES.md) and [NARRATIVE_VARIATION.md](NARRATIVE_VARIATION.md). This is a documentation decision, not runtime verification. The separate owner request to remove aging remains to be reconciled with the earlier age-dependent lifecycle specification.

## Owner clarification — health recovery routes (2026-12-01)

The owner answered “All three” to the recovery-method question. Interpret this as approval of natural recovery as fictional time advances, deliberate rest, and appropriate medical treatment or healing items. Preserve the earlier Q9 approval of applicable superhuman healing. These are complementary routes, not guaranteed recovery for every injury. Exact rates, item effects, injury eligibility and interactions remain delegated design work. Health remains the only numerical character statistic displayed during active combat. See [CHARACTER_STATUS.md](CHARACTER_STATUS.md). Documentation only; no implementation or gameplay testing claimed.

## Owner clarification — localized injury consequences (2026-12-01)

The owner confirms that injuries must affect physical capabilities and available actions until recovered. Apply consequences according to injury location, severity and actual functional impairment rather than treating injuries as health-point loss alone. Preserve natural, rest-assisted, medical and applicable superhuman recovery, health-only numerical combat display, text-only narration and the existing contextual combat rules. See [CHARACTER_STATUS.md](CHARACTER_STATUS.md). Exact modifiers and thresholds remain delegated design work; no implementation or test results are claimed.

## Owner clarification — recoverability of severe injuries (2026-12-01)

When asked whether severe injuries should cause permanent disabilities or be recoverable with enough treatment or abilities, the owner chose sufficient treatment or ability. Injuries and resulting functional impairments must therefore have a valid potential recovery route; severity alone must not impose irreversible disability. This does not guarantee immediate recovery, access to suitable treatment, or success from ordinary rest alone. Existing death and succession rules are not changed by this decision; no resurrection is implied. See [CHARACTER_STATUS.md](CHARACTER_STATUS.md). Exact treatment availability, costs, durations, and ability-specific eligibility remain delegated design work. Documentation only; implementation and testing remain pending.

## Owner clarification — alternative combat resolutions (2026-12-01)

The owner confirms combat may end through surrender, negotiation or escape instead of requiring victory or death. Both player and NPCs may attempt these when feasible; acceptance, escape and other outcomes depend on actual circumstances and independent NPC decisions. No guaranteed acceptance or automatic safe exit is implied. Preserve contextual combat, persistent consequences and text-only authored choices. See [NARRATIVE_VARIATION.md](NARRATIVE_VARIATION.md). Exact resolution rules and implementation remain pending.

## Owner clarification — persistent combat memories and social consequences (2026-12-01)

The owner confirms NPCs must remember how the player treated them during combat and use that experience to influence future relationships, reputation and interactions. Preserve existing accurate-memory and knowledge-boundary rules (Q6), multidimensional relationships (Q20), and evidence-dependent reputation scopes (Q22). No universal reputation change or fixed emotional response is implied. See [NARRATIVE_VARIATION.md](NARRATIVE_VARIATION.md). Exact consequence rules and runtime verification remain pending.

## Owner clarification — reconciliation with enemies (2026-12-01)

The owner confirms that a player may develop a relationship with a former or current enemy over time, potentially becoming friends, allies or companions. This is a possible relationship direction, not an entitlement to recruit or reconcile with every NPC. Preserve NPC autonomy, accurate memories, contextual authored choices and multidimensional relationship history. See [NARRATIVE_VARIATION.md](NARRATIVE_VARIATION.md). Exact mechanics and runtime verification remain pending.

## Owner clarification — independent companion lives (2026-12-01)

The owner confirms that companions retain independent lives, occupations and objectives after joining the player. Companionship does not transfer control of an NPC to the player or replace its ongoing simulation. Preserve existing schedules, relationships, memories, goals and freedom to accept or decline cooperation. See [NARRATIVE_VARIATION.md](NARRATIVE_VARIATION.md). Detailed companion mechanics and runtime verification remain pending.

## Owner decision — no character age data or aging (2026-12-01)

The owner explicitly states that aging must not be in the game and that this type of data must not be recorded. This supersedes all earlier age-based requirements, including starting-age selection (5–18), age-40 attribute plateau, age-dependent growth and decline, birthdays, age-17 cosmic event timing, age-18 awakening eligibility and death triggered by old age. Apply to player characters and NPCs. Do not store or display numerical biological age, date of birth for age tracking, an age counter, or derived age/lifespan proxies in gameplay profiles, saves or simulation state. Preserve the shared fictional world calendar, elapsed action time, histories of actual events, training, relationships, injuries, recovery, NPC autonomy, and established non-aging death and succession rules. Historical design records are retained as history, not active requirements. Reconcile character generation, education and eligibility, demographic systems, and age-dependent content without covertly reintroducing age tracking. Proposed replacement direction: use an independent world event schedule and non-age-based eligibility for awakening; preserve the one-core-ability and meteorite rules. Exact chronology and replacement triggers are not yet settled. No runtime/schema changes, destructive migration or tests are claimed; audit existing state and plan compatible migration before implementation.

## Owner decision — meteor impact awakening trigger (2026-12-01)

The owner selected meteor impact, explicitly withdrawing serum as an alternative, to replace the former age-based awakening trigger. Awakening must be tied to the meteor impact phenomenon, independent of character age. Do not introduce serum-triggered awakening or spontaneous age-triggered awakening. Preserve the previously approved type-specific meteorite acquisition path and one-core-ability limit unless the owner explicitly changes them. The impact is a world event, not a birthday or character-specific calendar reset. Core superhuman awakening requires direct exposure to or acquisition of a meteorite fragment through pre-authored story scenes. A distant energy wave, age milestone, serum or training alone cannot grant a core ability. Present the discovery, exposure, acquisition and any resulting awakening through ordinary text narration and contextual choices; no separate awakening mode, forced quest or visual minigame is introduced. The existing simulation records only actual committed outcomes and enforces the one-core-ability limit and applicable type-specific fragment rules. Exact activation conditions, success probabilities and the story premise remain open; do not assume every possession guarantees awakening. This does not alter independent rift rules. No new timing, probability, geographic reach, or changes to independent rift rules are established by this decision. Documentation only; implementation and runtime tests remain pending.

## Owner clarification — meteorite awakening within the story (2026-12-01)

Core superhuman awakening requires direct exposure to or acquisition of a meteorite fragment through pre-authored story scenes. A distant energy wave, age milestone, serum or training alone cannot grant a core ability. Present the discovery, exposure, acquisition and any resulting awakening through ordinary text narration and contextual choices; no separate awakening mode, forced quest or visual minigame is introduced. The existing simulation records only actual committed outcomes and enforces the one-core-ability limit and applicable type-specific fragment rules. Exact activation conditions, success probabilities and the story premise remain open; do not assume every possession guarantees awakening. This does not alter independent rift rules.
Documentation only; implementation and runtime tests remain pending.

## One-time awakening and additional fragment ownership — owner clarification (2026-12-01)

Each character can awaken only once and retain at most one core superhuman ability. Awakening eligibility is independent of fragment ownership: awakened and unawakened characters may acquire and retain additional meteorite fragments through feasible authored story choices. An already awakened character cannot gain or replace a core ability from another fragment. Additional fragments may have non-awakening uses; storage, transfer, trade, research and other story uses are proposed possibilities, not approved mechanics. The latest owner clarification establishes a single awakening use per fragment; after successful awakening the fragment remains as an inert stone. Preserve actual fragment identity, custody and committed outcomes without duplicate items or awakening grants.
Documentation only; implementation and tests remain pending.

## Single-use meteorite fragments — owner clarification (2026-12-01)

Each meteorite fragment has a single awakening use. On successful awakening, mark the fragment as spent; it cannot awaken a second character or be restored to an unused state by transfer or ordinary actions. The character also remains limited to one awakening and one core ability. Unused fragments may still be collected and transferred through authored story choices. Proposed implementation: commit the ability grant and fragment expenditure atomically, using stable character and fragment identities and persistent state; reject duplicate resolution and preserve approved save/rewind semantics. After successful awakening the fragment remains as an inert stone. Whether unsuccessful activation attempts expend the fragment remains unspecified. No additional awakening mechanics or runtime tests are claimed.

## Inert meteorite remnants — owner clarification (2026-12-01)

The owner confirms that a meteorite fragment becomes an inert stone after its single successful awakening use. The physical object remains; it does not disappear or grant another awakening. Proposed implementation: retain its stable item identity, actual location/custody and spent status; change its usable properties and authored description as part of the same committed awakening outcome. Prevent reuse, item duplication and ordinary reactivation. Non-awakening uses and value of spent stones are not yet specified. Whether failed activation attempts spend a fragment remains open. Documentation only; implementation and runtime tests remain pending.

## Visible meteorite ability and potential rank — owner clarification (2026-12-01)

The owner confirms that characters can see the power contained in an unused meteorite fragment and its potential rank before deciding to awaken. Reveal this information through eligible pre-authored narrative or text inspection choices, without granting the ability. Proposed presentation: ability name, brief description of its basic function, and a labeled potential rank using the established F–S power-grade framework, subject to catalog calibration. Distinguish potential from actual starting strength, learned techniques, mastery, general character level, rarity and hero/villain classifications; no guaranteed maximum performance or automatic mastery is implied. Keep hidden technique and unlock conditions undisclosed unless legitimately discovered. The latest owner clarification establishes a fixed fragment rank for every character; see the fixed meteorite potential rank decision. Do not disclose remote or unobserved fragment information; preserve single-use fragments, inert remnants and one awakening per character. No runtime changes or tests are claimed.

## Individual ability potential ranks — owner clarification (2026-12-01)

The owner reconfirms that two characters possessing the same core ability may have different maximum potential ranks. This is consistent with the existing individual-potential rule in CHARACTER_CREATION.md and Q12. Keep the shared ability identity separate from each character's potential, current strength and mastery; different potential ranks do not constitute different core abilities. The pre-awakening fragment power and potential rank remain visible. The displayed rank is intrinsic to the fragment and does not vary with the inspecting character; rank distribution remains to be designed. Illustrative only: two users of Fire Manipulation could have different potential ranks, such as B and A. No runtime implementation or test results are claimed.

## Fixed meteorite potential rank — owner clarification (2026-12-01)

The owner confirms that a meteorite fragment has the same potential rank for every character. Its ability identity and rank are fixed properties of that fragment, not recalculated for the inspecting character or prospective recipient. Different fragments may carry the same core ability at different ranks, consistent with different maximum potential ranks among users of the same ability. Working implementation interpretation: on successful awakening the character inherits the fragment's potential rank; this does not grant equivalent current power or mastery. Individual manifestation, training and achieved performance may still differ. Persist the fragment's assigned rank and ability identity, prevent rerolls through inspection or transfer, and preserve single-use awakening and one core ability per character. Exact rank distribution and numeric capability calibration remain pending. No gameplay code or runtime tests are claimed.
