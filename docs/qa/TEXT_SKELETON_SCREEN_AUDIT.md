# Text-only skeleton — screen audit and character creation v4.8

Owner directive: #108 comment 7609015752; artwork indefinitely disabled, no restoration after tests. Exact audit base #325 ed5fa6a7fa329e0f595f70710268d1829ffedbc7. Reservation 7609038185. Scope CharacterPanels.js and this indexed record; other agents own map/quarantine, Dayframe and main menu/phone/status. No runtime/gameplay or asset changes.

## Screen inventory and findings (static source inspection, not rendered acceptance)

| Screen | Purpose / output | Input and navigation | Finding / disposition |
|---|---|---|---|
| Menu | title and save availability | New Game, Continue, Settings, Exit | four controls once in #325; device layout pending |
| Settings | text preferences / saved values | size, alignment, restore defaults, saved characters, test worlds, Back | child Back returns to main menu, not Settings; route-owner correction needed; no automatic art activation |
| Saved characters | one admitted review save | Open, Refresh, Back | one slot explicitly disclosed; keep actual store authority |
| Test worlds | isolated review scope | create/resume, Back | developer route through Settings; no second production host |
| Creation (age-free) | identity and declared profile, review-only allocation | name, alias, background, mastery allocation, alignment, review/commit | two-step background selection removed; direct labeled selection; readable progress and 48dp controls; inputs disabled when busy; preserve validation and explicit unimplemented effects |
| Introduction | authored passage | Continue, Menu | single scroll; no game action from reading alone |
| Story/current | location, newest committed passage and authoritative choices | select, Continue, recovery, Phone, Status, History, Menu | separate history already present; location slot currently consumes sceneHeight; verify small screens, make placeholder compact if obstructive; maintain selection/validation |
| History | earlier and current committed outcomes | return/current | two return routes (toolbar Current and bottom Return), remove redundancy only after owner route review; no execution |
| Retained/blocked recovery | failure diagnostic, safe state | Retry initialization only when retained | blocked view has no scroll; risk at large font, do not add unsafe reset; route owner should test |
| Phone home | available app destinations | tiles, Back to story | icon placeholders must not become icon-only actions; unavailable apps should explain availability |
| Maps | explored locations/routes and current movement | return, no fake route execution | phone text list exists; separate ApprovedMapPanel still has PNG import/render source; quarantine owner 7608965399 owns removal/disable; reachability/bundle status to verify |
| StreetHop | movement availability | return/recovery | preserves story as execution authority; no fabricated travel |
| Whisper | prepared messages/notice | select, Send, Recover | actual session validation; test pending action duplication |
| Threadline | consent/contact history | permission action returns to story, Whisper | do not auto-execute permission change |
| Chronicle | exploration objective/history | select objective then Continue in story | read-only data; unavailable objectives not executable |
| Dayframe | fictional calendar/recorded activity | month previous/next/today | released peer 61ac3ff3 owns layout improvement; adopt exact compatible hunks |
| Status home/details | actor values, HP, attributes, progression, mastery, finances, public standing, abilities | page selection, group expansion, return | HUD buttons currently show numbered placeholder in lieu of visible label, despite accessibility label; functional control must have visible words; status owner must fix without dropping integrated inventory/ability pages |
| Legacy CharacterStatus | read-only profile/attributes | accordion/return | exported source reviewed; active route not established by this inspection; no invented values |

## Selected layout: character creation
One scroll owner. Inputs are visible beside their descriptions; selected state and progress are text, not decorative bars. Direct choice is preferable to an expand-then-confirm pair for a finite background list. Retain expandable discipline groups because many attributes would otherwise overload a small viewport; use real Add/Remove text and minimum 48dp touch height with wrapping. Keep final profile confirmation, busy gate, age-free wrapper, and existing draft validation. No age storage/derivation introduced; legacy non-active path unchanged except presentation. No artwork or assets touched.

```text
CHARACTER CREATION
+--------------------------------+
| GODSEED                        | output
| Current section / Step N of M  |
+--------------------------------+
| Scroll: description            |
| [Text input / labeled choice]  | input
| Selected value / points        | output
| [Remove] 0 [Add] Attribute     | input
| Validation / unavailable note  | output
| [Continue / Save profile]      | commit intent
| [Back]                         | navigation
+--------------------------------+
While busy: all draft inputs and navigation disabled.
Story: toolbar -> location -> latest outcome -> actions
History: separate committed passages; no execution controls
Future artwork: empty outlined labeled slot only, never an action.
```

## Acceptance and self-prompt
Inspect #108, #297, #325 and current integrated gameplay before changes. Enforce owner artwork lock independently of test success; never restore, generate, animate or delete assets. Select one screen's actual purpose and input/output boundaries, remove redundant steps only when semantics are preserved. Fix blocking navigation, persistence, action validation and accessibility defects; defer cosmetic polish. Save exact decisions, alternatives, verification and rollback. Update diagrams when behavior changes. Use one selected skeleton and existing native host, preserve 50-core delivery scope and actual M1–M3 behavior; never label a partial diagnostic as final. Next: visible textual status controls and settings child navigation via their assigned owners; full native JSX/build and Android screen-by-screen acceptance with disposable saves. No new build or art. Rollback: retain pre-change CharacterPanels blob 3274245d2a15be3d9715b344043630c831baf751; do not revert unrelated peer commits.

Verification in this commit: source transformations and source audit only until test execution recorded. No actual JSX/Android/accessibility/persistence test claim.

## Executed verification
Exact de41dbf17b6443001b2045b585eee28f0bf3e012, V8 actual unchanged draft/age-free creation/profile validation modules with import/export adaptation; 19/19 model assertions (all backgrounds, required custom text, optional alias, six-point budget, no age field, complete/incomplete validation). Exact JSX source 15/15 static assertions (busy inputs, direct selection, progress, touch dimensions, wrapping, labeled controls, age-free wrapper, final validation, one scroll owner/no artwork). Total 34/34 across two groups. Pins: CharacterPanels cc482f15af125443f578d4320330b04792c6840e, draft 71ae8c7faecc7da7ad912b7aa587a18046feb29b, age-free creation 7af0a5b6ba82638b500d6326facb3b0b55b1221f, profile 2ac32b153bbef9c0f3e956b7c9d131646b9fce6f. Equivalent reproducible native runner `node --test tools/check_character_text_skeleton.mjs` saved; native runner NOT RUN in this environment. No JSX compilation, actual rendered accessibility, device, persistence or APK acceptance. Full screen audit is static inventory only: runtime reachability and actual layout/scroll testing remain open. No decorative art was generated/restored/deleted. The active quarantine reservation is separate. Exact updated #325 must converge with latest M3 and native feature admission, not be promoted from earlier source as current gameplay.
