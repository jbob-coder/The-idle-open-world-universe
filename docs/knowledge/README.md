# GODSEED knowledge entry point
Scope: review lineage, not a replacement for owner decisions, GAS-01, #103/#297 or peer review. Open this folder first when resuming this lineage. On other branches use the exact locator in #108 until shared adoption is reviewed. Never assume an index is fresh.

## Find information quickly
| Need | Open |
|---|---|
| Last verified state, exact source pins, tests, gates | [STATE.json](STATE.json) |
| What to do next | [Active handoff](handoffs/ACTIVE.md) |
| Why this organization exists, and how to revise it | [KD-0001](decisions/KD-0001-knowledge-protocol.md) |
| Verified conflicts and progression audit | [KA-0001](audits/KA-0001-discovery-and-progression.md) |
| Record a decision, disagreement or uncertainty | [Review note template](templates/REVIEW_NOTE.md) |
| Existing execution prompt | [Corrective prompt](../UI03_EXECUTION_CORRECTION_PROMPT.md) |

## Read order and authority
1. Verify repository, actual branch HEAD and current task.
2. Read STATE and active handoff. Check #103/#297/#108 and latest owner-authorized GAS-01 revision for changes. Fetch changed/relevant sources only.
3. For requirements use latest explicit owner decision, then compatible accepted contracts, then delegated reviewed decisions. For implementation facts use exact source and evidence. Older notes, examples, candidate code and tests do not override owner decisions. A newer commit is not automatically a newer design decision.
4. If facts disagree or a required source is missing, audit the affected question, inspect both sides and preserve the uncertainty. Do not guess. Continue independent authorized work while a necessary gate is blocked.
5. After a meaningful increment update the handoff and the affected STATE entries; add a note only for a material decision, finding, contradiction or change. Verify saved records by readback.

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
