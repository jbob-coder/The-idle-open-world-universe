# GODSEED knowledge entry point
Scope: branch-local evidence supplement for the UI03/V4 recovery lineage. The separately reserved shared [continuity index](https://github.com/jbob-coder/The-idle-open-world-universe/tree/docs/godseed-continuity-index/docs/continuity) in [PR #316](https://github.com/jbob-coder/The-idle-open-world-universe/pull/316) is the common navigation candidate (observed c29a001710cfa177ae9123f5000f98db0592b2f5; independent incorporation review pending). Use the shared index and #297 first for project-wide state. This folder stores only local audit, source pins and rationale; do not maintain a competing global tracker. See [KD-0002](decisions/KD-0002-reuse-shared-continuity.md).

## Find information quickly
| Need | Open |
|---|---|
| Last verified state, exact source pins, tests, gates | [STATE.json](STATE.json) |
| What to do next | [Active handoff](handoffs/ACTIVE.md) |
| Why this organization exists, and how to revise it | [KD-0001](decisions/KD-0001-knowledge-protocol.md) · [KD-0002](decisions/KD-0002-reuse-shared-continuity.md) |
| Verified conflicts and progression audit | [KA-0001](audits/KA-0001-discovery-and-progression.md) |
| Record a decision, disagreement or uncertainty | [Review note template](templates/REVIEW_NOTE.md) |
| Existing execution prompt | [Corrective prompt](../UI03_EXECUTION_CORRECTION_PROMPT.md) |

## Read order and authority
1. Verify repository, actual branch HEAD and current task.
2. Read the shared continuity index, then this branch's STATE and active handoff for relevant local evidence. Check #103/#297/#108 and latest owner-authorized GAS-01 revision for changes. Fetch changed/relevant sources only.
3. For requirements use latest explicit owner decision, then compatible accepted contracts, then delegated reviewed decisions. For implementation facts use exact source and evidence. Older notes, examples, candidate code and tests do not override owner decisions. A newer commit is not automatically a newer design decision.
4. If facts disagree or a required source is missing, audit the affected question, inspect both sides and preserve the uncertainty. Do not guess. Continue independent authorized work while a necessary gate is blocked.
5. After a meaningful local increment update the branch handoff and affected local STATE entries; add a note only for a material decision, finding, contradiction or change. Verify saved records by readback.

## Layout
```
docs/knowledge/
  README.md       navigation and precedence
  STATE.json      compact observed state and source registry
  decisions/      stable KD identifiers; rationale and revisions
  audits/         stable KA identifiers; findings and evidence
  handoffs/       current actionable resumption point
  templates/      reusable review note
  validate.mjs    offline structure validator
```
Use stable IDs and exact commit/blob references. Avoid copying whole design documents or creating another competing tracker. Large evidence stays in source, issues, PRs and artifacts. Keep old notes and add a superseding record when materially changing a conclusion; update index links, not historical evidence. Repository is public: no secrets, personal data or real saves.

Run `node docs/knowledge/validate.mjs` from a checked-out branch to validate local structure. This checks index integrity, not live GitHub availability or gameplay correctness. For each material referenced fact, fetch exact pinned files and compare their blob IDs; separately check live refs and current approvals.
