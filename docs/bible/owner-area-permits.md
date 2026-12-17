# Owner-authorized work area permits

[Home](../GODSEED_BIBLE.md) · [Task record template](record-template.md) · [Integration hold and QA](09-delivery-qa.md)

Owner decision, 2026-12-16 AST. The owner may authorize a specific area in speech or text and may close that permission at any time, including before the work is finished. Scope is explicit. The prior standing YES and continuation symbol ♾️ authorize ordinary execution **within** a current active task, not switching to an unrelated area or automatically opening its dependencies.

## Permit record — required before modifying anything

The owner specifies the primary area, bounded objective and any additional collaborating area by speech or text. The agent verifies the source and identifies the exact writable files/operations inside that authorization; the owner is not required to enumerate filenames. Keep the permit in the unique existing task record. Do not create competing master ledgers. Record a unique permit ID (task record ID is sufficient), owner authorization and source/date, active status, exact repository and starting branch/commit, primary Bible area(s), bounded objective, allowed writable paths/operations and expected tests. Explicitly name any additional area or path where a modification is necessary to collaborate with the primary objective. If the area/paths cannot be determined reliably, inspect without edits and seek a targeted clarification or amendment.

Reading relevant connected systems and existing tests to understand the authorized change is allowed. A connected-area link, common dependency, shared file, convenient improvement or test failure does not itself give permission to modify that area. Do not mix an unrelated fix into the authorized work. Document the dependency and request owner approval to extend the writable scope before editing outside it. An amendment records the additional area, purpose, writable files and approval and must preserve branch/peer ownership. Sharing a file may require a narrow change within it plus independent affected-domain review; file path inclusion alone does not approve all its behavior.

## Lifecycle

| Status | Meaning | Permitted action |
| --- | --- | --- |
| ACTIVE | Specific owner authorization is recorded; task remains in scope. | Inspect, edit authorized paths, run bounded tests and document. |
| BLOCKED | Necessary permission/dependency or other condition missing. | Read/diagnose, preserve progress, report blocker; no out-of-scope writes. |
| CLOSED | Task completed or owner closed this area. | Record results and close; no further functional edits under that permit. |
| REVOKED | Owner withdraws authority before completion. | Stop functional edits and builds, preserve existing work, record handoff. |

A task may finish or be terminated with defects/unfinished work. Never declare success to close the permit. An owner closure or revocation takes effect immediately for work agents; do not delete or undo prior commits unless independently authorized. A new task or reopened area needs a new explicit owner permit or amendment; ♾️ resumes an active permit only. A blocked task can resume within the existing scope when the blocker is resolved and permission remains active. Stop if there is no current scope.

## Examples

- Owner: "Work on natural stats." Primary [attributes](03-character-attributes.md). Inspect the actual stat schema, applicable outcomes, and fixtures; read the connected clock, combat, economy, or travel interfaces as needed. Do not redesign the map, route topology, travel events, unrelated combat, or other features unless the owner explicitly includes the necessary collaboration scope.
- Owner: "Add Strength's effect on moving a handcart." Primary attribute scope and a named minimal collaborating combat/event interface can be included in the permit. Specify exact files and tests; do not use that shared interface to redesign its entire area.
- Owner: "Close the stats area." Stop further functional edits immediately, checkpoint results/failed tests and outstanding work, preserve existing branches and saves. Do not assume permission to start the map.

## Integration and actual enforcement

Owner scope permits do not establish GitHub repository permissions, independent approval, actual test results or merge/release rights. The existing [gameplay integration hold](09-delivery-qa.md) remains active. Only safe isolated work under a valid permit; no gameplay merge remains authorized by a permit alone. GitHub must be configured by an administrator to enforce PR-only admission with an actual required check and independent review. A future admission check must validate the permitted paths and current permit state against the candidate diff using trusted base-controlled evidence; it must not treat self-authored approval, a mutable candidate record or path names alone as proof of owner consent. Scope semantics and shared interfaces require human/independent review as well. No automated scope check or administrative protection is claimed in this document.
