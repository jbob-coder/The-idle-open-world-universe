# GODSEED — Personal life, progression and status reference

Date: 2026-12-02. Source: owner-uploaded Hero or Villain: Genesis screenshots IMG_6967.png–IMG_6976.png (10 images, visually inspected). Owner requested continued documentation. This is a reference study and proposed adaptation, not approval of every source mechanic. No third-party images, prose, named characters or game data are included. Existing Godseed owner decisions override reference examples.

## Observations by image

| Images | Observed mechanics and presentation |
|---|---|
| 6967–6968 | Returning home provides a natural transition from an action sequence to retrospective character development. A school certificate prompts six achievement choices across writing, invention, marksmanship, martial arts, first aid and civic activity. A mechanics note explains that professional skills influence job performance and may reveal additional information. |
| 6969–6970 | Selected school activity receives a specific follow-up passage. A second memory choice establishes past romantic experience or absence of such experience. The example includes different people, overlapping histories and no prior relationship. |
| 6971 | Current reading interests are selected separately from past school activity: journalism, engineering, shooting/hunting, martial arts, medicine and law. The story explains how work and ordinary responsibilities constrain study time. |
| 6972 | A bank statement presents a salary of $4,110/month for the example lawyer. A mechanics note links salary to profession and related skill. This shows a relationship between systems, not the actual underlying formula. |
| 6973 | Six housing choices with monthly costs, including two visibly unavailable expensive options. Affordability appears relevant, but the screenshot does not establish the exact predicate. |
| 6974 | Status page: alias, enhanced-human rank, name, surname, gender, occupation, apartment (undetermined in this example), five percentage attributes and ordinary skill bars. |
| 6975 | Six ordinary skill bars; maximum health described as endurance multiplied by four, example maximum 16, current health 100%, monthly salary $4,110 and money $4,310. Six paired personality scales (arrogant/humble, aggressive/peaceful, charismatic/awkward, vigilante/paladin, kind/harsh, cautious/impulsive). |
| 6976 | Personality scales continue, followed by two individual relationship percentages, Powers section heading, and options to open weapons/inventory or attribute explanations. The actual power list and inventory contents are not shown. |

## Policy correction (2026-12-02)

The newer explicit owner rule in #249 (2026-12-01) prohibits character biological age and aging, including age-derived proxies. Any age-specific language below describes obsolete preview behavior or historical proposals, not an active Godseed requirement. Replace age-based opportunities with actual qualifications and circumstances, preserve world calendar and event history, and use reviewed migration rather than deleting saves. The reference-game observations remain valid.

## Confirmed Godseed constraints

Common starting residence Apartment B2, background-specific histories, relationships, finances and responsibilities; substantial ordinary-life introduction before the meteorite encounter; original AI-authored content bundled during development, no runtime AI model; text-first presentation; staged selection then Continue; reading alone consumes no fictional time. Human and superhuman attributes remain separate; fields/masteries remain distinct from background and powers; clean and dirty Credits; preserve existing Godseed palette, status/phone and reading controls. No forced relationship history, career, or allegiance. Age-specific experiences and opportunities must be feasible for the selected age (existing creation validation permits 5–18). Do not import an adult employment, independent rental or school-graduation history for all starts. No adult/mature content. The common B2 starting address is not a license to assign independent tenancy to children.

## Proposed adaptation and ownership

1. Narrative character history (04 with 01/02/03): use prepared memories and context-specific choices to establish prior activities and personal circumstances. Choices resolve to typed, validated history records and authored follow-ups. Retain the current creation draft and review flow until a replacement contract is reviewed; do not charge the same mastery allocation twice or retroactively alter historical facts. No history is inferred from arbitrary custom biography text.
2. Personal development (03 with 04): distinguish background, prior exposure, verified qualification, current interest, learned skill, attribute and superhuman mastery. A hobby is not automatically a qualification. Age-appropriate study, training and practice may improve established skills through real actions. Link skills to applicable opportunities or information only through explicit conditions.
3. Personal relationships (02 with 04): authored histories can reference only registered actors, with age-appropriate friendships, family, mentors and optional relationships where appropriate. Allow no prior relationship. Store actual shared history, directional relationship dimensions and knowledge provenance. Do not imply romance is required, invent private NPC motives, or treat percentages as mind-reading.
4. Employment and finances (02 with 01/03): occupation and skill/qualification influence eligible jobs and compensation under reviewed rules. Use actual employment contracts, fictional dates, receipts, balances, and age-appropriate education/support circumstances. Do not invent salary, rent, debt or benefits from background prose. Recurring income/expenses require exactly-once ledger effects. Show known amounts using Godseed Credits; preserve clean/dirty currency rules. Apartment B2 is common at creation; optional later housing moves are a proposal, not a new owner-approved start rule.
5. Status (04 with domain owners): identity, age, background, location, occupation/education, finances, human attributes, field mastery, superhuman profile/techniques, personality tendencies, public standing, known relationships, inventory, explanations. Render only actual allowed projections. Show unknown/unavailable separately from zero. Bars are optional presentation; no forced switch to reference percentages, red/blue colors or maximum-health formula. Preserve Godseed's established human-scale and distinct progression scales until reviewed. Personality traits should describe accumulated behavior rather than force future choices; independent dimensions may be better than forced complementary pairs (e.g. cautious and compassionate can coexist). Relationship values are individual and directional, with appropriate player knowledge.
6. Conditional choices (01/02/03/04): visible locks only when the option and reason are knowable. Actual affordability, age, qualifications, access, prerequisites and availability govern admission. Revalidate on Continue; stale or invalid action cannot mutate state. Hidden opportunities remain undisclosed until discovered. No invented warning or numerical values.

## Proposed flow

```text
Selected background and age
          |
Authored history / age-eligible decisions
          |
Validated initial profile + actual history records
          |
Apartment B2 / ordinary-life scenes
          |
Education or work / study / relationships / exploration
          |
Authoritative clock and committed domain effects
          |
Status + knowledge + finances + relationships
          |
Next eligible authored scene or free RPG activity
```

## Existing implementation evidence

Inspected build/godseed-owner-playtest-027: mobile/character_draft.mjs blob 71ae8c7faecc7da7ad912b7aa587a18046feb29b; mobile/CharacterPanels.js blob 68407630da3e4f3dbcce060681aceb80698b69a8. Draft stores name, age (5–18), alias, one of six backgrounds, custom text, six-point allocation across eight disciplines and declared alignment. Creation review explicitly says age/background/mastery/alignment are not yet mechanically effective in the B2 fixture. The status component derives initial human attributes and shows recorded activity/practice; live combat/superhuman attributes not connected in inspected component. Initial allocations are not earned mastery. Actual economy, relationship and personality domain behavior was not comprehensively audited here; UI evidence does not establish absence or presence of other branches' implementations.

## Acceptance criteria for later implementation

- History selections stage and commit once through reviewed initialization or action contracts; no duplicate rewards, inconsistent history or mutation while reading.
- Age-appropriate cases (young child, adolescent, adult transition) with no invented qualifications, income, housing arrangements or relationship history.
- Skill and profession effects trace to validated rules. Income and recurring costs settle once per due event, persist across reopen, and do not create or destroy funds outside approved transactions.
- Ineligible visible actions cannot be committed; unknown alternatives do not leak hidden data.
- Status is derived from the actual saved state; missing/unknown never becomes a fabricated zero, percentage, rank, salary or relationship.
- Authored follow-up reflects actual history and outcomes; no runtime AI, cloned source prose or copied IP.
- Review exact contracts with Agents 01–04, run focused and integration tests, then native Android build and device checks. No tests or APK built for this documentation-only request.

Unresolved: which retrospective choices belong in character creation versus later narrative; actual age-dependent household and education/employment rules; skill and wage formulas; rent/support policies; personality dimensions and visibility; relationship metrics and player knowledge; approved status presentation. Reference values and formulas are examples only, not Godseed balance.
