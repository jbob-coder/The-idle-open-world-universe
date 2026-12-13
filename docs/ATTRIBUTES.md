# GODSEED — Human attributes and progression

> **CURRENT — 2026-12-12 AST: AGE-FREE ATTRIBUTE DESIGN.** The historical age bands, starting ages, birthdays and age-40 plateau below are superseded by the Dec 1 owner decisions (#249). Do not use them for new gameplay or age proxies. Preserve the approved 0–20 natural scale, individual variation, 7–9 ordinary reference band (8 reference, not universal default), and separation of natural/effective/enhanced attributes, training and field mastery. No approved age-free initialization values, natural growth curve or live attribute authority identified on the inspected combined source. See the CURRENT implementation checkpoint at the end. Historical sections retained for provenance only.

Design baseline 2026-11-26. See [design index](../README.md) for decision precedence and status. The following source sections are preserved verbatim; later approved decisions override earlier candidate wording.

## Human attribute scale — approved reference and variation (2026-11-26)

Owner accepted the reduced natural human ceiling and confirmed that individual stats should vary rather than all being initialized to eight.

- Natural human attribute reference: 0 = absent specific capability; 1–3 very limited; 4–6 below average; 7–9 average reference band; 10–13 developed; 14–17 exceptional; 18–19 elite; 20 peak natural human. Effective performance above 20 represents performance beyond the natural reference, not necessarily an increase in the underlying natural attribute.
- Eight is an ordinary healthy adult reference point, not a universal default or mandatory character-wide average. Generate independent but plausibly related attributes based on individual biology, age, upbringing, lifestyle, education and training. Ordinary individuals may have attributes below or above the 7–9 reference band. Do not use occupation as a fixed stat template or force all averages to eight.
- Maintain separate natural, temporary/effective and superhuman values; field mastery, training progress and permanent attributes are distinct. Exact modifier formulas and measurable benchmarks remain pending.
- Current age-development direction from owner: younger starts should have age-appropriate lower capabilities and room to develop; approximately age 40 should mark a natural progression plateau, with further growth requiring a different route. Detailed age bands, per-attribute ranges, plateau rules and exceptions require design review. Do not implement an automatic birthday-based reset, universal decline or finalized age gate from this note.
- Apply the age/variation principle to player and NPC baseline generation as the proposed consistent model, without changing existing NPC autonomy.

Documentation only. No game code, save data or assets modified; no runtime tests performed.


## Age-based attribute development — approved (2026-11-26)

Owner approved the detailed age-development proposal and requested saving. This supplements the approved 0–20 natural human scale; eight is a reference, not a uniform starting value.

### Life stages
- 0–5: early childhood; foundational physical and cognitive development.
- 6–12: childhood; rapid development through education, play and experience.
- 13–17: adolescence; physical maturation and increasing independence.
- 18–24: early adulthood; approaching full natural maturity.
- 25–39: adulthood; refinement through training and specialization.
- 40+: individual natural attribute development plateau; ordinary training primarily maintains existing attributes. Alternative development routes can enable further growth.

### Expected baseline ranges by age
These are approved game-design reference ranges for ordinary healthy characters without exceptional training, not scientific age norms, hard caps, fixed birth values or guaranteed outcomes. Individual values may lie outside the typical bands, subject to the natural ceiling and character history.

| Physical attribute | 6–9 | 10–12 | 13–17 | 18–24 | 25–39 |
|---|---|---|---|---|---|
| Strength | 2–4 | 4–7 | 6–10 | 6–11 | 6–12 |
| Agility | 3–6 | 5–9 | 6–11 | 6–11 | 6–11 |
| Endurance | 2–5 | 4–8 | 5–10 | 6–11 | 6–12 |
| Movement speed | 3–5 | 4–8 | 6–11 | 6–11 | 6–11 |
| Durability | 2–4 | 3–6 | 5–8 | 6–10 | 6–11 |
| Dexterity | 2–5 | 4–8 | 5–10 | 6–11 | 6–12 |
| Flexibility | 6–10 | 7–11 | 6–11 | 5–10 | 4–10 |
| Coordination | 2–5 | 4–8 | 5–10 | 6–11 | 6–12 |
| Balance | 3–6 | 5–8 | 6–10 | 6–11 | 6–11 |
| Recovery | 5–9 | 6–10 | 7–12 | 7–11 | 6–10 |

| Mental attribute | 6–9 | 10–12 | 13–17 | 18–24 | 25–39 |
|---|---|---|---|---|---|
| Intelligence | 2–5 | 4–7 | 5–10 | 6–11 | 6–12 |
| Perception | 3–6 | 4–8 | 5–10 | 6–11 | 6–12 |
| Willpower | 1–4 | 3–6 | 4–9 | 6–11 | 6–12 |
| Awareness | 2–5 | 4–7 | 5–10 | 6–11 | 6–12 |
| Composure | 1–4 | 3–6 | 4–8 | 5–10 | 6–12 |
| Memory | 3–6 | 4–9 | 6–11 | 6–12 | 6–12 |
| Concentration | 1–4 | 3–7 | 5–9 | 6–11 | 6–12 |
| Reasoning | 1–4 | 3–7 | 5–10 | 6–11 | 6–12 |
| Creativity | 4–8 | 5–10 | 6–11 | 6–11 | 6–12 |
| Adaptability | 4–8 | 5–9 | 6–10 | 6–11 | 6–12 |

| Social attribute | 6–9 | 10–12 | 13–17 | 18–24 | 25–39 |
|---|---|---|---|---|---|
| Charisma | 2–6 | 3–8 | 4–10 | 5–11 | 5–12 |
| Persuasion | 1–3 | 2–6 | 4–8 | 5–10 | 6–12 |
| Empathy | 2–5 | 3–7 | 5–10 | 6–11 | 6–12 |
| Leadership | 1–3 | 2–5 | 3–8 | 4–10 | 5–12 |
| Deception | 1–3 | 2–6 | 4–8 | 5–10 | 5–12 |
| Intimidation | 0–2 | 1–4 | 3–7 | 4–10 | 4–11 |
| Negotiation | 1–3 | 2–5 | 4–8 | 5–10 | 6–12 |
| Social awareness | 2–4 | 3–7 | 5–9 | 6–11 | 6–12 |

### Progression and plateau
- Apply age-appropriate development to player and NPC histories. Younger characters generally begin with lower developed capabilities and more remaining maturation; older characters can have more developed initial capabilities and accumulated experience. Neither age is universally superior.
- Generate variation from age, biology, individual potential, upbringing, education, lifestyle and training. Do not assign all attributes eight or force a particular average. Age bands are reference ranges, not automatic birthday-based stat grants or resets.
- Natural maturation stops by the proposed age-40 plateau; ordinary attribute training primarily maintains the character's attained values. No automatic stat decrease on turning 40. Field mastery, learned skills and knowledge remain able to develop.
- Alternative routes may allow additional growth after the plateau, including advanced specialized training, technology, medical treatment and superhuman transformation. These are candidate routes; eligibility, costs, risks, limits and whether the effect is natural or enhanced must be defined before implementation. Natural attributes retain the ceiling of 20; enhanced performance is tracked separately.
- Exact growth curves, per-attribute progression requirements, maintenance/decline mechanics, treatment of pre-40 accrued progress, age-related exceptions and combat performance formulas remain open. The illustrative strength growth graph is not a fixed formula.
- Minimum and maximum playable starting ages remain undecided; no detailed 0–5 baseline table was proposed, and 40+ characters retain their individual history rather than receiving a new uniform age-band allocation.

### Acceptance checks (pending implementation)
- [ ] Generate plausible varied age-appropriate starting profiles without forcing equal stats or means.
- [ ] Preserve accumulated attributes across birthdays and age band transitions.
- [ ] Separate maturation, training progress, maintenance, field mastery and enhancement.
- [ ] Verify age-40 plateau without automatic reduction or blocking continued skill learning.
- [ ] Verify natural ceiling and enhanced-value separation; preserve NPC autonomy.
- [ ] Test younger and older starts, plateau boundaries and alternative routes when their rules are defined.

Documentation only; no game code, assets or saves modified; no engine tests performed.



## Latest starting-age decision

Owner selected playable starting ages 5–18 inclusive. This supersedes the earlier unresolved starting-age bounds. Characters continue to age beyond 18 normally. Age-five generation needs an age-appropriate attribute baseline before activation; do not use the older child reference range without validation. See [OWNER_DECISIONS.md](OWNER_DECISIONS.md). No new numeric attribute constants or runtime tests.


## CURRENT — Balance course and age-free progression checkpoint (2026-12-12 AST)

Reservation #108 7660002000. Exact base 876c918201fc9c79f4ac61465adc2715deb01165 (released review lineage, not selected APK). Reviewed main owner record ff81735a, #249 age-free decision review e931dc04, current text-only owner override on combined source b7347b1d. Prior age-dependent ranges and plateau must not govern current gameplay. The approved natural scale is not a probability formula, and practice totals do not establish growth.

### Existing authority map

| Concern | Actual existing source | Status |
|---|---|---|
| Natural reference scale and catalog | this document; mobile/approved_status_model.mjs 53285181 | 28 attributes (10 physical, 10 mental, 8 social); live values unavailable |
| Creation | mobile/age_free_creation.mjs 7af0a5b6 and age_free_profile_candidate.mjs 2ac32b15 | profile v2, six creation allocation selections, not earned mastery or stats |
| Historical initial generator | mobile/initial_human_attributes.mjs ca0ac719 | age-dependent v1 only; do not import into current world initialization |
| Practice admission and timing | tools/b2_training.mjs 7672c57c; tools/m1a_demo_gateway.mjs 48f63002 | existing 60s Balance and controlled practice; three basic sessions unlock control-course eligibility; repeat control spacing 60s fictional time; provisional course policy, not natural growth |
| Practice history | tools/b2_chronicle.mjs (current combined), tools/b2_practice_history.mjs | committed scoped receipts, daily intervals and actual spacing; no XP |
| Character projection | mobile/balance_status_evidence.mjs and ApprovedStatusPanel.js | course milestone and next current choice now visible in existing Balance detail |

**Problem:** the current Character Balance detail displays completed sessions, time and foundation count but not whether controlled practice is available or still subject to the existing spacing rule. Do not equate foundation completion with natural attribute improvement or action authorization.

**Implemented:** extend existing read-only evidence projection using the actual control_spacing_remaining_ms from Chronicle and catalogRows from the existing action catalog (5f64e544). Display foundation status, controlled spacing and next currently offered course action. Only an exact unique current-revision TRAIN_BALANCE or TRAIN_CONTROL choice can be recommended, and controlled recommendation requires completed foundation and zero remaining spacing. No actual new choice, button submission, attribute/XP effect, change to existing timing, store or gateway. If missing/invalid spacing, hide the additional course detail while retaining verified history; pending/busy suppress evidence. Close Character, choose current action, Continue. No decorative artwork or age. No claim of native layout acceptance.

**Verification:** code/test/panel commit 09d20da6d295bd3ea3b4574959a83417822b4954 (blobs 1ada3f6f, 02e3a14d, 572f7821), exact readbacks. Old original runner 5/5 groups 23 assertions. Expanded runner on old code 3/6: two expected new-shape mismatches and one new missing course predicate; not three prior gameplay regressions. Corrected 6/6 groups 37 assertions (14 new) in adapted V8, actual training and action catalog source, synthetic session views. Checked foundation incomplete, control cooldown, current action, missing/stale/duplicate choice, wrong row, invalid timer, pending and immutable data. Native node --test mobile/check_balance_status_evidence.mjs NOT RUN. JSX source readback only, no native React/gateway/CAS/SQLite/Android or APK verification. This is a player-facing presentation increment, not real attribute progression.

### Next implementation gate — natural attributes

Use a reviewed age-independent initialization policy bound to world seed/actor identity and actual persistent history, not name, declared alignment, age or profile field-mastery's six allocations as automatic permanent stat bonuses. This is a delegated proposal, not approved numeric balance. Pin complete initialization/growth policy and persist authoritative natural values once in existing world initialization; do not generate new values in the UI or reroll upon reopen/rename. First meaningful vertical increment: one Balance progression path, explicit eligible committed evidence and reviewed threshold/limits, natural cap 20, separate effective restrictions; make a real mechanical difference in an approved action without inventing probabilities. Existing training receipt/course remains evidence only until a new versioned progression policy is reviewed; do not retroactively award arbitrary levels. Cover cap, repeats, interruption, no growth while browsing, foreign/stale scope, exact command retry, deterministic reconstruction, SQLite reopening and actual Character presentation. No second writer or clock. Independently review data before activation; existing first APK lane does not wait for this.

**Self-prompt v7.8:** verify live #108 before reservation and commit, use current source not historic age tables. Do not add more course counters or substitute fake natural values for missing authority. Progress next via affected-owner review of age-free stat initialization and a real Balance effect, or another reviewed gameplay requirement if blocked. Preserve current ability admission (Echo banned, unadmitted held, 50 useful executable cores), no runtime AI, text-only/no artwork, one designated free APK lane and existing saves. Medical, appointment, tactical and NPC work-role candidates remain separate review/adoption tasks. Maintain this lookup map and revise decisions with evidence. Rollback omit narrow three-path presentation increment and this note; no production or peer refs changed.


## CURRENT — v7.9 first natural Balance vertical review (2026-12-12 AST)

Reservation #108 7660282362, base update 7660291014. Exact parent f13c2b3ebfb79e93090f9c3cf57f920ea437cc79 includes the released course and inventory adoption, not designated APK. Prior v7.8 finding that no natural value is connected remains true for default/native mode; this section supersedes it ONLY for the explicit disposable Balance review. No age, no age proxy, no creation-allocation bonus, no other attribute or new action authority.

### Delegated review policy (not production calibration)

Existing tools/b2_training.mjs extended; no second attribute engine. Fixed synthetic initial Balance 7 (one explicit fixture, not general human generation), natural cap 20, controlled practice additionally requires Balance 8 plus the existing three-session foundation and 60s repeat spacing. Four completed basic sessions at value 7 yield +1; after reaching 8 basic practice remains available but no longer contributes natural growth. Four qualifying spaced controlled sessions yield +1, capped at 20, credit zero at cap. Existing one-minute action duration, unrelated time, and historical receipt structure retained. These accelerated review numbers test a transition, not realistic training physiology or owner-approved thresholds. No universal movement, combat, success probability, XP or HP modifier. First mechanical effect is eligibility for the existing controlled practice; broader gameplay application remains missing. Do not extrapolate this fixture to all 28 attributes or to NPCs.

### Actual vertical integration

- Existing createM1aDemoGateway accepts explicit balanceReview only with the exact policy, fresh age-free Clock and disposable BALANCE-REVIEW-A epoch. Other review feature flags (economy, awakening, health, encounter) must be off for this bounded test, so no claim of their combined compatibility. Native composition unchanged; default OFF. Pin complete configuration in private checkpoint and reject mismatch, absent config with existing balance state, or divergent reconstructed value.
- Existing prepared choice list checks the natural threshold as well as foundation/spacing; no new row, client command shape, action timing or world clock. Commit derives progression once from the already admitted current scoped receipt; all world intervals advance the same cursor. Replay reconstructs state from opening, complete config and actual historical receipts and verifies exact checkpoint. One existing CAS. No reading/selection effect or independent store. The same existing training receipt format remains valid; policy effect is reconstructed from the pinned root, not a new public per-receipt natural-stat delta. Future production adoption requires explicit receipt/version/narration review, not silent reuse of historical practice as growth.
- Scoped balance_progress read-only field carries policy version, world, epoch, actor, revision, value and qualifying credit/required count. Controller checks scope and exact shape; Character model shows only Balance, other 27 remain unavailable. Busy/pending suppress natural value. Existing Balance detail renders actual qualifying sessions separately from course history. No new UI route, image or layout redesign.
- Self-review: reproduced caller mutation of the directly admitted policy (after validation, altered initial 20); freeze a private copy. Gateway already copied config, so this was a reducer boundary flaw, not a shipped-game incident. Final test also compares training credit captured BEFORE actual wait, not a tautological after-wait comparison.

### Executed verification

Exact runtime/runner commit a98f98812c1d26caececaa799e4a043e69614fca. Source blobs: b2_training d27ab999, gateway ddf2dde2, narrative controller eef3013f, status model e78469e7, panel de6bbcff; runners d4cf85b7 and 2f549193. Seven exact runtime/test readbacks (unchanged four runtime paths verified at original 4b770829, training and final runners rechecked). Native Node installed v22.16.0 but direct Git ls-remote failed DNS exit128; recovered through bounded exact-source connector packs (57 source/data entries, 55 actual JS modules loaded incl both runners and two actual fixture JSONs). V8 ESM/test/assert/fixture-path adapters only, no mocked gateway/store/session/NPC/domain logic. Source pack object d72054ebed07c399ee8c809f406493195b467bf0 pinned to 4b770829; three later exact source/runner replacements verified. Temporary unreferenced source-only packs contain repository source, not tracked build dependencies or external uploads.

Final 5/5 groups, 128 assertion calls: 42 domain (16+5+17+4) and 86 actual memory-CAS gateway/session. Prior run 4/4 77 not additive; initial mutable-policy regression fails on old implementation and passes after freeze. Actual prepared course after 3 sessions Balance7/control denied, fourth commit fails CAS without mutation, pending status hidden, recovery commits once -> Balance8/control available; exact command retry unchanged. Spaced four control sessions -> Balance9, basic practice and waits do not add credit, premature control denied without mutation; actual cold reconstruction retains value and exact bytes. Canonical structurally valid altered value rejected by causal replay; missing and changed config denied. Default-mode separate fixture still offers controlled practice after 3 basic sessions and never produces natural Balance field. Domain tests cap20, foreign actor/epoch, invalid duration/interrupted/reward receipt, transit, policy and scoped malformed status. JSX readback only. Native commands: node --test tools/check_balance_natural_review.mjs tools/check_balance_natural_gateway_review.mjs NOT RUN natively. No file-backed SQLite, Android, APK, human balance/playtest or affected independent approval.

### Next work and decision gate

Use this real existing-gateway review path, not another standalone progression engine. Independent affected world/progression/UI review must select age-free stable initialization and realistic progression calibration; decide qualifying practice under injury/fatigue/interruptions and interaction with other reviewed health/economy/ability/encounter features, then connect one meaningful non-training action using Balance without inventing probability or speed formulas. Add explicitly versioned receipt consequences when showing actual increases in narrative, confirm old reader compatibility, and run combined native/SQLite/reopen and real Android acceptance. Do not activate this accelerated fixture or delay first APK. Avoid repeating unchanged V8 tests. If review blocked, next distinct capability: public world-event/news authority with actual event provenance, no fabricated headlines; check latest live reservations first.

**Self-prompt v7.9:** begin at #108/#297 and exact current integrated source; respect latest owner age-free/text-only/no-runtime-AI, Echo ban, held unadmitted abilities, 50 useful executable cores and one free APK lane. Continue from the actual Balance vertical review (not just a counter), verify complete policy/receipt/admission and real mechanical value before further generalization. Do not claim 28 attributes implemented from one synthetic fixture. Preserve reviewed treatment, appointment, tactical, NPC work-role, inventory and native editor work. Resolve peer overlap before changes and save actual evidence and decisions in existing domain notes. Rollback omit this isolated review successor; no existing save, main, peer ref, selected APK/build or device was touched.


## CURRENT — v8.0 production attribute dependency reconciliation (2026-12-13 AST)

Reservation #108 7667714253. This is a targeted cross-domain design/evidence checkpoint, NOT another natural attribute implementation or an independent approval. Prior v7.9 synthetic vertical remains intact. Current shipped internal preview source 17b8da353add64eb0eaf9c0f94d9201d3b24bbb9, build run 49034061732, #108 7661212811 reports 46/46 and signed isolated preview artifact; no device acceptance. Balance and role native modes inactive. Latest #326 7662279505 / 7662332169 / 7662480410 supersede old character setup assumptions; actual onboarding candidate 1173f499e1b452f539a807864bc888ad26cbad89 preserves V2 profile plus separate initialConditions (not integrated). The historical age tables above are reference history only. No age, age proxy, automatic birthday grants or plateau. Owner approved narrative setup before world genesis, conditional family and intended core distinct from acquisition. Do not use background text, family wealth, alignment, intended ability or field allocation as unreviewed natural attribute grants.

### Exact lookup map — use these pointers instead of scanning again

| Area | Current authority / actual implementation | Completion gate |
|---|---|---|
| Owner decisions | main AGENTS.md and docs/OWNER_DECISIONS.md; #108 latest and #326 owner updates | newest subject-specific decision wins; preserve old evidence |
| Creation and genesis | 1173f499 mobile/godseed_onboarding_candidate.mjs ee9e4930; preview mobile/age_free_creation.mjs 7af0a5b6 and age_free_profile_candidate.mjs 2ac32b15 | single atomic initialConditions + V2 profile handoff, stable natural initialization, no silent dropped decisions |
| Natural Balance | a900c45 tools/b2_training.mjs d27ab999 | current exact policy only synthetic FIX-P/M1A-FIX/BALANCE-REVIEW-A, initial 7, not a production generator |
| Action and time | preview tools/m1a_demo_gateway.mjs 5db54710 | one Clock/CAS, exact action admission and replay; selective merge role/Balance shared gateway and narrative_player_flow |
| Health | preview tools/h1_health_review.mjs a1c8da25 and tools/h1_clock_binding_review.mjs | actual current health/limits; no duplicate injuries or recovery logic |
| Encounter | preview tools/m3_encounter_review.mjs be0a67a3 | actual consent/contact, fixed review outcomes, safe withdrawal |
| Status and historical receipt readers | a900c45 status panel/model, preview tools/b2_chronicle.mjs 3dbc5bb7 | scoped natural versus effective value, versioned effects, historical byte compatibility |
| Native | preview mobile/clock_feature_review_options.mjs cc41562f | exact existing four-feature config rejects extra options; do not simply add a UI toggle |
| Final ability and APK scope | #297, #108, owner 50-core requirement and text-only lock | actually executable distinct cores, offline, one reviewed build and installed acceptance |

### Executed new boundary characterization — 12/12 predicates

Four exact repository JS sources fetched: preview tools/world_calendar.mjs 0ff8c58a413f2d6dd99de7b41a3efc9fd960e826; h1_health_review.mjs a1c8da253c6166ab90ddfef32fd334e4bec92cd8; m3_encounter_review.mjs be0a67a30f38eb6df165c9fcf9916092a4997121; a900c45 tools/b2_training.mjs d27ab9993304d19efb7bc1617afcaf6772ea5e81. Executed actual exports with V8 import/export adaptation, no substituted health/encounter reducers. Constructed synthetic H1 policy version test-v1, HP period 60000, minor fixture-leg-bruise at leg with mobility limit and 60000 natural eligible ms; two subjects FIX-P/FIX-W each 10/10 HP. M3 required exact fixture definition LOC-0003, FIX-W, 5000ms, max exchanges2, losses2/1, injury fixture-leg-bruise, authority synthetic-test. World M1A-FIX/BALANCE-REVIEW-A revision0 at1000, FIX-P in LOC-0003, transit null; availability present/consented/contact_available true, both recovery eligible (actual encounter overrides participants during action). Open H1 and M3; advance ENTER then EXCHANGE then GUARD using actual current revision and contiguous intervals. Checks: enter offered; guard initially offered; injury added; player HP8; mobility limit reported; guard still offered despite mobility restriction; withdrawal retained; canPracticeTraining with player at LOC-0001/transit null and foundation3 returns true without H1 data; guard resolves and ends bounded encounter; injury remains; actual Balance open revision0 initial7; ordinary epoch E2 throws. These are successful characterization checks of current behavior and missing interfaces, not proof of combined gameplay, a defect in every injury case, or approval of the synthetic mobility rule. Current guard may be intentionally feasible while injured; actual semantics need affected review. H1 binding permits health-dependent actions above zero HP except grip-limited drills, not a complete action-specific restriction model. No new native Node, SQLite, React or Android execution; no actual world gateway transaction in this checkpoint.

### Delegated next non-training application proposal — independent review required

Use the existing M3 guard/distance action as first candidate, rather than making normal travel depend on Balance or arbitrarily reducing HP damage. Natural Balance should influence execution of a clearly authored footwork technique; health limits and terrain determine whether the particular movement is feasible. Separate ordinary guard, optional footwork and safe withdrawal; do not remove every defensive choice when injured. Do not invent thresholds, probabilities, universal mobility penalties or speed multipliers. The current fixed guard outcome has no Balance input, so first review an explicit versioned effect and action-specific condition rule with health/encounter/progression owners. Use actual H1 limits and committed outcomes rather than a new HP/condition system. Preserve consent, partner presence, privacy and existing route authority. Keep natural value and effective performance separate; temporary restriction never decrements natural Balance. Keep withdrawal feasible under current authority regardless of Balance.

First solve reviewed stable age-free initialization in the existing genesis contract: trusted world seed, stable actor ID and explicit reviewed history inputs; persist once, no UI generation, no name/alignment/ability intent bonuses, no retroactive random reroll. Define numeric production growth only after actual play pacing review; completed eligible practice and natural ceiling 20, no automatic reward for merely selecting/waiting, no natural growth for interrupted/physically ineligible practice unless reviewed actual partial progress contract. Old course receipts remain historical evidence and cannot silently grant growth. Use pinned policy + versioned typed receipt + existing atomic commit and exact causal replay. No new writer, clock, save or generic progression engine. Before adding another attribute demonstrate a distinct real gameplay consequence, compatible economy/awakening/health/encounter composition, failed commit recovery once, reopen, old receipts, native file SQLite and Android. If affected review blocks this, move to unreserved public events/news with actual provenance, not repeated characterization or further provisional attribute copies.

### Self-prompt v8.0 — finish the actual game

Start from #108 latest reservations and #326 owner onboarding, exact selected source, this map and #297. Distinguish released review from integrated from installed; never transfer test passes across changed source. New decisions: use existing attribute note instead of a new competing master index; propose authored footwork as first nontraining capability rather than generic travel gating; defer numeric balance and live code until affected review. Reconcile one area at a time in dependency order: (1) narrative setup and atomic genesis, (2) ordinary actions/world clock/persistence, (3) NPC/family/relationships/economy, (4) natural attributes/health/combat, (5) actual abilities/acquisition/mastery, (6) events/news/quests, (7) UI, integrated recovery/offline/Android release. Work may proceed concurrently only on nonoverlapping reviewed slices. Preserve artwork lock, no runtime AI, no age, Echo prohibition, held unadmitted abilities, one acquired core, 50 useful executable cores, one authoritative free build lane. For each area verify newest owner record, current branch and reservations, actual runtime paths, acceptance and player capability; record exact source/test scope and decisions in existing domain files. Avoid new audit loops: once a gate is known either implement the reviewed increment or switch to an unblocked area. No code/save/APK/main/peer branch changed here. Rollback this appended checkpoint only; do not discard prior working review. Next: affected owners review initialization/footwork receipt and combined composition; implementation requires reviewed contract, not approval inferred from this note.
