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
