# GODSEED — UI-first current index
2026-12-12 AST. Start here for this UI workstream. This is an adoption packet, not an authority to replace the designated integration branch. Owner's priority: complete UI and application before expanding narrative/mechanics; existing game mechanics and release requirements remain. No artwork restoration, deletion, generation or activation. No runtime AI/audio.

## CURRENT — read before historical evidence (2026-12-12 AST)

- Latest compatible UI source verified in this checkpoint: `654ee1f62a678b8aa7fcd507063c26fa32710f27`, branch `review/godseed-ui04-settings-binding-20261212`. GitHub compare confirms it is two commits ahead of UI02 `953b7f6a0768330e23a5d49d2000ddd12f92f94d`, zero behind. This is a verified candidate, NOT the final APK source or proof of current branch ownership.
- #325 head `4e038d06` is historical implementation evidence; #325 discussion remains a design authority. Do not use that old head as the implementation base by default. The branches `review/godseed-ui03-approved-status` and `review/godseed-ui03-visual-followup` diverge from UI02 (144 behind, 33/32 ahead respectively at the observed comparison); branch names or timestamps alone do not establish compatibility.
- Owner approval precedence: [scoped actions](https://github.com/jbob-coder/The-idle-open-world-universe/pull/325#issuecomment-7609820840), amended by [phone-free navigation](https://github.com/jbob-coder/The-idle-open-world-universe/pull/325#issuecomment-7610180523); [book title and drawer](https://github.com/jbob-coder/The-idle-open-world-universe/pull/325#issuecomment-7610006477); [exact Character](https://github.com/jbob-coder/The-idle-open-world-universe/pull/325#issuecomment-7610233661); [Settings](https://github.com/jbob-coder/The-idle-open-world-universe/pull/325#issuecomment-7621365157); [Combat](https://github.com/jbob-coder/The-idle-open-world-universe/pull/325#issuecomment-7621446814); [UI-first priority](https://github.com/jbob-coder/The-idle-open-world-universe/pull/325#issuecomment-7647482392). Latest explicit approval governs conflicting older records. No title/Character artwork slots, no decorative artwork, no visible Phone/World launcher. Do not change approved UI to match older source.
- Before any production edit, read #108 current reservations/releases and #297, resolve the selected integration tip and owner, compare ancestry, inspect exact files, and check whether the capability already exists. If access fails, reuse verified evidence for independent work but do not guess ownership or replace a shared source. A successful read of one historical file is not a current-state check.
- Next: reconcile released compatible UI03 Character changes with the UI04 successor, including exact approved layout and real Inventory/attribute/progression data as available; then complete scoped action shell and remaining screens. Do not repeat UI01/UI02/UI04 work without a demonstrated defect. Native, JSX and device acceptance still pending. Full #108 timeline and final integration ownership not verified in this checkpoint.

Rationale: the former index labelled a title-only snapshot and stale backlog as current even after later successor records were appended. This caused repeated inspection of rejected UI. The current section and updated ledger take precedence; historical evidence remains below. See [context correction](https://github.com/jbob-coder/The-idle-open-world-universe/pull/325#issuecomment-7657092258). No game source, asset, build or save change is authorized by this index correction.

## Read in this order
| Reference | Purpose |
|---|---|
| [Owner decisions on main](https://github.com/jbob-coder/The-idle-open-world-universe/blob/main/docs/OWNER_DECISIONS.md) | Recheck latest constraints; historical age/chance and catalog size statements can be superseded |
| [Coordination #108](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108) | Check current owners and reservations; native admission reservation 7647526490 was observed in this cycle |
| [Master milestones #297](https://github.com/jbob-coder/The-idle-open-world-universe/issues/297) | Existing acceptance scope and delivery evidence |
| [UI-first master blueprint](https://github.com/jbob-coder/The-idle-open-world-universe/blob/37f8dc53a83e4cd9ab9c9911978edf7db9533c79/docs/qa/GODSEED_UI_FIRST_BLUEPRINT.md) | Full screen ledger, current sequencing and NPC proposal |
| [UI decision thread #325](https://github.com/jbob-coder/The-idle-open-world-universe/pull/325) | Actual approvals, not old illustrated concepts |
| [Character panel packet](https://github.com/jbob-coder/The-idle-open-world-universe/blob/b24506908f671cc55504f22dc06bfaef7dfca879/docs/qa/CHARACTER_PANEL_OWNER_SPECIFICATION.md) | Exact approved Character layout and acceptance |
| [Scoped action catalog approval](https://github.com/jbob-coder/The-idle-open-world-universe/blob/aeb9f2a6e8523540e9ca206742f69586d0fdf00a/docs/qa/SCOPED_ACTION_CATALOG_OWNER_APPROVAL.md) | Two shortcuts, scoped other actions, filtering and time costs |
| [Peer interaction adoption](https://github.com/jbob-coder/The-idle-open-world-universe/blob/98515e11b84cb85d88b3e49305a2e8a559401d81/docs/qa/M3_SKELETON_INTERACTION_ADOPTION.md) | Preserve tested callback and history corrections, original assets and native admission handoff |
| [Self-prompt](SELF_PROMPT.md) | Repeatable execution and stop rules |

## Historical evidence — UI01 title adoption (not current tip)
Reservation #108 7647543777. Verified #325 head 4e038d067dd33fe7998b5b8cd7ad79d77ff444ae (open draft); more complete released candidate 98515e11b84cb85d88b3e49305a2e8a559401d81 used as exact parent of isolated branch review/godseed-ui-title-adoption-20261212. Both sources still had legacy navigation. Do not confuse #325 with a fully integrated application. The current cycle implements approved title only (approval #325 7610006477): off-white book page, dark serif wordmark, four numbered New game / Continue / Settings / Exit rows, no menu artwork placeholder or decoration. Scrolling and minimum 48dp touch height preserved; all callbacks and disabled guards preserved. Diagnostics remain legible. Exact colors and type sizes are implementation choices, not owner-mandated constants. Other screens unchanged. No edits to artwork or assets, host or gameplay. No actual build triggered.

**Why:** The earlier process accumulated approvals without converging on native presentation. Title is already approved, independently bounded and can be adopted without waiting on unapproved secondary views or native feature admission. Rejected alternatives: another mockup of an approved title; changing existing save or host authority; editing peer-owned branch; replacing the entire app in one step.

| Evidence | Result |
|---|---|
| Source change | 129d8d72884dcf4b61bc14e45ad0c016c08a15ee; mobile/index.js blob e7a5287985aaff5b29dcce109dc351137e60c4d4 |
| Reusable runner and verified snapshot | e8337a8f21ccd4b881bc9b596eb654b68a237b43, tools/check_ui_book_title.mjs |
| Executed checks | Same 12 static predicates on original and modified source in JS: 4/12 -> 12/12; App code outside menu compared unchanged; remote exact readback of both source and runner, 12/12 repeated against remote source |
| Not tested | Native Node invocation of saved runner, JSX compile, actual React layout, Android accessibility/status bar/large text, full APK, device acceptance |
| Rollback | Omit title hunks and runner; keep peer parent and all assets/saves. No shared ref moved. |
| Adoption | Designated integrator review/cherry-pick narrow title commit or equivalent onto latest compatible head; do not replace newer host/feature changes. |

## Screen backlog / progress states
| ID | Capability | Current evidence / next action |
|---|---|---|
| UI01 | Main title | Implemented in verified UI04 lineage; final integration/device acceptance pending |
| UI02 | Story shell / menu / Character launcher | Drawer, one Character launcher and history overlay implemented in UI02 and inherited by UI04; scoped action catalog and Android acceptance still pending. |
| UI03 | Character detail panels | Approved spec; actual data integration and native acceptance pending |
| UI04 | Settings | Shared panel and actual reading preference bindings implemented in 654ee1f6; reconcile with UI03 and verify native persistence/Android. |
| UI05 | NPC and combat | Combat approved; NPC layout proposal in blueprint, review remaining design; shared action size/commit contract |
| UI06 | Travel/map | Spatial proposal recorded in #325 comment 7647970406; owner review and integration pending; use known route graph and distances. |
| UI07 | Journal/history and phone replacements | Design and adoption pending; preserve contacts/messages/news/calendar, no phone launcher |
| UI08 | Trade/items, creation, saves/recovery | Complete child UI; no invented features or silent save resets |
| UI09 | Combined Android acceptance | After integration, verify exact source and all reachable UI routes, error states, long text and Galaxy A54 if available |

## Dependency flow
```mermaid
flowchart TD
 A[Approved design and existing engine] --> B[UI01 title adoption packet]
 B --> C[UI02 common navigation shell]
 C --> D[Remaining approved and bounded child screens]
 D --> E[Integrated Android acceptance]
 H[Existing native admission and 50-core obligations] --> E
 E --> F[Resume narrative and gameplay expansion]
```

Next concrete work: follow CURRENT above; confirm ownership and adopt compatible UI03 Character work into the UI04 lineage without repeating completed title, drawer or Settings bindings. Preserve existing routes and approved settings/navigation contracts. If overlapping reservations block shared source, deliver a bounded adapter or acceptance case to existing editor rather than start a second host. Narrative N02 remains a saved unapproved draft; no expansion. Defer purely cosmetic polish; no known critical save/authority or missing required action defect is acceptable at release. No new defect backlog items invented in this cycle. Follow the [self-prompt](SELF_PROMPT.md).

## UI02 adoption successor (2026-12-12 AST)
Reservation 7656976781; parent 6bfcda6bbf1207bda5d50678a5e4794410a15fb6. See [UI02 evidence, diagram and revised self-prompt](../../../qa/UI02_GAME_NAVIGATION_ADOPTION.md). Approved drawer and Character launcher implemented in review source, legacy phone launcher unreachable, provisional record links retained. Native/device acceptance pending. Next UI03/04, not another title/drawer redesign. Host default review activation remains OFF; preserve explicit isolation.

## UI04 binding successor (2026-12-12 AST)
See [Settings 01](../../../qa/UI04_SETTINGS_01.md) and [UI04 binding evidence/self-prompt](../../../qa/UI04_SETTINGS_BINDING.md). Both title and active game share SettingsPanel; reading style and theme reach actual narrative surfaces. Review checks passed; native/device acceptance pending. UI03 reservation remains separate; integrate its released child and this one without replacing either. Owner UI-first sequencing and artwork lock remain.
