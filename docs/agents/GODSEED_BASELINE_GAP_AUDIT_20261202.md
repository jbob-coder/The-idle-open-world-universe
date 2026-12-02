# Godseed — baseline gap audit 01 (2026-12-02)

Owner instruction: use the supplied reference as a reusable quality benchmark, not a complete specification. Identify and resolve gaps autonomously under existing ownership and independent-review rules. This audit uses the previously documented screenshot observations and freshly inspected repository source and PR metadata; it is not a full device playtest.

## Verified evidence and priorities

| Priority | Area | Evidence and gap | Next reviewed increment / owners |
|---|---|---|---|
| P0 | Narrative opening and real personal circumstances | #267 is open, two read-only pages, revision-zero disk reopen repeats introduction. CharacterPanels.js 68407630da3e4f3dbcce060681aceb80698b69a8 explicitly says background, age, mastery and alignment have no mechanical effects in the B2 fixture. | 04/02/01/03: establish age-free personal history and actual state at initialization; preserve previous saves; integrate #267 only after review. |
| P0 | Meaningful conversation | #255, #260, #263 are open and stacked; #263 review-only mixed receipt gateway is not Android activation. #255 catalog blob 62bfafc1e0b7c787d5e48164b26f028aef7a13ec has 16 brief authored outcome variants, mostly action confirmations; TALK.completed has only two brief paragraphs and no substantive conversation topic. | 04/02/01: review existing stack and propose one substantive ordinary-life topic with real eligible NPC, consent, refusal, knowledge and durable outcome. No competing engine or silent content-version edits. |
| P1 | Attribute explanations | CharacterPanels lists 28 human, 10 combat and 7 superhuman labels; initial_human_attributes.mjs ca0ac719cb0e5482c4cee817a5fddbde1a195001 derives 28 starting scores, not live progression. Precision is repeated across categories. | 03/04: reviewed namespaced definitions and read-only help linked to actual category and scale. Do not fabricate formulas or expose hidden values. |
| P1 | Finance, employment, relationships | player_preferences.mjs 975fecbfb83f040f97960b8253d9c15cafb8cd12 can display actual supplied health/credits or null; CharacterPanels does not demonstrate a complete personal economy or relationship projection. | 02/01/04: inspect existing domain contracts and connect real qualification- and circumstance-based personal history, transactions and directional relationship state; not a claim that other branches lack these systems. |
| P0 release gate | Android | #267 states native UI/gateway/full suite/APK not run; #263 review-only. | 04 and rotating integrator: review compatible stack, verify actual build tooling and run integration/device gates. Do not call a candidate a playable APK. |

## Blocking policy conflict — age-free migration

The inspected preview still implements obsolete starting age and age-derived attributes. Open #249 (owner decision 2026-12-01) explicitly prohibits biological age, aging and proxies for players/NPCs. Main still contains older age language, and #262 reference notes also contain it; treat these as superseded, not a reason to retain age-based design. #253/#256/#264 migration candidates and #254 age-free attributes must be reviewed and reconciled before activation. Preserve calendar and actual event histories; no destructive save migration or age-based eligibility. This correction does not establish any new character life-stage system.

## Next implementation proposal: first meaningful ordinary-life encounter

Choose the existing lobby encounter rather than adding a second narrative engine. First review #255/#260/#263 and the state contract with 01/02/04. Preserve existing receipt text and versions. Add a new authored topic only if a reviewed gateway action can identify the participant and record actual information; never add a new promise, contact or relationship effect solely in prose. Existing greeting/name/contact actions remain concise; substantial passages belong to meaningful interactions, not every movement or greeting.

Proposed topic (noncanonical editorial example, not a new fact): asking a present, consenting resident for orientation to the building and neighborhood. Keep the scene grounded in registered locations and knowledge. If only the stair/entrance facts are available, do not invent street names, jobs, family ties or future meetings. A future NPC-specific reply and any knowledge effects need an authored catalog plus reviewed evidence fields. Optional topic does not block free exploration or advance the clock until a committed action.

Flow:
```text
B2 introduction (read only)
  -> committed travel to lobby
  -> actual presence + eligible interaction
  -> select topic (no mutation)
  -> Continue: authoritative action
     -> accepted: authored topic response + committed known facts
     -> refused: authored refusal, no topic knowledge
     -> unavailable: authored safe outcome, no fabricated reply
  -> persistent receipt / existing versioned reader
  -> free exploration or next eligible authored interaction
```

Acceptance cases:
1. No character age, aging, date of birth or derived age proxy; history and opportunities rely on actual qualifications and circumstances. No assumed tenancy, job, compulsory relationship or invented biography. Keep custom biography text unvalidated for mechanics.
2. Reading/selecting/cancelling has no clock, knowledge, trust or resource effects.
3. Accepted topic conveys only actual recorded facts; refusal/absence never grants them. NPC cannot be identified by name before disclosure.
4. Repeated Continue, stale presence and reopening do not duplicate actions or knowledge; prior v1 receipts replay byte-identically.
5. Authored prose is original and sufficiently substantial when a topic supports it; routine greetings remain short. No generated runtime prose or copied reference values.
6. Integrate the actual compatible Android source, run focused and full relevant tests, and record APK/device results separately.

## Decision and limits

Priority order is an autonomous proposal, not new owner-approved canon. No numerical balance rules, actor history, or physical benchmarks changed. No runtime tests or build executed in this documentation-only audit. Existing open PRs retain their ownership; independent review and actual implementation remain pending. Follow the existing charter and coordinate through #108. Next action: get the compatible dialogue and initialization contract reviewed; work on the read-only attribute help in parallel only with 03/04 coordination.
