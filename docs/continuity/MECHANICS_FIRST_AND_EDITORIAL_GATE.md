# GODSEED — mechanics-first completion and final editorial gate
Owner direction received 2026-12-13 AST. Coordinator review packet; not peer-approved, runtime activation, or release acceptance. Use #297 as the single completion ledger and #108 for reservations; this file is a navigation aid, not a replacement backlog.

## 1. Authority and scope
- Current explicit owner instruction takes precedence over historical realism-heavy proposals: GODSEED is a fictional text RPG centered on balanced character statistics, abilities, exploration, meaningful heroic/villainous opportunities, decisions and consequences. Employment is an optional simple income source, not a prerequisite or realistic career simulation. Preserve earned wages and historical obligations; avoid new payroll bureaucracy or compulsory routine. Travel edges have defined, differing fictional durations; use bounded meaningful choices rather than repetitive micro-actions. No default numerical time/rate changes without approved data and balance evidence.
- Main docs/OWNER_DECISIONS.md and AGENTS.md remain the authority for unchanged constraints: no runtime AI; bundled authored content and actual committed facts, no active age, 50 distinct executable core abilities for delivery, one core per actor, artwork lock indefinitely, one authoritative Clock/transaction/save path, actual peer review. Preserve current text-only design and original assets. Historical notes are evidence, not automatic authorization.
- Narration and player-facing action outcomes use second person; NPC direct speech uses natural speaker pronouns within second-person framing, not forced "you" for every spoken sentence. This is a proposed editorial interpretation to review, not a change to dialogue content.
- Finish functional connections first. Fix blocking or misleading player feedback as part of mechanical work; defer exhaustive wording/layout polish until mechanics/content are integrated. Do not let polish delay the separately authorized frozen preview.

## 2. State index (snapshot, not moving authority)
| Area | Exact evidence as inspected 13 Dec | Status / next gate |
|---|---|---|
| Coordination | [#108](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108) and [#297](https://github.com/jbob-coder/The-idle-open-world-universe/issues/297) | Read newest reservations, release notices, and exact heads before edits. |
| Employment exit | [6225a26e89020717a791f2f23302a0a82da2c4ce](https://github.com/jbob-coder/The-idle-open-world-universe/commit/6225a26e89020717a791f2f23302a0a82da2c4ce), [run 49128067164](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/49128067164) job 151124419028 | Original log independently read in this cycle: 29 tests, 29 pass, 0 fail/skip. Separate native candidate; combined SQLite/Android exit not established. |
| Contextual convergence | [0224900dbfb05f687ed79decf45df5d98e87bc90](https://github.com/jbob-coder/The-idle-open-world-universe/commit/0224900dbfb05f687ed79decf45df5d98e87bc90), [run 49138017094](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/49138017094) job 151156182207 | Original log independently read: 10/10 gateway + 5/5 SQLite, zero fail/skip. Review-only; #108 reports 44-action path, genesis incomplete. |
| Employment/contextual integration | [existing editor request](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108#issuecomment-7677096972) | Existing editor owns shared integration. No competing writer. |
| Discovery | [reservation](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108#issuecomment-7677835052), [CI lane](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108#issuecomment-7677859204) | Active peer owns local event discovery/journal/category; candidate 27da082b reported. No acceptance inferred. |
| Native identity | [#319](https://github.com/jbob-coder/The-idle-open-world-universe/pull/319) | Open; independent review, compilation and Android acceptance remain. |
| Text layout | [#325](https://github.com/jbob-coder/The-idle-open-world-universe/pull/325) (referenced in owner decisions) | Recheck exact branch/head and screenshots at editorial gate. Artwork remains disabled. |
| Current APK | Preview source 17b8da353add64eb0eaf9c0f94d9201d3b24bbb9 per prior checkpoint; verify against #108 latest delivery record | Frozen preview is not full release. Do not build competing APK or claim installed acceptance. |

Update this index by adding evidence links, not copying a second tracker. For each area: latest owner authority, source SHA, editor/reservation, implementation status, independent review, exact test command/run, result, limitation, next gate. Mark old entries superseded with reason and successor SHA; never erase historical proof or promote an isolated test to app acceptance.

## 3. Independent source audit: concrete integration incompatibility
Fetched both exact mobile/clock_feature_review_options.mjs files. The exit candidate exact allowlist contains employmentExitReview, but not clinicBatchedWalkingReview or handcartReview. The contextual candidate contains the latter two but not employmentExitReview. Both reconstruct a frozen option object; contextual retains createHandcart only on explicit reviewed opt-in. Whole-file replacement will reject or discard a sibling capability. #108 already records 11 overlapping paths and one editor; do not reopen that reservation or create a parallel implementation. The editor must preserve exact validation, explicit true flags, clinic/balance dependencies, adapter methods, unchanged default-off behavior, historical receipt versions and one CAS writer.

Acceptance matrix for the combined head (not executed here):
1. No-job run: discovery, travel, awakening, training, event and recovery accessible without hiring, earnings or forced work; preserve appropriate costs and existing non-job outcomes.
2. Optional job run: apply, accept, work, paid/pending wages, resign; no work on terminated contract; seek/accept a different eligible offer if authored; former debts/history preserved; no duplicated payment. A former agreement is retained but not an active job. Do not create fake canonical job data to pass.
3. Combined capability run: both feature families survive repeated normalization and reopen, including handcart adapter and clinic batching constraints; invalid/unknown/false flags rejected; legacy/default-off scopes unchanged.
4. Real transaction and file SQLite: rollback on injected write failure, exact retry, stale/mismatched scope denial, cold reopen, receipts and narrative agree, no second writer.
5. Exact integrated app: actual selectable choices, no fake options, no forced job, same save and visible consequences; offline Android acceptance in designated build lane. Do not confuse test-only profile admission with full genesis.
6. Map each travel edge to authoritative fixed duration; differing durations allowed by route/mode; verify real clock delta on successful move, no duplicated time on retry, travel is not another job/training prerequisite. For route blockage prove accessible return/alternate/recovery before production adoption, not guaranteed access through an obstacle.

## 4. Completion sequence (follow #297, not new phases)
```mermaid
flowchart TD
 A[Verify owner decisions + exact active head] --> B[One Clock / safe save / genesis]
 B --> C[Connect exploration + optional income + NPC interactions]
 C --> D[Connect awakening + 50 cores + meaningful progression]
 D --> E[Connect encounters + hero/villain opportunities + health + consequences]
 E --> F[Verify combined play paths + persistence + Android]
 F --> G[Full editorial and text layout audit]
 G --> H[Regression + independent review + designated final APK]
 F -->|Functional blocker| B
 G -->|New mechanical defect| E
```
A review-only feature, fabricated text result, unreachable ability, or untested adapter does not count as complete. Keep working through each relevant mechanical area while an unrelated reviewer is busy. No extra career realism or repetitive QA on unchanged code. A single handcart event demonstrates mechanics but cannot stand in for the game's intended breadth. Do not claim full game until #297 and current 50-core delivery conditions are satisfied.

## 5. Deferred final audit: self-instruction for the editorial agent
When functional coverage is established, inspect the exact bundled source and actual Android screens, not only markdown or mockups. Inventory every reachable screen, modal, label, button, choice, dialogue line, paragraph, authored variant, fallback, error, journal entry and dynamic substitution. Include empty/long/denied/recovery/late-game states, conditional variants, and historical receipt compatibility. Review all source text; render representative paths and all screens with font scaling and narrow display. Trace every issue to a stable ID and exact file/line or catalog key. Never edit historical receipts or reveal hidden conditions/knowledge.

For each item ask:
- What useful information or emotional/narrative function does this have? Can it be removed without losing meaning, accessibility, consequence or player agency?
- Is second-person narration consistent? Does direct dialogue sound like the speaker? Does it fit world, location, event and committed facts? Eliminate generic filler, cliches, repeated instructions, exposition without purpose and technical debug text. Do not rewrite unique useful voice merely for uniformity.
- Does the action label communicate what is actually available? Does the result say what happened rather than promising or inventing it? Are numbers and time consistent with the authoritative state?
- Is the screen readable, ordered, and free of duplicate controls? Separate location/current result/action choices from history. Preserve select/Continue, reading position, back navigation, meaningful error recovery and accessibility. No decorative art, icons, animation or restored assets; only approved placeholders.
- Compare a minimal revision and a removal/reorder alternative; record why the chosen solution improves comprehension or pacing. If unsure, audit actual source and render, preserve existing behavior, record uncertainty and obtain independent review. If a note is obsolete, cite the newer owner decision, explain what changed, keep history intact.

Audit register schema (one row per item; grouping only for truly identical repeated instances, with all IDs recorded):
`id | source SHA/path/key/line | screen/context | original exact text/layout | issue type | decision keep/edit/remove | replacement | rationale | alternatives | authority/superseded reference | mechanical impact | actual render/test | reviewer | status | rollback`
Coverage denominator: inventory count including variants, dynamic templates and conditional fallback. Report reviewed/total and unreviewed IDs; no percentage guessed. Store register and layout diagrams under existing docs/qa or docs/continuity structure by agreed editor; link one canonical register from #297. Do not create parallel trackers. For a layout issue attach actual non-sensitive screenshots and before/after evidence if available. Re-run affected behavior, deterministic receipt replay, save/reopen, offline and Android checks. Mark editorial gate accepted only after real review and no unresolved release-blocking text/layout errors.

## 6. Current cycle record
Read AGENTS.md, latest OWNER_DECISIONS.md, #103, #297, #108 recent comments, #319, original native logs and both conflicting option source files. This packet is documentation-only; no new gameplay test run, no merge, no main/peer branch, live save or APK modification. Source incompatibility independently confirmed; source and prior logs do not prove combined employment acceptance. Existing editors keep their reservations. Request review and integration into established docs/ledger; no new milestone or CI needed for the note.

## 7. Current-state correction — 13 December 2026 AST
The snapshot in section 2 is historical, not the latest integration state. Follow #297, #108 and the existing dashboard for moving status. The background/clinic convergence test [49167604402](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/49167604402), exact checkout `9f0003c60799e02d152510cd3973512708c1a685`, failed 0/1 at line 1775: moving-background Strength 7 with Grip Bias yields traction 4900 against the provisional 5000 threshold. Preserve failure, mastery and partial route access; do not weaken the threshold to pass a fixture. Six actual module V8 characterization cases and nine exact gateway obstruction-predicate checks independently passed; not a full SQLite rerun. [Independent evidence and existing editor handoff](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108#issuecomment-7686737132). Peer triage 7686721072 owns the test-only correction; do not duplicate or move the peer ref. Next gate: corrected combined native acceptance, including payment, rollback and reopen. Keep the independently accepted clinic and background evidence distinct. No runtime modifications, balance changes or new CI in this documentation revision.

Renewed owner instruction: do not defer mechanics to polish, do not expand career realism, and do not rewrite every text while the actual playable paths are incomplete. Once integrated, perform section 5 exhaustively. Before each work cycle, read the current area row and newest reservation, verify exact source/version and classify conflicting notes as current, superseded or historical. Change only evidence-backed scope; append rationale, tests, unresolved issues and rollback reference to the existing domain note. The audit register must include unchanged items as reviewed, not only edits. Preserve the existing source folders and canonical dashboard; no parallel register or additional build lane.
