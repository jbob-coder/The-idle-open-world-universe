# GODSEED — Character panel 01: owner-approved implementation specification

Status: OWNER APPROVED DESIGN; implementation and Android acceptance pending.
Owner approval: 2026-12-11 AST, “approve exactly as you have this shown me”.
Approval record: https://github.com/jbob-coder/The-idle-open-world-universe/pull/325#issuecomment-7610233661
Navigation approval: https://github.com/jbob-coder/The-idle-open-world-universe/pull/325#issuecomment-7610180523
Main story approval: [Scoped action catalog](SCOPED_ACTION_CATALOG_OWNER_APPROVAL.md).
Main title/drawer approval: https://github.com/jbob-coder/The-idle-open-world-universe/pull/325#issuecomment-7610006477
Source inspection pin: ed5fa6a7fa329e0f595f70710268d1829ffedbc7 (APK source, not implementation of this design). Existing source: mobile/ApprovedStatusPanel.js, mobile/approved_status_routes.mjs, mobile/approved_status_model.mjs. Catalog source blob: e6e2c0dbaa359bfaa9b9e29a108e108beef8ebf4.
Build baseline: https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/48707292088 — historical skeleton build, not acceptance of this design.

## 1. Non-negotiable presentation order

1. Character header, Close control at upper right.
2. Character name and level on one row when space permits; allow wrapping.
3. Health, General XP, Ability XP, Ability-use points, in that order. Each row has label left and current / maximum · percentage right. Each has a slim monochrome horizontal bar immediately below.
4. Core stats heading; two columns, three rows in order: Strength / Agility; Endurance / Intelligence; Perception / Charisma. Each tile has label, current integer, /20, percentage, thin progress bar. Tapping opens the matching Attributes group and expands the selected stat.
5. Character details heading and eight plain text rows in the order below, with smaller descriptions and trailing chevron.
6. Detail views keep the identity and four progress indicators above detail content, as in the shown prototype. Back returns to Overview; Close returns to story. The story has one permanent Character control. No phone, redundant World tab, decorative assets, icon placeholders, or new dashboard. Existing book-style title, drawer, narrative and scoped action catalog are unchanged.

### Reference wireframe (illustrative values, NOT live game data)

```text
CHARACTER                                      Close
Jack Wilson                                   Level 1
Health                              85 / 100 · 85%
[=================   ]
General XP                          65 / 100 · 65%
[=============       ]
Ability XP                         120 / 200 · 60%
[============        ]
Ability-use points                  75 / 100 · 75%
[===============     ]

Core stats
Strength                    Agility
6 / 20 · 30%               5 / 20 · 25%
[======              ]     [=====               ]
Endurance                   Intelligence
4 / 20 · 20%               6 / 20 · 30%
Perception                  Charisma
5 / 20 · 25%               4 / 20 · 20%

Character details
Attributes                                    >
  Physical, mental and social stats
Abilities                                     >
  Core ability, techniques and mastery
Inventory                                     >
  Owned items and equipment
Development                                   >
  Experience and progression
Field mastery                                 >
  Skills and practical expertise
Public standing                               >
  Alignment and reputation
Finances & employment                         >
  Currency, work and income
Personal details                              >
  Identity, condition and injuries
```

## 2. Exact displayed design tokens and layout

Prototype background #111111, primary text #eeeeee, secondary #bbbbbb / #cccccc, track #333333, fill #cccccc for top bars, #999999 for overview bars, #aaaaaa for detail bars, expanded stat background #202020, chevron #999999 or #888888. Monochrome only. Panel padding 3 spacing units, vertical gap 3; top bar height 6 px, stat bars 4 px, square ends. Core overview 2 columns with gap 3. Detail rows min height 52 px. Stat detail rows min height 52 px. Close min height 48 px. Semantic title hierarchy: name 2xl, section headings lg, stat values xl, labels sm/captions. Prototype tokens are visual targets, not a mandate to copy framework-specific units; translate to native dp/sp, preserve text scaling and minimum 48 dp touch targets. No new artwork.

## 3. Detail views and interaction contract

| Page | Visible content |
|---|---|
| Attributes | Physical / Mental / Social selector, explanatory percentage caption, all group stats with value/max and percent bar; tap a row to expand its description, current value, maximum and separately labeled training toward next increase. |
| Abilities | Core ability, mastery, unlocked techniques, locked techniques, evolution. |
| Inventory | Authoritative owned items and quantities; equipment where supported. Demo wallet ×1 and keys ×1 are examples, not defaults. |
| Development | Level, general experience, available attribute points. |
| Field mastery | Learned skills, discipline, proficiency. |
| Public standing | Alignment, recognition, reputation, affiliation. |
| Finances & employment | Clean credits, dirty credits, employment, income; retain existing authenticated history in appropriate detail. |
| Personal details | Identity, background, occupation, condition, injuries, status effects; retain existing alias, species, title, affiliation and declared path where authoritative and applicable. No biological age. |

Overview -> Attributes via core tile selects its group and expands that stat. Overview -> any detail row opens that detail; clear expanded selection. Changing group clears expanded selection. Tapping expanded row collapses it. Back returns to overview; Close returns to unchanged story. Reopening Character starts overview per demo; preserve story reading position and selection, and preserve existing scroll memory where compatible. Android Back should navigate detail -> overview -> story, never exit or discard state unexpectedly. Passive navigation, inspection, tabs, scrolling and expansion do not advance world time or commit actions. Any actual item use, equipment change or allocation requires existing authoritative action/receipt path with explicit intent and time cost where applicable; no new writer. No new mechanics are authorized by this approval.

## 4. Numeric meaning and data authority

Health current/max is authoritative ownStatus.health if valid. Percentage = round(100*current/max), only for finite valid values and positive maximum; use unrounded ratio for bar width. General XP, Ability XP and Ability-use points are separate displayed concepts. Their exact source, denominator, rank/level reset and resource consumption/recovery rules are unresolved; do not invent points, stamina/mana defaults or new core powers. XP progress is not mastery unless the existing contract establishes it. Attribute percentage is current attribute / approved maximum, NOT probability of success, not training progress, not absolute real-world ability. Existing status design documents 0–20 scale (4 ordinary); example 6/20=30%. Confirm runtime cap and valid value before displaying percent. Missing fields render Unavailable (or em dash with accessible explanation); do not represent absence as zero, full health or locked state. No age. Existing projectApprovedStatus intentionally returns null for unconnected fields, including many attributes; preserve this boundary. Inventory must use authoritative ownership, not reconstruct current items from purchase history. Committed data only; no runtime AI.

## 5. Full catalog, displayed fixture and descriptions

The following 28 entries are extracted from the pinned existing catalog. Sample values are transcribed from the approved displayed prototype. None are balance decisions or live values. The spoken recap's Body/Mind/Education/Charm/Mobility labels conflict with the visible prototype; owner specifically approved the shown design. Keep these displayed names rather than silently invent alternate stats.

| Group | Attribute | ID | Sample /20 | Sample percent | Description |
|---|---|---|---:|---:|---|
| Physical | Strength | strength | 6 | 30% | Physical force; lifting, carrying, pushing and pulling. |
| Physical | Agility | agility | 5 | 25% | Controlled movement and changes in posture or direction. |
| Physical | Endurance | endurance | 4 | 20% | Sustained physical exertion. |
| Physical | Movement speed | movement_speed | 5 | 25% | Straight-line locomotion and pursuit. |
| Physical | Durability | durability | 4 | 20% | Resistance to physical tissue damage. |
| Physical | Dexterity | dexterity | 5 | 25% | Precise hand and finger control. |
| Physical | Flexibility | flexibility | 4 | 20% | Usable joint mobility. |
| Physical | Coordination | coordination | 5 | 25% | Synchronization of body movements. |
| Physical | Balance | balance | 4 | 20% | Maintaining a stable posture. |
| Physical | Recovery | recovery | 4 | 20% | Eligible natural physiological recovery. |
| Mental | Intelligence | intelligence | 6 | 30% | Understanding complex concepts. |
| Mental | Perception | perception | 5 | 25% | Detecting accessible sensory information. |
| Mental | Willpower | willpower | 5 | 25% | Sustaining intentional effort under pressure. |
| Mental | Awareness | awareness | 4 | 20% | Understanding immediate surroundings. |
| Mental | Composure | composure | 4 | 20% | Maintaining control under stress. |
| Mental | Memory | memory | 5 | 25% | Retrieving acquired information. |
| Mental | Concentration | concentration | 4 | 20% | Sustaining attention. |
| Mental | Reasoning | reasoning | 6 | 30% | Drawing supported conclusions. |
| Mental | Creativity | creativity | 4 | 20% | Recognizing alternative approaches. |
| Mental | Adaptability | adaptability | 5 | 25% | Adjusting to changed circumstances. |
| Social | Charisma | charisma | 4 | 20% | Interpersonal presentation. |
| Social | Persuasion | persuasion | 4 | 20% | Communicating reasons for cooperation. |
| Social | Empathy | empathy | 5 | 25% | Interpreting emotional signals. |
| Social | Leadership | leadership | 3 | 15% | Organizing willing participants. |
| Social | Deception | deception | 4 | 20% | Presenting plausible misleading accounts. |
| Social | Intimidation | intimidation | 3 | 15% | Communicating credible interpersonal pressure. |
| Social | Negotiation | negotiation | 5 | 25% | Finding mutually acceptable terms. |
| Social | Social awareness | social_awareness | 4 | 20% | Recognizing social context and roles. |

## 6. Prototype preservation and reproduction

The companion file CHARACTER_PANEL_01_PROTOTYPE.html is a standalone HTML reconstruction of the approved interaction and appearance for review in a browser. It is not the byte-identical original chat component source, not an Android implementation, and not a production asset. It uses the same sample values, ordered routes, core labels, groups and expansion interactions. The original displayed chat is the visual approval authority if any difference exists. No production UI can import this file. No external dependencies, no gameplay action execution, no save access. Exact screenshot/device layout not captured. Do not replace owner-approved appearance with a different interpretation.

## 7. Required acceptance checks (all NOT RUN on Android)

| ID | Check | Expected |
|---|---|---|
| CP01 | Open Character from story | One entry; header, name/level, four bars, six core tiles, eight rows in exact order. |
| CP02 | Tap each of six overview tiles | Correct Attributes group and expanded stat. |
| CP03 | Enumerate groups | 10 Physical, 10 Mental, 8 Social; all names and descriptions match pinned catalog. |
| CP04 | Expand/collapse/switch group | Correct details; no stale expansion; other fields unchanged. |
| CP05 | Open all eight detail rows, Back, Close, Android Back | Correct destinations, predictable return; no phone route. |
| CP06 | Known numbers 0, 4, 6, 20 of 20 | 0%, 20%, 30%, 100%; bars correspond to fraction. |
| CP07 | Unknown, NaN, zero max, invalid current, missing profile | No fabricated values, malformed percentages, NaN or crash. |
| CP08 | XP/resource projection | Only actual supported committed fields, correct separate denominators; no fabricated resource or training. |
| CP09 | Inventory and finance | Owned quantities reflect authoritative state; purchase history cannot invent ownership. |
| CP10 | Passive navigation | World time, balances, receipts, NPC state, ownership and selected action unchanged. |
| CP11 | Close while pending/recovery | No bypass of authority or discarded pending command; existing recovery path retained. |
| CP12 | Narrow Android viewport, landscape, large font | No clipped/wrapped-overlap labels; touch targets >=48dp; accessible scroll. |
| CP13 | Long inventory and full attributes | One scroll owner; predictable reading position and no nested-scroll traps. |
| CP14 | Screen reader | Header, labels/current/max/percent, progress semantics, expanded/selected states, reachable Back/Close. |
| CP15 | Return to story after reading, reopen and rotate | Story location/time and reading position preserved; no accidental actions. |
| CP16 | Artifact audit | No active artwork or icon slots; old source assets preserved; no runtime AI. |
| CP17 | Real state changes, if supported | Only existing action transaction; exact retry/reopen no duplicate effects. |
| CP18 | Long play walkthrough | Ordinary life, combat, exploration; assess taps, time-to-inventory, discoverability, legibility; no claim until actual run. |

## 8. Handoff / precedence

Designated #325 integrator must inspect current exact head, reuse status projection and navigation memory, reconcile XP/resource/ownership with responsible domain agents, and implement without parallel host or storage authority. Keep previous story/phone-free/main-menu approvals. Validate JSX, targeted tests, native integration and Android before claiming acceptance. No build dispatch, merge, artwork restoration, or release authorization from this documentation. This branch is deliberately documentation-only. The map representation and displaced communication/news/calendar access remain unresolved, not scope of this panel. Update this file only with explicit evidence and rationale; preserve prior decisions in Git history.
