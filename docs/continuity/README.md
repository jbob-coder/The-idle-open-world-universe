# GODSEED — development continuity index

Start here when resuming, when evidence conflicts, or when a task is blocked. This is a coordinator-maintained navigation and evidence layer, not a second owner-decision register, task tracker, or gameplay system. Proposed for incorporation through independent review. The owner requested structured durable notes and evidence-based revision on 2026-12-09.

## Shortest useful route

**Resume contract:** [SELF_PROMPT.md](SELF_PROMPT.md) is the compact instruction; [STATE.json](STATE.json) → completion_first.next_feature is the moving gameplay pointer. Refresh evidence before action. Historical audits are lookup material, not a mandatory reading list. [ADR-0002](decisions/ADR-0002.md).

**Owner APK delivery priority (Dec 10):** [Unified APK Delivery Directive](APK_DELIVERY_DIRECTIVE.md). One designated build owner, one reviewed integrated source SHA, one downloadable verified APK; keep existing reservations, mandatory safety and acceptance gates. See #108 for actual assignments and build handoff.

**Current owner priority:** [Finish the game — delivery control](DELIVERY.md). Select the next executable player-visible feature; defer nonblocking defects and use #297. Read the completion-first section of [SELF_PROMPT.md](SELF_PROMPT.md) before historical audits.

1. Read [STATE.json](STATE.json) for dated pointers, not live truth. Refresh relevant refs, task and capability before acting.
2. Consult current [AGENTS.md on main](https://github.com/jbob-coder/The-idle-open-world-universe/blob/main/AGENTS.md), [owner decisions on main](https://github.com/jbob-coder/The-idle-open-world-universe/blob/main/docs/OWNER_DECISIONS.md), [coordination charter on main](https://github.com/jbob-coder/The-idle-open-world-universe/blob/main/docs/AGENT_COORDINATION.md), [GAS-01 #312](https://github.com/jbob-coder/The-idle-open-world-universe/pull/312) and [master ledger #297](https://github.com/jbob-coder/The-idle-open-world-universe/issues/297). Follow the active owner-authorized version; do not substitute this index for any of them. **Main retains superseded age and awakening clauses.** Read the [later explicit owner decisions](https://github.com/jbob-coder/The-idle-open-world-universe/blob/456ac47212ba3ec22746af67977e8f682fc3dbd7/docs/OWNER_DECISIONS.md) and [design concordance](https://github.com/jbob-coder/The-idle-open-world-universe/blob/5c3f050b5eddcee292a6e9077ff497bb16cdc62f/docs/CURRENT_DESIGN_RULES.md); check for newer decisions and distinguish owner authority from merge status.
3. Only if relevant to the selected uncertainty, read the relevant [initial audit](audits/AUD-20261209-01.md), [source-access follow-up](audits/AUD-20261209-02.md), [exact native gate and authority audit](audits/AUD-20261209-03.md), [settings isolation decision/evidence](audits/AUD-20261209-04.md), [decision rationale](decisions/ADR-0001.md), and [self-instruction](SELF_PROMPT.md), then inspect only the affected source and tests.
4. Execute one useful bounded task. If uncertain about an important fact, audit the smallest relevant scope first. If unchanged evidence already answers the question, reuse it rather than starting another audit.
5. Save an updated checkpoint and verified handoff in the existing owned branch/PR and [#108](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108). Update this index only when its navigation or material state changes; do not make the coordinator a routine approval dependency.

## Scheduled and manual agent execution

Use [Scope, assignments and execution verification](AGENT_SCOPE_AND_ACCEPTANCE.md) for the 20-area scope, existing role boundaries, executable work packets, acceptance criteria and per-run evidence receipt. This is a navigation layer; refresh live reservations and apply the owner decisions and #297 gates before edits.

## Layout and ownership

| Path | Purpose | Update rule |
|---|---|---|
| README.md | Stable navigation | Change when structure or authority pointers change |
| STATE.json | Compact dated machine-readable checkpoint | Replace on material change; refresh refs and link evidence |
| SELF_PROMPT.md | Resume/audit/implementation aid | Revise with rationale; GAS-01 and owner policy prevail |
| audits/AUD-YYYYMMDD-NN.md | Scoped evidence, findings, uncertainty and next action | Preserve historical observations; append follow-up or link a new audit |
| decisions/ADR-NNNN.md | Reason, alternatives, consequences and review | Revise with dated change record or supersede; preserve prior reasoning |

Existing domain contracts, agent handoffs, QA files and master issue remain in their current locations. Do not copy them wholesale. Prefer exact commit/blob and source paths, test commands, run IDs and artifact hashes. Record UNKNOWN or NOT RUN when evidence is missing. A successful test from another revision is historical, not current acceptance.

## Minimum audit / decision note

Audit ID, date, scope, exact refs, question, evidence source and environment, actual observations, contradiction or missing evidence, risk, options, recommendation, reviewer/owner, and next executable action. Label evidence as source-inspected, simulated, native, emulator or physical device; distinguish actual run from inherited report.

Decision note: context, proposed/accepted/superseded status, reasons, rejected alternatives, consequences, rollback, validation criteria, affected paths, authority and review. A later agent may agree, improve, reject or supersede an engineering recommendation with evidence. Never revise owner requirements by treating an engineering note as canon. Preserve Git history and applicable independent review.

## Anti-staleness controls

If a branch moves, treat its pinned evidence as historical; recheck the relevant delta. If a link or file cannot be read, mark unknown and seek a permitted alternative. If state differs from #297 or a verified newer commit, use the latest authoritative record and correct the pointer, with a reason. Never infer approval, implementation, test success, or progress from an index. Public repository: no credentials or real save data.

## Related evidence pointers

- [Separate recovery run](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/48438368938) (not in the v0.2.14 APK); [typed/frame recovery pending adoption](https://github.com/jbob-coder/The-idle-open-world-universe/pull/314#issuecomment-7570360463).
- [Location pivot decision review #315](https://github.com/jbob-coder/The-idle-open-world-universe/pull/315) — follow its current owner-direction and review status; do not infer activation.
- [Coordinator continuity note at e368456e](https://github.com/jbob-coder/The-idle-open-world-universe/blob/e368456ef968f8a690c2749c9046557837bc6c91/docs/coordination/coordinator.md) — supporting navigation, not authoritative state.
