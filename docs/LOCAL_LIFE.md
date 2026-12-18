# CURRENT review checkpoint — clinic route and discovered history (2026-12-13 AST)

Start with [clinic approach current evidence](qa/CLINIC_APPROACH_REVIEW.md) for the native V8+clinic review source `2f1940fcc2ad8cea6cb1833f5b2a7e4d53ca0b57`. Native run49127619746: 13/13, actual gateway/session map and Chronicle, seven discovered locations, six first-visit records, round-trip 806m and Endurance7→9 at synthetic rate; previous V8 registry/SQLite 34+1 accepted separately. This is not the designated APK or full game. Clinic approach only, medical service not implemented. Batching reservation #108 7674966644; continue with latest released source, not this fixed checkpoint if superseded. Other ordinary-life rows below are historical v8.0 evidence, not a claim of latest runtime state. Keep no artwork, no age, no runtime AI and no competing build. Final editorial acceptance remains after all mechanics.

---

# CURRENT v8.0 — ordinary-life activity records (2026-12-12 AST)

Reservation #108 7659294818. Exact combined comparison 4594f6eb2780ff0e7ec2a971edca197c404b7bc1; scoped source/test head a17424cc7a635671dffd0cac457cc31d094eed95. Not the selected APK. Latest owner authority: docs/OWNER_DECISIONS.md dated 2026-12-12; docs/ABILITY_DESIGN_CURRENT.md at ef908feb8af0b2d59653741a7ec65b41d7b49518; latest #108. Age fields, old 10,000-core target, phone UI, artwork/placeholder and historical reference schedules are NOT current gameplay requirements. No new needs, HP recovery or wage rules inferred.

## Verified current ordinary-life state and decision

| Capability | Existing authority/path | Current assessment |
|---|---|---|
| Stationary wait / rest | tools/b2_wait.mjs 7caae00ac847ed8d62325219e7e2a5f0bfd8a90d, tools/m1a_demo_gateway.mjs | Actual 5s wait, 60s home wait, 300s home rest on review source; longer wait only at home, no needs reducer in rest row |
| Health | tools/h1_clock_binding_review.mjs | Health may advance with elapsed time when configured; no demonstrated rest-specific healing or new stamina meter |
| Work | tools/b2_economy_review.mjs 0f733905b8f11b8a982f71c71e89240d3cf88383 | Fixed work fixture; actual interruption pending W01–W07 at b0735772e92c77041c2bc9bd07bb260d4d4b7712 docs/qa/B2_EMPLOYMENT_REAPPLICATION_REVIEW.md |
| Item ownership | docs/qa/OWN_INVENTORY_CUSTODY_COMPLETION.md; tools/own_inventory_custody.mjs | Existing read-only ownership incl retained inert stone; use/equip/transfer not connected |
| Daily needs | docs/OWNER_DECISIONS.md older Q8 and separate player/NPC settings | Optional direction, exact current settings/rates/eligibility unresolved; do not fabricate a meter or claim approved numerical policy |
| Activity evidence | tools/b2_chronicle.mjs and mobile/ApprovedStatusPanel.js | Corrected on this review branch; old aggregate totals retained |

Current issue: development history calls all stationary waiting/rest "Waiting time" and hides actual elapsed work inside "Other action time". These are different player activities, important for future life simulation and progression. Existing Chronicle already validates the receipts and reconstructs elapsed time. Add rest_ms (subset of wait_ms) and work_elapsed_ms (subset of other_ms) in that projection only, and display explicit "Of which" labels. No additional saved counter, duplicate clock, skill gain, compensable-time claim or health effect. Historical totals and receipt schema unchanged. Do not add the subsets to total time. No new writer, UI controls, needs, canonical duration or wage rules.

## Evidence

Exact source/test a17424cc7a635671dffd0cac457cc31d094eed95; changed blobs 350cf540a28261e21fe6bad54bc4c55164e69982, 419ab8a8edc2775e945d2afd19e7975633d15a97, ece52673a965bfd37ba71c1a1edd64a89a76440d. Baseline 1/5 groups; corrected 5/5 groups, 30 executed assertion calls; exact readback 5/5. Actual Chronicle, rest validators, training, whisper, calendar, encounter/receipt contract and exact economy row classifier declarations executed in adapted V8 with synthetic receipt chains. Economy reducers not invoked; readFileSync/test/assert adapted. Actual rest 300s within 365s waiting+rest; actual committed work row elapsed 60s within 70s other; 85s total including 15s movement. No claim of paid work time. Invalid rest duration/effects/chain denied; empty, immutable and serialized reconstruction exercised. Native local Node22.16.0 available, git ls-remote failed DNS exit128 this cycle; saved native runner tools/check_b2_activity_breakdown.mjs NOT RUN in Node, no actual gateway/SQLite/React/Android. No APK, main, peer or real saves changed. Rollback omit three changed source/test paths plus this documentation section. Nonblocking adopt with compatible successor only, not standalone rebuild.

## Self-prompt v8.0 — useful daily-life progression

Start latest #108 and designated exact source, then owner precedence and this LOCAL_LIFE current section. Use existing domain QA notes, do not duplicate the master tracker. Finish playable actions rather than extend passive stats for their own sake. Do not confuse waiting, recovery, elapsed work, qualified work, ownership and equipment. Preserve receipt-derived truth, one clock/CAS, no art/age/runtime AI, one core per actor, Echo ban and design-first 50 distinct core target. Keep first APK lane protected. Next: after compatible gateway review, prove actual employment interruption/recovery and complete existing ordinary-life loop with meaningful actions; then define one useful item-use/equipment scenario using approved actual item identity, custody and effect (generic supply is not food, medicine or equipment; inert stone is not reusable power). Do not add new consumption/crafting/needs rules until current owner authority and peer policy resolved. Check true gameplay, persistence and native device. Reassess these notes when newer evidence contradicts them. Record exact changes/tests/limits/rollback, advance when accepted, do not re-audit unchanged.

---

# GODSEED — Local life and economic baseline

2026-11-26 | Delegated design increment. Reference initialization data for the twelve named adults, not a complete census or a runtime save. Names, location anchors, household arrangements, work windows, reserves and funding assumptions are reviewable design choices. No player balance, rent contract or family is assigned.

## Households

Each named adult has an independent accounting household and a private residence anchor for this first slice. A one-person accounting household does not assert that relatives or dependents do not exist; family composition remains open. No invented family relationships or shared ownership. All reference residences are rentals, subject to future tenure review. B2 remains character-dependent and is not assigned to an NPC. No detailed floor plans or area polygons.

| Household | NPC | Residence | Monthly rent CR | Initial clean cash CR |
|---|---|---|---:|---:|
| HH-0001 | NPC-0001 Mara Ellison | LOC-0015 Apartment B1 | 650 | 2600 |
| HH-0002 | NPC-0002 Tessa Marin | LOC-0016 Residential dwelling 01 | 720 | 3700 |
| HH-0003 | NPC-0003 Eli Mercer | LOC-0017 Residential dwelling 02 | 550 | 1200 |
| HH-0004 | NPC-0004 Dr. Leena Farrow | LOC-0018 Residential dwelling 03 | 900 | 7000 |
| HH-0005 | NPC-0005 Adrian Bell | LOC-0019 Residential dwelling 04 | 650 | 2800 |
| HH-0006 | NPC-0006 Jonas Reed | LOC-0020 Town dwelling 01 | 720 | 4300 |
| HH-0007 | NPC-0007 Nia Solis | LOC-0021 Town dwelling 02 | 600 | 1800 |
| HH-0008 | NPC-0008 Sera Hale | LOC-0022 Inland dwelling 01 | 680 | 3500 |
| HH-0009 | NPC-0009 Owen Voss | LOC-0023 Inland dwelling 02 | 750 | 4800 |
| HH-0010 | NPC-0010 Cal Rivas | LOC-0024 Waterfront dwelling 01 | 600 | 2300 |
| HH-0011 | NPC-0011 Iris Dane | LOC-0025 Waterfront dwelling 02 | 620 | 2500 |
| HH-0012 | NPC-0012 Noel Vega | LOC-0026 Residential dwelling 05 | 500 | 2400 |

Initial dirty cash is zero for these particular civilian seed accounts as a design assumption, not a rule based on occupation or alignment. Opening funds are explicit initial endowments, not earned transactions; provenance histories and exact banking mechanics remain pending. Total household cash: 38900 CR. These balances are private.

## Work windows and daily life

The following are reference agreed work windows on weekdays, not guaranteed attendance or fixed NPC behavior. Local clock, one unpaid break of the stated duration within the window; actual break timing is flexible. Weekend staffing is unassigned. Do not imply public opening hours from work windows.

| NPC | Workplace | Reference window | Break (h) | Weekly paid hours | Weekly gross CR |
|---|---|---|---:|---:|---:|
| NPC-0001 | LOC-0003 | 08:00–17:00, 5 weekdays | 1 | 40 | 720 |
| NPC-0002 | LOC-0008 | 08:00–17:00, 5 weekdays | 1 | 40 | 1000 |
| NPC-0003 | LOC-0008 | 09:00–16:00, 5 weekdays | 1 | 30 | 360 |
| NPC-0004 | LOC-0009 | 09:00–17:00, 5 weekdays | 1 | 35 | 1575 |
| NPC-0005 | LOC-0009 | 08:00–17:00, 5 weekdays | 1 | 40 | 800 |
| NPC-0006 | LOC-0010 | 08:00–17:00, 5 weekdays | 1 | 40 | 1000 |
| NPC-0007 | LOC-0010 | 08:00–17:00, 5 weekdays | 1 | 40 | 720 |
| NPC-0008 | LOC-0011 | 07:00–16:00, 5 weekdays | 1 | 40 | 960 |
| NPC-0009 | LOC-0011 | 07:00–16:00, 5 weekdays | 1 | 40 | 1000 |
| NPC-0010 | LOC-0013 | 06:00–15:00, 5 weekdays | 1 | 40 | 800 |
| NPC-0011 | LOC-0013 | 06:00–15:00, 5 weekdays | 1 | 40 | 720 |
| NPC-0012 | None | None | 0 | 0 | 0 |

NPCs plan around work, meals, rest, relationships, personal goals and travel; schedules can be revised or missed. Harbor work is conditional on weather/safety; no seafaring route is assumed. A workplace approach anchor is not universal private access. School/harbor residences connect to their public approach nodes, not through restricted interiors. No actor's initial clock/location or actual attendance is asserted. Noel can apply for work, study, or pursue other goals without automatic income. No transport departure is fabricated. Initial service availability requires actual staffing, resources and access.

## Organization financial reference

All values CR per representative week except opening reserve. Funding and nonpayroll costs are scenario inputs, not generated or promised transactions. Wage rates are unchanged from the prior roster; 35, 30 and 40 hour contracts are deliberate variants. Opening reserves equal four weeks of reference outflow, held as separate organization accounts with clean provenance assumed for these seed institutions.

| Organization | Payroll | Other outflow | Total outflow | External/local gross inflow scenario | Net scenario | Opening reserve |
|---|---:|---:|---:|---:|---:|---:|
| ORG-0001 Building management | 720 | 250 | 970 | 1100 | 130 | 3880 |
| ORG-0002 Grocery | 1360 | 3200 | 4560 | 5100 | 540 | 18240 |
| ORG-0003 Clinic | 2375 | 1500 | 3875 | 5100 | 1225 | 15500 |
| ORG-0004 Workshop | 1720 | 1200 | 2920 | 3300 | 380 | 11680 |
| ORG-0005 School | 1960 | 1200 | 3160 | 3400 | 240 | 12640 |
| ORG-0006 Harbor cooperative | 1520 | 1200 | 2720 | 3100 | 380 | 10880 |
| Total | 9655 | 8550 | 18205 | 21100 | 2895 | 72820 |

Building management: rent/management receipts and maintenance costs; grocery: retail sales and supplies; clinic: patient/institutional funding and medical costs; workshop: repair orders and parts; school: institutional funding and supplies; harbor: seafood/service sales and operating costs. Actual ownership, payer identities, taxes, funding contracts, inventory, rent allocations and supplier links remain open. Do not treat all household rent as management revenue. Some supply and customer flows depend on the wider economy, so this is an open-system viability scenario, not a closed or sustainable simulated economy. No hypothetical gross inflow is posted to a ledger until a funded counterparty or an explicitly modeled external boundary transaction exists. No unlimited outside payer. A shortfall may cause payables, reduced service, changed staffing or closure rather than invented funds.

## Household budget example

The previously approved 1,368 CR monthly expense example can be itemized as 650 rent, 320 food, 120 utilities, 60 transport, 60 healthcare, 58 household supplies and 100 contingency. The contingency is a budget provision, not a payment until spent. At 160 paid hours × 12 CR/h, gross 1,920 CR leaves 552 CR before deductions. Actual household rent varies above; monthly and weekly payroll scenarios use different reference periods, not a fixed four-week calendar month. No additional welfare or wage entitlement is implied.

## Transaction and simulation contract

Each transfer has a unique ID, fictional time, source, recipient, amount and provenance; debit and credit reconcile once. Opening reserves are explicitly seeded, not repeated income. Work creates an earned obligation only under the agreement and actual compensable work; settlement draws from funded accounts or leaves a payable. Purchases consume actual stock/services and money; obligations and settlement remain separate. Do not double-count projected revenue or expense as actual cash. All NPCs retain independent memory, private balances and evidence-based knowledge. No player or NPC can teleport or double-spend time. No automatic work completion, guaranteed vacancy or forced NPC encounter.

Design checks executed: uniqueCoordinates=PASS, uniqueIDs=PASS, uniqueHouseholds=PASS, allNPCsAssigned=PASS, existingEndpoints=PASS, routeDistances=PASS, islandBounds=PASS, noB2Assignment=PASS, hours=PASS, fundedReferencePayroll=PASS, monthlyExample=PASS. These are authored-record checks, not runtime tests. The next increment is to define a shared fictional-time/activity resolver and validate interruption, concurrent actor time budgets and ledger conservation before adding real gameplay. Population expansion, housing details, exact supplier funding, actual inventories and calendar/time policy remain pending.

## Shared clock extension — 2026-11-26

See [TIME_AND_ACTIVITY.md](TIME_AND_ACTIVITY.md). Reading and choice review pause world time. Concurrent NPC activities, work interruptions and economic settlements share the resolved fictional timeline. Exact calendar and duration formulas remain pending.
