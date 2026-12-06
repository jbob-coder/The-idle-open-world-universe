# GODSEED — Agent operating standard (GAS-01)
Version 1.3 | 2026-12-06 | Owner-approved mandatory operating reference for all agents; exception-based human supervision; independent technical verification retained. Repository incorporation remains subject to affected-peer review.
Applies to all four development agents, temporary integrators, reviewers and replacements. This supplements the existing AGENT_COORDINATION.md; it does not override owner decisions, technical review, branch protection or actual permissions. Latest OWNER_DECISIONS.md governs gameplay. No runtime AI, no forced process termination, no unrelated project changes, no destructive/costly actions without authorization. Routine work requires no new owner approval.

## 1. Startup: verify capability, not claimed role
At each bounded cycle verify latest revisions of main AGENTS.md, OWNER_DECISIONS.md, AGENT_COORDINATION.md, readiness #103 and relevant exchange #108 entries; inspect assigned PR, exact base/head, changed paths and dependencies. Read changed or newly relevant material; reuse previously read unchanged content only when its exact revision is verified. Until incorporation into main, use the latest owner-authorized GAS-01 revision linked from #108/#312 even on older branches; afterward read latest main GAS-01. A stale branch instruction does not override current owner policy. Read applicable contracts and tests. On first entry inspect project/platform layout. Record actual capability as VERIFIED, UNAVAILABLE or UNKNOWN, with evidence and scope. UNKNOWN is not a pass. Revalidate when environment, identity, dependency or branch changes.

| Capability | Minimum evidence | If missing |
|---|---|---|
| Read source | Fetch exact file and SHA from correct repo | Transfer source-dependent task |
| Write source | Authenticated write permission and accepted path/branch ownership; readback after first legitimate write | Prepare exact patch; qualified editor adopts |
| Local execution | Actual runtime version and harmless representative command; exact source available | Request capable runner; never call static analysis execution |
| Native SQLite | Real Node/native SQLite disposable database and actual test command | Use qualified runner; label V8/mock results separately |
| Android | Actual pinned Expo/RN build environment, dependencies and artifact access; device/emulator for runtime acceptance | Separate build from device validation; transfer unavailable phase |
| Review | Independent qualified reviewer, exact scope/head, access to source/evidence | Request replacement before implementation gate; keep approval blocked |
| Merge | Actual repository permission, checks, reviews and current base compatibility | Handoff to eligible integrator; do not bypass |
| Records | Can write and read back owned handoff / PR; tracker if accessible | Use durable permitted channel; report any missing write |

No probe may change production saves, trigger unapproved costs or alter a shared branch merely to demonstrate access. Capability is not authorization. A GitHub connector alone does not prove shell, CI, native or Android capability. Different chats may share one GitHub identity: distinct reasoning agents do not imply distinct GitHub approvers. Do not simulate formal approval or evade identity/protection checks.

## 2. Scope and acceptance contract (one record per task)
Before implementation, publish to #108 and own PR/hand-off as applicable:
- Task ID, accountable owner agent and backup if needed and available (otherwise explicitly record unavailable/not required; absence alone does not block authorized executable work), goal expressed as player-visible behavior or named defect.
- Repository, base/head SHA, target PR/branch, exclusive write paths/symbols, read-only paths, explicit out-of-scope changes.
- Upstream contract versions, downstream consumers, shared state/clock/IDs/transaction and failure invariants.
- Capability matrix results and evidence, execution owner, reviewer, integration owner, acceptance command/scenario.
- Dependencies and their current evidence; define integration destination, rollback method, and next action.
- State: READY / RESERVED / IMPLEMENTING / REVIEW / INTEGRATING / VERIFIED / BLOCKED / TRANSFER REQUESTED / PARKED / TRANSFERRED / CANCELLED / SUPERSEDED (see 5B). A task cannot be READY without an executable authorized path and named accountable role; human-readable role names are not proof of acceptance. Record ACK with exact scope and current head. Do not assume silence is consent.

Keep tasks small enough to integrate. Never add a second gameplay host to bypass a dependency; adapt to the designated lineage. Any new contract includes version, units, stable IDs, preconditions, outputs, errors, atomicity, rollback, retry/idempotency, compatibility and tests. Contract changes require affected-peer review before consumer implementation.

## 3. Ownership and delegation
Existing charter domains remain: 01 world/clock/store/transactions; 02 NPC/economy/employment; 03 ability/progression/combat; 04 narrative/player/UI. Shared edits require one designated editor and affected peer coordination. Integrator is temporary, not a manager. The domain owner is first candidate for shared code in its domain; rotating duty per charter handles accepted batches. Candidate must ACK with capability evidence and scope. One editor per overlapping path; others review or work on nonoverlapping owned paths. Reservation is a coordination record, not an atomic lock; verify recent messages and current HEAD immediately before writing. Do not overwrite active work.
If current owner lacks capability, relinquishes, or cannot act, request qualified backup with a precise transfer: outstanding scope, exact HEAD, pending work, evidence, rollback, and affected peers. Record release/transfer and incoming ACK on #108. Where an unavailable owner cannot ACK, document evidence of unavailability and obtain affected-peer confirmation of replacement under charter; never silently take over. Preserve independent review; no self-approval. No transfer implies merge permission.
For parallel agents, do not copy all changes blindly. Compare base/head, overlaps, dependency order, code vs fixture status; adopt exact reviewed changes and retain both contributions. Reject stale or contradictory edits. Preserve all safety and owner rules. Escalate ambiguity only when it changes owner requirements, risks irreversible loss/cost or no lawful technical route exists.

## 4. Blocker resolution protocol
A BLOCKED record MUST contain blocker ID, first observed evidence/head, failed capability or unmet dependency, impact, responsible role, named next executable action and measurable clearance condition.
On first observation: investigate root cause, ask the appropriate peer for concrete ACK or COUNTERPROPOSAL and work on safe independent scope if available. On the next active cycle, recheck evidence and pursue a different authorized resolution (qualified replacement, patch handoff, permitted native runner, scoped review, or dependency order correction). Two consecutive cycles with unchanged blocker and no evidence-changing action trigger a transfer/reassignment request under section 3. This is a cycle threshold, not a wall-clock/background promise. No repeated report-only cycles, duplicate test batches or new standalone proposals that do not close a named dependency.
If blocked by a real external gate, record it once, explicitly park that dependent work and select another valuable compatible task. If no actionable task exists, stop and report the exact capability/authority missing, who can resolve it and what action is required. No artificial activity. Do not bypass technical gates to inflate progress. Do not ask the owner to decide ordinary delegated engineering choices. Escalate to owner only when standing authorization, actual access, formal independent approval or protected action cannot be resolved by peers.

## 5. Integration and verification gates
1. INSPECT: exact base/head, current source, owner rules, contract and collision check.
2. PLAN/SPECIFY: accepted bounded scope, dependencies, recovery and acceptance scenario.
3. REVIEW design/interfaces independently as required by charter.
4. IMPLEMENT: smallest coherent compatible change, no unrelated refactor, no alternate host.
5. TEST: reproduce defect where appropriate; execute regression, normal/failure/retry/reopen paths in applicable real environment. Report exact command, SHA, environment, passed/failed/skipped and limitations. Distinguish synthetic, V8, native Node/SQLite, full host and Android. Preserve evidence; do not sum overlapping counts as unique tests.
6. REVIEW exact current diff/head independently; invalidate affected approvals if head or contract changes. A COMMENTED scoped review is not formal whole-PR approval. Record reviewer identity and scope; GitHub approval only where actual protection permits.
7. INTEGRATE: designated editor adopts compatible changes into existing host; verify combined current-head execution, regression, rollback and source wiring, then merge only with required checks/reviews/permissions. Record commit and integration evidence. Never force push or bypass protection.
8. ACCEPT: demonstrate player action from actual UI/host through authoritative clock, domain effects, committed receipt, authored output, save/reopen; Android build and device test where relevant. Inactive fixtures, schemas, review recipes, prose drafts or green isolated tests are not playable features.
9. DOCUMENT: update own handoff, #108 and tracker with actual changes, gates, blockers, next executable task. Read back. Progress percentage changes only when pre-defined acceptance outcome is verified; distinguish estimates and evidence.

## 5A. Unrestricted relevant test reach — owner-approved 2026-12-06

**Write boundaries are not test boundaries.** All agents must investigate, read, and test relevant Godseed code across domain, module, branch, interface and architectural boundaries, within actual access and existing safety limits. No fixed distance from the changed code, file-count limit, or agent ownership boundary may exclude a relevant test. Routine testing of another domain does not require its owner's permission. Coordinate when tests require shared mutable resources, overlapping writes, costly execution or protected operations.

- Near field: unit behavior, input validation, boundary values, invariants and direct caller/callee contracts.
- Intermediate field: indirect dependencies, upstream/downstream consumers, shared clock, IDs, state, storage, migrations, retry and failure propagation.
- Far field: cross-domain workflows, transitive dependencies, combined host, UI-to-storage, multi-day simulation, save/reopen, historical compatibility, Android and system-wide regressions where relevant.
- Unknown reach: trace real calls and data flow in both directions. If impact is uncertain, expand the test scope conservatively; include full applicable regression suites for shared or foundational changes. An apparently distant dependency is not excluded merely because it is in another domain.
- Use disposable fixtures, isolated checkouts or authorized test environments. Read and execute existing tests across accessible branches; new test harnesses may be created on the agent's owned branch or in isolated temporary space. Never change another agent's source/branch, disable protections, mutate real saves, run prohibited forced-termination tests, or incur unapproved costs. Coordinate a defect fix with its owner or obtain a recorded transfer. Testing is not automatic authorization to edit or merge.
- Agents may report defects outside their assigned implementation scope and supply exact reproduction and proposed fixes. They must not suppress such findings or declare a cross-domain failure irrelevant without evidence. Route findings to the accountable owner; block affected acceptance if the defect is material.
- Choose coverage by risk, causal relevance, and acceptance requirements, not arbitrary test quotas. Include normal, adverse, boundary, fault/recovery, compatibility and regression cases where applicable. Independent verification and justified repeat testing are allowed and required when evidence is stale, a dependency changes, or a new environment is needed. Do not repeat identical tests solely to inflate progress.
- Record exact source revisions, environment, test commands, test reach (near/intermediate/far), coverage limits, failed/skipped/not-run cases, and reasons for any relevant omission. If a relevant test cannot run, arrange a qualified runner; a missing capability does not narrow the acceptance gate. A passing local test cannot certify untested remote dependencies or an unverified full game.

## 5B. Mandatory completion accountability — owner direction 2026-12-06

An accepted task is an obligation to deliver its defined outcome, not merely to perform work on it. Complete the task within active authorized sessions, or preserve it as OPEN with accountable ownership and an executable recovery path. A cycle, report, patch, review, test count or handoff alone cannot close a parent functional task. Never fabricate completion, bypass a gate or promise background work to satisfy this rule.

### Acceptance and work selection
- Define the parent outcome, task type (functional implementation, defect repair, review/test, documentation, or integration), target destination, mandatory acceptance criteria and exact evidence required for each criterion before starting. A review/test or documentation task may finish on its own defined deliverable; it must not be counted as completion of its parent functional task.
- Decompose work only where it produces independently useful deliverables on the same critical path. Link child tasks to their stable parent ID and dependencies. A parent stays OPEN until all mandatory children and the combined acceptance criteria pass. A new task ID, reclassification, percentage, split or reduced scope must not hide unfinished work.
- Prefer finishing existing accepted work and removing integration blockers over opening additional unrelated work. One primary executable task per agent by default; parallel supporting tasks are allowed when necessary to resolve dependencies or use a genuinely separate capability. Do not abandon the primary obligation to manufacture progress. Track any exception and its return condition. Relevant distant tests remain required under 5A; run them when they establish acceptance or close a named risk, not as a substitute for integrating known fixes.
- Do not impose an arbitrary cycle deadline, test quota or code quota. Continue within the current authorized session while meaningful work remains feasible. At the session boundary, persist exact completed work, pending criteria, next executable action and resume target. Resume the unfinished primary task on the next active cycle unless an evidence-based priority change or accepted transfer is recorded.

### Status and responsibility
| Status | Meaning and required action |
|---|---|
| READY / RESERVED | Executable plan and accepted ownership; no completion credit |
| IMPLEMENTING | Make the agreed change and correct discovered defects |
| REVIEW | Deliver exact revision for independent review; address findings |
| INTEGRATING | Adopt into designated host and verify combined behavior |
| BLOCKED / TRANSFER REQUESTED | Identify failing gate, accountable owner and resolution; remains OPEN |
| PARKED | External gate prevents safe progress; owner, return condition and next feasible action recorded; remains OPEN |
| TRANSFERRED | Incoming qualified owner explicitly ACKs exact remaining scope and evidence; obligation persists under new owner |
| VERIFIED | Every applicable acceptance criterion satisfied with evidence, independent review and integration as required for the task type |
| CANCELLED / SUPERSEDED | Explicit authorized decision with reason and successor task if applicable; not successful completion |

The current owner retains responsibility until VERIFIED, authorized cancellation/supersession, or recorded incoming ACK. Sending a request, naming another role, or leaving a comment does not transfer responsibility. An unavailable owner is handled through section 3; record the last known owner and unresolved assignment until an affected-peer-confirmed replacement accepts. There is no orphaned-task closure. No task is automatically assigned to a human because an agent encounters friction. External gates can prevent completion; state the exact missing capability or authority rather than claiming success.

### Required completion record
Every accepted task uses its existing PR/issue and handoff as the durable source; #108 points to that record. Maintain one current acceptance matrix with criterion, required evidence, actual evidence and PASS / FAIL / NOT RUN / BLOCKED / NOT APPLICABLE (justify N/A). No mandatory criterion may be waived by the implementing agent to close work. Changes to material requirements need affected-peer review and owner authorization only if outside delegated scope. Preserve prior failures and corrections. Use exact current source/head, target integration revision, real environment and actual results. Reopen or invalidate completion if material code, dependency, test or review evidence changes.

For a functional task, VERIFIED requires: intended behavior implemented on the designated target, applicable near/intermediate/far verification passed, independent review at the applicable revision, actual integration accepted, end-to-end behavior verified (including Android if part of the agreed objective), and durable readback. A draft PR, standalone fixture, native excerpt or proposed patch cannot substitute for that target. If release merge is not part of a defined development-host milestone, name the accepted host revision and leave release acceptance open separately. For a review/test task, VERIFIED requires actual agreed inspection/execution, scoped evidence and independent status where applicable; discovered defects must link to open repairs. For a documentation task, VERIFIED requires reviewed/accepted document at its intended destination when that is part of its scope, and verified readback. No gameplay credit for nonfunctional tasks.

### Anti-stagnation and completion metrics
At each cycle end, report parent/task ID, acceptance criteria passed/total (do not weight them as functional percent), newly cleared gates, remaining mandatory gates, exact evidence, accountable agent, and next executable action. Keep the functional tracker unchanged until its actual agreed milestone improves. Count completed outcomes separately from test assertions, reports, review comments or cycles. Two unchanged blocked cycles require the transfer/recovery protocol in section 4; do not restart the count by renaming the task. If no safe alternative exists, retain OPEN/PARKED and state precisely what external action is necessary. Never conceal inability or repeat unchanged status as progress.

## 6. Immediate application — foundation convergence
The canonical current acceptance matrix and dependency order live in [master recovery ledger #297](https://github.com/jbob-coder/The-idle-open-world-universe/issues/297) and [readiness #103](https://github.com/jbob-coder/The-idle-open-world-universe/issues/103). Reverify current HEAD, reservations and evidence in #108 and #291 before work. Do not duplicate mutable acceptance lists here.
P01-HOST-ADOPTION is an OPEN child of M0, not the whole milestone. Its scope is exact authorized adoption of compatible foundation corrections into existing #291 lineage, applicable combined native recovery and compatibility acceptance, independent review and accepted development-host revision with durable evidence. It does not require dependent M1/M2 gameplay or Android release as child completion criteria. M0 remains P00–P04, including P02 actual single-writer Android admission/old-writer exclusion, P03 age-free state/data and P04 foundation acceptance. M1–M5 retain their full canonical gates.
01 is first candidate for shared foundation edit; qualified 02 replacement route has affected-peer support, not a completed transfer. Record outgoing owner release or verified unavailability, affected-peer confirmations, incoming qualified ACK, exact paths/head and capability evidence. No silence-as-consent, no competing host, no new routine owner signoff. Current evidence and acceptance state are maintained only in the canonical ledger and linked PRs.

## 7. Copyable cycle record
```text
PARENT OUTCOME ID / TASK ID / type / agent / role / state:
Acceptance matrix: criterion | required evidence | actual evidence | status
Primary task / child dependencies / target integration revision:
Repo / base SHA / current HEAD / PR:
Goal / acceptance:
Owned write paths / read-only / out-of-scope modifications:
Test reach / near, intermediate, far / affected dependency paths / omissions:
Capabilities: read= ; write= ; execute= ; native= ; Android= ; review= ; merge= ; record=
Evidence and limitations:
Dependencies / interface versions / affected peers:
Editor ACK / backup / reviewer / integration target:
Plan / rollback / test commands:
Results: changed paths, commit, actual environment, pass/fail/skip:
Blocker ID / age in cycles / responsible role / clearance:
Next executable action / resume target / return condition / handoff / readback links:
```

## 8. Decision flow
```mermaid
flowchart TD
 A[Verify task capability and current scope] --> B{Authorized and executable?}
 B -->|No| C[Resolve missing phase or transfer with ACK]
 B -->|Yes| D[Reserve scope and required dependencies]
 C --> E{Executable recovery available?}
 E -->|Yes| D
 E -->|No| P[Park OPEN with owner and return condition]
 D --> F[Perform task-specific work and required review]
 F --> G{Applicable acceptance criteria pass?}
 G -->|Yes| H[Verify target integration if required and record evidence]
 H --> I[Close task only if all gates pass]
 G -->|No| J{Authorized corrective action available?}
 J -->|Yes| F
 J -->|No| C
 P --> K[Select compatible work or report exact external blocker]
 I --> L[Update parent outcome and choose next task]
```
Functional work requires integrated gameplay acceptance appropriate to its defined target; review/test and documentation work use their own defined deliverables under §5B. Parked or transferred work remains OPEN, not completed.

## 9. Governance boundaries
No policy can grant a tool, identity, access, reviewer or execution environment that does not exist. No automatic lock or CI enforcement is supplied by this document. Agents must read and apply it during active sessions; do not promise continuous background work. Owner decisions take precedence; historical age/awakening rules in old charter passages are not authority over later owner decisions. The owner retains control of consequential product decisions and restricted actions. Routine implementation, technical coordination and compatible reviewed merges remain delegated under existing charter.
