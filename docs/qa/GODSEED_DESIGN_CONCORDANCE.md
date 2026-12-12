# GODSEED — sequential design concordance
2026-12-12 AST. Owner continuation: inspect each game area against the latest approved design/reference, correct verified mismatches, record reasons and move forward. This is a cumulative QA evidence note, not a new milestone ledger, release branch or design authority. Start with existing UI-first README, SELF_PROMPT, #108, #297, current main OWNER_DECISIONS.md and actual #325 approvals. Historical documents remain evidence, not instructions. Each next area uses the current compatible source, not automatically this review branch.

## Authority and workflow
Latest explicit owner decision > older conflicting owner decision > independently reviewed implementation contract > draft/prototype. Scope each decision to its subject. An unresolved design is not permission to revive a rejected prototype. Check actual source, reachable path, committed effects and Android behavior separately. Record exact refs, positive and negative criteria, mismatch, severity, correction, executed checks, remaining gates and rollback. Reserve narrow scope in #108; do not move peer refs or create competing APKs. A source pass is not device acceptance. Do not block or rebuild an already selected APK for this nonblocking copy correction.

## Sequential queue (not completion estimates)
| Area | Current audit state | Latest authority / next check |
|---|---|---|
| A01 Title | Source concordance pass after correction; Android pending | #325 7610006477; four book rows, no art, save guards |
| A02 New game / character creation / Continue | Next, not audited here | latest age-free creation, saved identity, Back and actual admission; no historical age/preselection |
| A03 Story / drawer / actions | Not audited here | #325 7610180523 and 7609820840 amended; no Phone/World launcher; selection/Continue/receipt |
| A04 Character / inventory / abilities / attributes | Not audited here | #325 7610233661; real own-state, no fabricated stats; CP-B4 policy pending |
| A05 Settings | Not audited here | #325 7621365157; live preferences and persistence |
| A06 Journal / history / contact records | Not audited here | approved drawer access, actual records and pending detailed placement |
| A07 Movement / geography / NPC | Not audited here | actual route graph, availability, knowledge; unresolved map/NPC layout not approved |
| A08 Ordinary life / economy / jobs | Not audited here | current approved transaction rules, actual costs/time and receipts |
| A09 Awakening / mastery / 50 cores | Not audited here | latest age-free eligible meteorite, one core, 50 executable cores; no historic chance/10,000 gate |
| A10 Combat / health / recovery | Not audited here | #325 7621446814; actual own HP/injury, common action geometry |
| A11 Narrative / world simulation | Not audited here | bundled authored text, no runtime AI, free ordinary life and receipt-grounded consequences |
| A12 Save / Android / release | Not audited here | one writer, preservation, actual SQLite and exact APK acceptance; full three-slot requirements remain |
These are audit traversal areas, not a substitute for the master M0–M5 / D1–D7 ledger. Keep designated UI09 build moving while other scopes are reviewed. Resume narrative/mechanic expansion after approved UI acceptance; do not invent mechanics or values.

## A01 — title (bounded correction)
- Exact reviewed base: 33a537bba0f1b713cd0d10d4d350bcacf4986d33; current UI09 delivery convergence. Latest explicit title approval [#325 7610006477](https://github.com/jbob-coder/The-idle-open-world-universe/pull/325#issuecomment-7610006477), phone-free amendment [7610180523](https://github.com/jbob-coder/The-idle-open-world-universe/pull/325#issuecomment-7610180523), latest owner artwork/50-core decisions on main. Reservation #108 7657758865.
- Actual FrontScreen/MenuOption in mobile/index.js: off-white page, dark serif GODSEED wordmark, exactly numbered New game / Continue / Settings / Exit, no title artwork/placeholder, scroll, 48dp minimum, accessible button state and existing save guards. All 12 existing title predicates passed on base. No redesign warranted.
- Mismatch: visible title note names historical P02 Clock review while manifest is com.godseed.skeletonreview, which has separate private storage and enabled review configuration. Nonblocking wording mismatch, not a proven gameplay defect. Correct to package-neutral local review character message; preserve explicit no-import warning and conditional diagnostics.
- Source correction 0d6edae03d5dc5e253f5bcc325b734c348288ebe; blob ac9bbd5f504ca029aea5ac937743df666cd6671d. Exactly one message replacement; restoring original text returns byte-equivalent fetched source. Existing runner tools/check_ui_book_title.mjs blob 659e004e955be3fdc8022744782b40f2350b4c4e: executed actual checks(source) body in V8 with source-read adapter, plus two focused predicates (absence of obsolete exact message and presence of new message). Base 12/14, corrected remote readback 14/14, both original title layout suites 12/12. No JSX, native Node CLI, Android render, actual save action or APK test. No host, save, artwork, package, workflow or dependency changes.
- Alternative rejected: replace title, delete assets, remove diagnostic guard or change old package authority. They are not required by this mismatch. Rollback omit one-line copy patch; preserve base. Adoption is optional alongside next compatible change, not a reason to delay/rebuild the review APK. Existing integrator owns selected build.
- Next A02: inspect latest age-free creation source and actual session admission / saved-character model against owner decision, not historical 5–18/chance/preselection designs. If overlapping CP-B4/host changes, review and hand off verified mismatch; do not duplicate.
