# GODSEED — First playable: unresolved decisions and acceptance scenario

2026-12-15 AST. Independent planning lane requested by owner in voice while Natural-15 approaches completion. This is a scoped design/acceptance proposal, not new canon or production activation. No changes to progression rules, peer-owned runtime, main, APK or player saves.

## Verified starting point

PR #330 head a61055afbc199834c2f0c36533ad7da841585625, base integration/godseed-main-consolidation-20261214, draft and unmerged. Original job 153129197167, run [49710370912](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/49710370912), exact executable 89dd70217d97261c26d9c90e00682b6ee1857236: 59/59 domain/gateway and 7/7 actual file-SQLite tests, no failures/skips. NATURAL15_CREATIVITY_SQLITE confirms Creativity5 / Strength1 / Balance1, clear passage, rollback and cold reopen. **10/15 scoped gameplay effects**, five social attributes remain. Not a full-game percentage. Prior all-one craft scenario passed 64 tests. Final tuning and installed Android acceptance remain open.

Authority: docs/OWNER_DECISIONS.md and docs/WORLD.md at the pinned head; master ledger [#297](https://github.com/jbob-coder/The-idle-open-world-universe/issues/297) with Dec 13 NPC calendar-loop correction; [#330](https://github.com/jbob-coder/The-idle-open-world-universe/pull/330) current review. Older references to 28 natural stats, training repetition, full life simulation, or earlier candidate mechanics are historical where contradicted by the latest owner direction. No change to the master ledger's ownership.

## Unresolved decisions, ordered by delivery impact

| Area | Known direction | Unresolved / proposed acceptance |
|---|---|---|
| First playable loop | Text RPG, optional work, hero/villain opportunities; no runtime AI | A new all-one character needs meaningful choices before awakening and after it, without a job or mandatory grinding. Define two contrasting multi-day paths and compare actual state/receipts. P0. |
| Event architecture and pacing | Authored opportunities with deterministic consequences | Specify availability, choice, resolution, lasting consequences, closure, alternative opportunity and return to free exploration. No automatic identical event each day or mandatory forced alignment. P0. |
| NPCs | Character-specific authored calendar loops and deterministic variants, not full real-life simulation | Distinct schedules, reactions, knowledge boundaries and consent; leadership needs genuine multiple participants, not one NPC renamed a group. Coordinate existing social implementation lane. P0. |
| Character progression | 15 natural stats start at 1, natural cap 20, shared contextual requirement/outcome checks | Point source, frequency, allocation, costs, scaling and relation to combat, exploration, hero/villain play not approved. No implementation before all 15 and owner design review. P0 decision gate. |
| Abilities | One fixed core, no runtime AI; locked authored techniques/mastery; 50 eligible cores is owner-recorded delivery scope | Reconcile intended core selection with eligible awakening, acquisition, effects, resource costs, counters, mastery and distinct reachable content. Do not infer a current catalog completion count from this audit. P1. |
| World time and economy | Explicit travel links, one clock, work optional money source | Player-facing time simplification is still a proposal in OWNER_DECISIONS.md. Favor meaningful action durations and limited routine administration; don't remove real timing/schedules or alter clock history. P1. |
| Combat and consequences | Text-only; contextual attributes, real HP/injury, ability effects | Calibrate HP/damage/recovery, meaningful defeat and withdrawal, long-term consequences; investigate separately reported wound-capacity concern, no confirmed production reproduction. P0 safety/quality. |
| Delivery | One authoritative save/Clock; offline Android Galaxy A54 | Integrated genesis, exact-version migration, cross-domain regression, device install/play/reopen, editorial/UI audit, no hidden placeholders. Current isolated native tests are insufficient. P0 release gate. |

## Proposed first-playable acceptance scenario (not authored canon)

```mermaid
flowchart TD
 A[New all-one character] --> B[Choose local exploration or optional work]
 B --> C[Encounter an available authored opportunity]
 C --> D[Help]
 C --> E[Exploit or refuse]
 D --> F[Resolve and commit outcome]
 E --> F
 F --> G[World state and NPC knowledge change]
 G --> H[Explore or pursue eligible awakening]
 H --> I[New day and independent opportunity]
 I --> J[Save, close, reopen, verify continuation]
 J --> C
```

Two disposable paths from the same reviewed opening profile, same initial world/time and fixed admitted content version. These are acceptance requirements for future integrated content, not assertions of presently playable paths.

- A: no employment; explore, take a feasible ordinary protective action, reach an eligible awakening if available, use an acquired technique in a meaningful encounter, return/rest, continue on a second authored day.
- B: no employment requirement; exploit or refuse a different available opportunity, pursue an alternative route/resource/interaction, choose whether to awaken, face a credible consequence or withdrawal, continue on a second authored day.
- Both paths: all 15 natural starting values equal one; no artificial growth or progression until approved; no forced story chapter or routine grind; choices must be meaningful at starting capability. Ordinary actions remain available. At least one opportunity is genuinely different between paths and at least one consequence persists into a later interaction. Do not use hidden knowledge in player text; NPC consent and reactions are independent. Travel and event windows reconcile. No automatic success from a stat alone.
- Compare exact source, initial/save identity, receipt order, time, location, finance, inventory, health, acquired ability, NPC knowledge/relationship, event lifecycle and displayed prose. Inject a failed save and duplicate command, verify exactly one commit after retry and exact cold reopen. Reject unavailable/stale choices. Run on one integrated Clock host and later on the actual target device; do not claim a full release after one test.

## Priority recommendation

Finish the social five without starting progression. In parallel, scope the first playable two-path scenario using existing event and calendar infrastructure rather than new subsystems. Require a genuinely multi-participant Leadership scenario; the existing FIX-P/FIX-W fixture alone is not sufficient. After integration, perform the owner-required progression design review and then expand content and calibrate. No additional crafting expansion in this lane; basic marker world utility and general content breadth are deferred. Avoid duplicate CI or taking ownership of another agent's files without coordination.

## Limitations

Read-only inspection of current owner/world docs, issue #297, PR #330 and its independent QA comments; no new runtime test was executed for this planning document. Existing source-specific test logs above were actually retrieved and inspected. Does not independently establish current status of every other PR, production migrations, 50-ability inventory, full release or APK. All example scenarios and thresholds are provisional except recorded owner decisions.


## Owner clarification — narrative predominates over action menus (2026-12-15 AST)

Owner clarified in voice that GODSEED must feel like a novel and have more text than actions. Preserve the approved text-only UI, existing navigation and selection/Continue contract. This is a narrative pacing and presentation requirement, not authorization for a new UI or removal of player agency.

Proposed implementation interpretation: substantial contextual prose is the primary reading surface; concise, distinct action choices appear below it only at meaningful decision points. Combine routine details into a coherent passage when the existing world/receipt contract permits. Expand important encounters, conversations and consequences naturally; use shorter passages when an ordinary transition does not merit extra detail. No rigid paragraph word count, forced action count or text-to-button ratio is approved. Do not pad prose, force choices to obtain more text, invent facts, or hide important action costs/risks. Preserve reading continuity and previous passages, and let the next committed result continue the scene. Combat and urgent choices may require a faster cadence without abandoning the narrative format.

Acceptance: inspect actual rendered multi-day play; check that prose is the dominant experience, choices are meaningful and compact, context stays consistent, and the player is not repeatedly interrupted by trivial menus. Compare exploration, social dialogue and combat at target phone width. Human reading/interaction review is necessary; automated receipt checks alone cannot establish novel-like pacing. No UI/runtime change or test execution by this clarification.


### Narrative-first UI: first scoped correction — 2026-12-15 AST

Source audit: `mobile/index.js` at ebc0eb56ce45e440aa495e1db3fc26c1ba938008 displays only latest committed passage in main story and full prior passages in Action history, consistent with the later approved layout; opening and several travel/interaction outcomes in `mobile/b2_novel.mjs` are one or two short sentences. This is a real risk to the novel-first pacing goal, not proof of a rendered device failure. Existing prose identity is version-bound; do not rewrite historical receipt-derived text or change old replay output. A future authored-content revision must add substantial contextual prose for important scenes, retain shorter mundane transitions, and test two multi-day paths. No blanket minimum word count or arbitrary removal of feasible actions.

Small implemented fix: `mobile/scoped_action_catalog.mjs` exports `hasAdditionalActions`; `mobile/index.js` only displays Other actions when at least one currently authorized choice is not already visible. All shortcuts, contextual alternatives, selected-action metadata, Continue, recovery, and separate history remain intact. No change to Clock, game state, saves, or historical prose. Added coverage to existing `mobile/check_scoped_action_catalog.mjs`. Exact executable c7a181b09bd52eaa0a3dc829d23ee961d25cecaa: ran actual fetched catalog, row predicates and existing test body with import/assert adaptation in isolated V8, **74/74 assertion calls passed**, including empty/one/two actions, complete incident alternatives, hidden actions, stale/duplicate choices, selection without commit, and catalog-close behavior. This is not a Node native suite or rendered React Native/Android test; no CI rerun. Keep next coordinated full native run responsible for regression inclusion. No full-playable or new attribute acceptance claimed. Preserve social-five implementation priority and progression gate. Remaining narrative work is authored scene depth and actual reading acceptance, not repeated cosmetic adjustments.


### Opening experience editorial phase — 2026-12-15 AST

Owner requests rethink from the beginning, staged editorial changes, engaging opening and avoidance of cliché/uncomfortable artificial prose. Review stages: (1) opening and character setup, (2) actual early world encounter and meaningful decision, (3) continuing scene/result/dialogue pacing, (4) rendered multi-day reading and regression. Avoid invented hooks, private motives, padded text and forcing alignment, jobs or progression. Use concrete observations and character-specific details, varied natural sentence lengths, concise functional questions when configuration genuinely needs them, and substantial passages for consequential events. Do not mistake long text or a word-count target for reader engagement.

Implemented phase 1: `mobile/narrative_setup_review.mjs` revises 19 prompts only, preserves scene IDs, option IDs/text, conditions, allocation and genesis logic; `mobile/b2_introduction.mjs` advances reading-only introduction from v2 to v3, edits six backgrounds and common B2 opening, removes meta commentary/menu instructions, retains two-page handoff, known geography, and no capability/relationship/finance grants. Existing committed receipt-derived prose and saves untouched. Exact source 94eff544ef6a2b98724ee41f11171864a908f840, original setup baseline 189692e1a1942d54da4a7c5c8a188ed4ab84ff8c. Executed actual fetched intro and test bodies with V8 import/assert adaptation: 8/8 tests, 105 assertions; actual controller plus before/after authored scene definitions (one synthetic admitted core/discovery) 60 completed representative conditional paths, 5,423 assertions, identical structure, choices and prepared answers. First harness lacked structuredClone; rerun with JSON clone for plain test data passed. Not full setup/genesis, Node native, RN/Android or reader-engagement validation. New intro page version not a save migration. Shorter clean passages here intentionally replace padding; subsequent significant world scenes need richer grounded prose and actual event options. No fixed count, mandatory plot or progression. Next substantive phase: select a genuine early admitted encounter with meaningful choice at all-one, establish its visible context and write versioned result prose, then compare two play paths. Do not expand presentation indefinitely while five social attributes remain open. No new CI or production activation.
