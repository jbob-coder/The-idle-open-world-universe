# GODSEED — owner-authorized area permits (2026-12-16 AST)

- Status: OPEN
- Opening: GODSEED. Leer, ejecutar, verificar y documentar. / GODSEED. Leer, ejecutar, verificar y documentar. / GODSEED. Leer, ejecutar, verificar y documentar.
- Repository: jbob-coder/The-idle-open-world-universe; baseline a21f2df0fe7af531db92ebf24983962e519b9d1b; task branch docs/godseed-scoped-owner-permits-20261216.
- Owner authorization: verbal instruction in the 2026-12-16 voice conversation: permission can be verbal or written but must identify the project area; no work on a separate area unless it directly collaborates with the current task. Example: work on stats does not authorize map work. Prior owner requested the ability to close the authorized area, including unfinished work.
- Objective: document scoped permits, limits, read-only dependencies and revocation without changing game code or overriding the [integration hold](../09-delivery-qa.md).
- Affected sources: [Bible](../../GODSEED_BIBLE.md), [AGENTS](../../../AGENTS.md), [record template](../record-template.md), [attributes](../03-character-attributes.md), [clock/travel](../01-clock-travel.md), [QA](../09-delivery-qa.md), [coordination](../../AGENT_COORDINATION.md).
- Scope: governance documentation only; review source readback, links, rule conflicts and example decisions. No runtime tests or build jobs warranted. No implementation of administrative or CI enforcement; main protection remains a separate blocker.

## Checkpoint / close

- Result: document owner-scoped permission as a new workflow gate. Primary authorized area must be explicit; no unrelated-area work from a stats permit. Necessary connected-area writes must be identified and explicitly authorized. Read-only inspection remains allowed for relevant dependencies. Owner can close or revoke before completion. A permit does not grant merge/release or administrative rights.
- Prior wording in AGENTS at a21f2df0fe7af531db92ebf24983962e519b9d1b: “Permanent YES authorizes project-wide ordinary development without repeated owner permission; technical review, branch ownership and safety constraints remain.” — updated for the later owner decision, not a blanket repeal of autonomous in-scope activity. The new wording limits standing YES and ♾️ to the active authorized area/task.
- Changed files: AGENTS.md; docs/GODSEED_BIBLE.md; docs/bible/owner-area-permits.md; docs/bible/record-template.md; this record. No game, data, tests, runtime, CI, admin settings or saves changed. No tests of game runtime run.
- Verification: source inspection at exact main a21f2df0fe7af531db92ebf24983962e519b9d1b; proposed rule examples (stats-only, explicit handcart collaboration, owner closure) documented. Readback, independent review and main adoption to be verified on exact source before merge. Gameplay integration hold remains active.
- Next: independent documentation review and adoption. Actual automatic scope enforcement and main administrative protection remain separate, pending owner-authorized work.
- Status: CLOSED for drafting; review/adoption pending.

## Independent review correction checkpoint

- Independent reviewer identified stale broad authorization wording in canonical OWNER_DECISIONS and AGENT_COORDINATION. Added explicit dated supersession pointers and updated Bible decision register; historical source content retained as history. Clarified that owner specifies area/objective and any additional collaboration; agent identifies exact in-scope paths, owner need not list filenames. No unrelated gameplay or technical permission changes.
- Canonical sources before change: main a21f2df0fe7af531db92ebf24983962e519b9d1b; affected docs/OWNER_DECISIONS.md, docs/AGENT_COORDINATION.md, docs/bible/decisions.md; amended index and permit card. Independent re-review required on corrected head. Prior scope status remains unchanged.
