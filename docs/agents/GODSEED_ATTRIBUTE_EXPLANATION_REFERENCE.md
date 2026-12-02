# GODSEED — Attribute explanations and capability reference

Date: 2026-12-02. Source: seven owner-supplied Hero or Villain: Genesis screenshots IMG_6977–IMG_6983, visually inspected. Continuation of the owner-directed reference documentation. Source mechanics are observations, not Godseed balance decisions. No third-party screenshots, game prose or assets are reproduced.

## Policy correction (2026-12-02)

#249 records the owner prohibition on character age and aging. Age-derived initialization and age-context recommendations below are superseded; retain the natural 0–20 scale, use approved non-age-based origins and progression, and review #254 and migration dependencies. No biological-age proxy may be introduced.

## Observations

| Images | Observed |
|---|---|
| 6977 | Introduction says six fundamental attributes describe physique and mental capacity and are harder to change than trainable skills. Strength explanation and tiered fictional lifting/attack benchmarks. |
| 6978–6979 | Remaining strength tiers and agility explanation: movement, acrobatics and evasion, escalating from limited mobility to extraordinary fictional capabilities. Endurance introduction begins. |
| 6980 | Endurance explanation covers exertion, environmental tolerance and survival of damage; source maximum HP formula is endurance × 4. Intelligence begins. |
| 6981–6982 | Intelligence links reasoning, education, invention and engineering skills; illustrative IQ and technology tiers. Psyche explanation covers willpower, mental defense and relevance to mental powers. |
| 6983 | Remaining psyche tiers, followed by navigation to weapons/inventory or main stats page. |

Five unique attributes are actually visible: strength, agility, endurance, intelligence and psyche. Although the introductory text claims six, the sixth is not shown; do not infer it. The source uses common numeric bands below 6, 6–9, 10–20, 21–30, 31–50, 51–70, 71–90, and 91+. Descriptor names and capabilities differ by attribute. Strength ranges describe an ordinary human through extreme fictional lifting capacity. Agility and endurance use escalating fictional combat performance; intelligence uses IQ ranges and invention tiers; psyche uses progressively stronger resistance to mental effects. These are source-game conventions, not validated human biomechanics, psychometrics or Godseed formulas. The source HP multiplier, IQ conversions, extraordinary combat examples and labels are not approved for Godseed.

## Verified existing Godseed design

Inspected build/godseed-owner-playtest-027:
- docs/ATTRIBUTES.md blob b21664fe4a1324dffb48cd9f761da62aa9975fbe: approved natural scale 0–20, independent variation, age reference ranges, natural progression plateau around 40, separate enhancement/effective values. Age ranges are game design reference values, not scientific population norms. Exact measurable benchmarks, growth and stacking formulas remain pending.
- mobile/initial_human_attributes.mjs blob ca0ac719cb0e5482c4cee817a5fddbde1a195001: deterministic 28 initial human values (10 physical, 10 mental, 8 social) derived from validated preview profile and age-specific ranges. Age-five extrapolation explicitly provisional. Not live effective values or training progression.
- Prior inspected mobile/CharacterPanels.js displays additional combat and superhuman categories, but unavailable live values must remain unavailable. Existing 45 displayed categories are 28 human baseline fields plus 10 combat and 7 superhuman labels; do not treat all as independent base attributes or assume all are implemented. Duplicate label Precision needs namespaced IDs and contract review.

Approved natural human bands:
| Value | Meaning |
|---|---|
| 0 | Specific capability absent |
| 1–3 | Very limited |
| 4–6 | Below average |
| 7–9 | Ordinary adult reference range |
| 10–13 | Developed |
| 14–17 | Exceptional |
| 18–19 | Elite |
| 20 | Peak natural human reference |

Eight is an adult reference point, not a universal default, minimum, or forced mean. Child values should be interpreted in age context. Separate natural, temporary/effective and supernatural contributions. A value above 20 in effective performance does not raise the natural ceiling.

## Proposed Godseed explanation design

Use original attribute definitions and meaningful capability examples based on the game's actual implemented rules. Keep categories distinct: natural human capability, learned field skills, derived combat performance, temporary effects, and superhuman attributes/ability mastery. Do not merge them into the reference's single scale. Examples below are design intent, not verified formulas:
- Strength: force capacity, load handling and applicable physical actions. Actual performance depends on technique, leverage, condition and enhancement.
- Agility: rapid movement and changes of direction; distinct from balance, coordination, reaction speed and derived evasion.
- Endurance: tolerance of sustained exertion; distinguish durability, recovery, actual injuries and health. Do not assume HP = endurance × 4.
- Intelligence: learning and general problem-solving capacity, distinct from knowledge, reasoning, education, and engineering mastery. Do not equate a fictional score with IQ or guarantee invention.
- Willpower (Godseed mental attribute): persistence and resistance to applicable mental influence, distinct from composure and enhanced mental defenses. No new Psyche attribute without approved non-overlapping role.

Each explanatory entry should have a stable namespaced ID, label, category, scale/unit, definition, actual gameplay dependencies, age context where relevant, verified capability bands/examples, source/ruleset version, and explicit unavailable/pending status for unimplemented effects. One catalog should feed both engine checks and the status help screen; do not create divergent UI-only formulas. Examples must not promise success: show how condition, learned skill, equipment, environment, opposing ability and action requirements affect results. Avoid insulting disability or intelligence labels; descriptions should explain capability rather than a person's worth.

Proposed reading flow:
Status → category → attribute → meaning and current known values → benchmark/action dependencies → return to status or story.
Help navigation is read-only, does not commit time or grant progression. Unknown is not zero. Do not expose hidden NPC or power data. Display confirmed natural bands independently of pending enhanced scales. Keep original Godseed presentation; do not copy reference art or numerical mappings.

## Review and implementation gates

Agent 03 owns attribute definitions, progression and modifier contracts; 01 owns state/transaction/persistence; 02 supplies age/condition and actor context; 04 implements read-only explanation UI using validated definitions. Resolve duplicate concepts/labels and ensure stable IDs before schema changes. Verify non-overlapping responsibilities and modifier ordering; no double-counting of natural attributes, derived combat values or skill modifiers. Preserve save compatibility. Test boundaries 0, 1, 3, 4, 6, 7, 9, 10, 13, 14, 17, 18, 19, 20 and invalid values; age-appropriate interpretation, unknown vs zero, enhancement separation, read-only navigation and consistency of actual choice checks with descriptions. Do not finalize physical benchmark conversions, HP formula, enhanced ranks or training rates without review.

Documentation only: no new implementation, tests, build or APK performed. Latest source observations supplement GODSEED_PERSONAL_LIFE_REFERENCE.md and existing owner decisions; they do not replace docs/ATTRIBUTES.md.
