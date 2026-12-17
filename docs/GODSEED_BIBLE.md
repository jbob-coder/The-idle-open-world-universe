# GODSEED — Development Bible

**Revision 1 • 2026-12-16 AST • Documentation review**

Start here for every GODSEED task, including when using ChatGPT Instant. Original text RPG, meaningful hero/villain opportunities and character development. This is a compact map of authoritative sources, runtime connections and evidence. Use active source documents for detailed rules. No new gameplay system or release is claimed by this index.

## Owner-authorized area scope

Every task requires a current [area permit](bible/owner-area-permits.md) based on an explicit speech or text authorization specifying the area, objective and any necessary authorized collaborating area. The agent identifies and records the exact permissible write paths inside that scope. Read dependencies without treating them as write permission. The continuation symbol only resumes the active scope; owner closure, revocation or completion ends it. The gameplay integration hold remains in force.

## Read in this order

1. Verify repository `jbob-coder/The-idle-open-world-universe`, branch, exact HEAD and existing work. Read [AGENTS.md](../AGENTS.md), [owner decisions on main](https://github.com/jbob-coder/The-idle-open-world-universe/blob/73a5cf491447ddfa91eff4c58c4c3af6c3a650bb/docs/OWNER_DECISIONS.md) and the [decision register](bible/decisions.md). Check newer owner decisions, [coordination #108](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108) and [master ledger #297](https://github.com/jbob-coder/The-idle-open-world-universe/issues/297). Read the actual target head and latest handoff.
2. Open the card for the task and each directly affected connected area. Follow further dependencies only when the inspected interface or data requires them. Use source and code links to inspect the actual target-branch versions. Historical examples are not permission to change current behavior.
3. Create a mandatory task record before making changes. Record scope, baseline SHA, applicable decisions, dependencies, files, acceptance tests and branch ownership. See [records](bible/records/README.md) and [template](bible/record-template.md).
4. Implement one bounded result. Use actual existing interfaces, tests and authority; do not change concurrent work, real saves or unrelated areas. Compare actual outcomes to acceptance criteria and run the necessary independent review and regression checks.
5. Close or checkpoint the record, even on failure, cancellation or blocked work. Include all changed paths, evidence, exact tests and results (or NOT RUN), risks, remaining work and a next task. Link any changed decision/card to the original source. Update the index when a source or dependency changed. Never silently rewrite a historical record.

## Areas

| Area | Open this card | Common connections |
| --- | --- | --- |
| Clock, calendar and travel | [01-clock-travel](bible/01-clock-travel.md) | 02, 03, 07, 08 |
| World, events and NPCs | [02-world-events-npcs](bible/02-world-events-npcs.md) | 01, 03, 06, 07, 08 |
| Character creation and natural attributes | [03-character-attributes](bible/03-character-attributes.md) | 01, 02, 04, 05, 06, 07, 08 |
| Health, injury and combat | [04-health-combat](bible/04-health-combat.md) | 01, 02, 03, 05, 06, 07, 08 |
| Superhuman abilities, mastery and progression | [05-abilities-progression](bible/05-abilities-progression.md) | 01, 03, 04, 07, 08, 09 |
| Economy, work and inventory | [06-economy](bible/06-economy.md) | 01, 02, 03, 04, 07, 08 |
| Narrative, controls and presentation | [07-narrative-interface](bible/07-narrative-interface.md) | 01, 02, 03, 04, 05, 06, 08, 09 |
| World storage, identity and recovery | [08-persistence-recovery](bible/08-persistence-recovery.md) | 01, 02, 03, 04, 05, 06, 07, 09 |
| Platform, QA and release | [09-delivery-qa](bible/09-delivery-qa.md) | 03, 05, 07, 08 |

```mermaid
flowchart TD
  A["Narrative and player choices"] --> B["Clock and admission"]
  B --> C["World and NPC events"]
  B --> D["Attributes, health, abilities"]
  B --> E["Economy"]
  C --> F["Atomic world storage"]
  D --> F
  E --> F
  F --> G["Committed receipts, history"]
  G --> A
```

## Current pins and evidence boundaries

| Lineage | Exact source checked | Role |
| --- | --- | --- |
| main | [`73a5cf491447ddfa91eff4c58c4c3af6c3a650bb`](https://github.com/jbob-coder/The-idle-open-world-universe/tree/73a5cf491447ddfa91eff4c58c4c3af6c3a650bb) | Published starting point for this documentation-only branch and baseline policy. Does not contain all reviewed gameplay. |
| [PR #330](https://github.com/jbob-coder/The-idle-open-world-universe/pull/330) | [`6d436be68865b022c0de3c256e262711e76afb4f`](https://github.com/jbob-coder/The-idle-open-world-universe/tree/6d436be68865b022c0de3c256e262711e76afb4f) | V10 review source used for concrete code/data/test references. Unmerged at inspection. |
| [PR #329](https://github.com/jbob-coder/The-idle-open-world-universe/pull/329) | Read current head and original checks | Consolidation review, not assumed merged or accepted. |
| [PR #108](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108) | Read current coordination/handoff | Active ownership and reservations. |
| [Issue #297](https://github.com/jbob-coder/The-idle-open-world-universe/issues/297) | Read current comments and ledger | Delivery order and unresolved acceptance. |

A card can reference a newer review commit to make a dependency discoverable. The card does not import that commit, adopt its candidate or certify its tests. Pin sources and record applicable versions. If newer evidence conflicts, explicitly reconcile the authority and record the correction before changing gameplay. Main's older README and a candidate's earlier headers are not sufficient to establish current gameplay policy.

## Model-independent work rules

- No invented files, APIs, test passes, data, requirements or game canon. If a required file is unavailable, recover the source or record that dependency.
- A proposed design, reviewed implementation, test result and installed release are different states. Use the applicable review process and one Clock/transaction authority. No runtime AI in shipped gameplay.
- No broad replacement of existing systems to make a test pass. Preserve compatibility, user data and peer branches. Fix root causes, record failures and rerun affected tests. Do not use paid or redundant build jobs.
- Every task leaves a record in the Bible. All work done for GODSEED is covered, including documentation, research, QA, APK builds, support tools, Jack-Server operations, automation, integration and handoffs. This does not transfer the requirement to unrelated projects. This is mandatory by owner instruction on 2026-12-16 AST, including read-only inspections, failed attempts, and routine changes. Multiple agents write separate records; no shared log overwrites.

## Continuity

[Decision register](bible/decisions.md) · [Task records](bible/records/README.md) · [Template](bible/record-template.md) · [Initial documentation record](bible/records/20261216-bible-initial.md)

Review status: the Bible is prepared on an isolated branch. Merge/adoption by active gameplay branches requires the ordinary peer review process. No game or APK acceptance is implied.

## Mandatory opening phrase

At the start of each bounded GODSEED work cycle, say or write the same opening phrase three times in the progress update: "GODSEED. Leer, ejecutar, verificar y documentar." The owner requested three repetitions; the exact wording is a delegated choice recorded here. Do not use the phrase as a substitute for the mandatory task record, real tests or peer review. For unattended work, put the three repetitions in the cycle's start record or log. This is an agent workflow instruction only; it never changes in-game dialogue, runtime or player-facing text.
