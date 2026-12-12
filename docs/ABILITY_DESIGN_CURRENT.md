# GODSEED — Current ability design and admission gate
Date: 2026-12-12 AST. Status: current owner direction + engineering proposals; no new ability implementation approved. See machine-readable [register](../data/abilities/ability_design_register_v01.json). Historical pilot catalog and mastery calibration remain immutable for old review pins; they are not a current design shortlist.

## Owner correction
Echo Census (AB-00002) is eliminated and banned. No acquisition, ability definition in a new active catalog, practice, NPC allocation, technique, alias, reskin or implementation/adoption of the same self-emitted sound-return distance/boundary-estimation mechanic. Ordinary hearing and narrative observations are unaffected. Keep the old ID permanently reserved; no recycling. Preserve original history and existing saves, not old feature work as a future backlog. Previous v7.1–v7.4 adoption instructions are superseded. Owner correction relayed in #108 comment 7658945358. Final 50 executable distinct core abilities remains the previously confirmed release target; it is not authorization to invent filler or force all 50 into the first internal APK.

## Design criticism
The old approach rewarded implementation complexity and tests rather than enjoyable decisions. Echo required authored acoustic geometry, state, snapshots, mastery, receipt and narrative work but primarily offered distance estimates. The feature was not worth its cost. A passed mathematical test is not player value. Do not create another acoustic provider or hidden measurement subsystem. Contact Bias is only retained in the current first-playtest compatibility lane; it needs the same review for its final roster status. Thermal Relay is held: conserved two-object energy accounting is not yet worth implementation without repeated compelling uses. Existing code is review history, not approval. Do not break historical saves or current first-APK validation to remove an unadmitted ability.

## Gate before design is accepted
Proposed evaluation weights (0–5 qualitative scores only after a paper-play scenario): fun/agency 25%, practical use 25%, text fit 20%, simplicity 15%, progression 10%, counterplay 5%. A hard-gate failure overrides any score. Require at least two consequential gameplay applications (or a compelling tactical specialist with multiple decisions), clear text feedback, distinct core mechanic, credible limits, reusable existing effect/state contracts, and a short paper-play scenario that is enjoyable without graphics or arbitrary repetition. Score 75/100 or higher as a proposed review threshold, never a guarantee of fun; first review shortlist only, no automatic approval. Reject cosmetic variants, minor numeric buffs without choices, hidden omniscience, unbounded reality/time manipulation, or a new subsystem solely to support one low-value core. Do not use runtime AI, art, extra core, new speculative resource meter, age/chance/preselection. Follow actual world/actor eligibility and fictional time. The same ability may have multiple techniques; do not count push and pull, variants or levels as additional cores.

## Proposed first review roster
These are design candidates, not approved powers, canonical world allocations or implemented content. Candidate IDs D01–D12 are not permanent AB IDs. First review order prioritizes visible player consequences and reuse, not arbitrary novelty. Do not assign final ID, numerical balance, rarity or acquisition location until design review.

| Candidate | Player-facing action | Main existing system | Cost / decision |
|---|---|---|---|
| Vector Pulse (D01) | Apply a brief directed force to a reachable target; push and pull are techniques of one core. | target eligibility | medium; first review |
| Ironhide (D02) | Temporarily harden the user's exterior to reduce qualifying physical damage. | existing health/injury | low; first review |
| Burst Step (D03) | Short controlled acceleration along an accessible path; no teleportation. | existing travel | medium; first review |
| Tetherbind (D04) | Constrain movement between two valid anchors using a temporary energy tether. | target/anchor eligibility | medium; first review |
| Mend (D05) | Accelerate the user's existing biological recovery, not direct resurrection or guaranteed instant repair. | existing health/injury recovery | low; first review |
| Matter Stitch (D06) | Restore integrity of damaged nonliving objects through contact. | object integrity | medium; first review |
| Burden Shift (D07) | Temporarily alter effective weight of one touched nonliving object. | object weight | medium; later review |
| Ward Plane (D08) | Create a temporary bounded defensive plane protecting a chosen direction or nearby valid subject. | combat target and direction | medium; later review |
| Charge Relay (D09) | Transfer a bounded electrical charge to or from compatible devices. | device energy state | high; later review |
| Veilskin (D10) | Reduce visual conspicuousness under eligible conditions; not literal removal from NPC awareness. | NPC perception | high; later review |
| Impact Reserve (D11) | Store a bounded portion of actual incoming mechanical impact and release it later as a force effect. | combat impact accounting | high; later review |
| Frost Touch (D12) | Remove bounded heat from a compatible touched object with an accounted sink. | thermal targets and energy sink | high; later review |

## Paper-play examples (illustrative, not canon)
1. Vector Pulse: a loose obstacle obstructs a route; try to push it aside, seek help, or take another route. Later, an opponent approaches: attempt displacement, attack normally, or withdraw. A heavy/resisting target can defeat the effect; no action grants an automatic reward.
2. Ironhide: a dangerous opponent telegraphs a strike; harden for that exchange or attack first. At a hazardous work task, use protection or postpone. Damage type, duration and time matter; armor does not heal.
3. Burst Step: an appointment approaches; take a valid short route quickly, walk normally or abandon the appointment. In combat, close or retreat only if the current route is feasible; no teleport.
4. Tetherbind: a fleeing opponent or unstable object gives a choice to secure a valid anchor, attack/assist normally or release the tether. Resistance or a lost anchor defeats the action.
5. Mend: injured after an encounter, choose safe recovery, seek treatment, or continue with consequences. It uses existing injury/recovery rules; no resurrection or indefinite health farming.
6. Matter Stitch: a repair task or broken object is actually available. Fix it, buy/replace it, or leave it alone. A completed task may earn its existing authorized payment; touching an object never generates money automatically.

## Delivery sequence
Paper-play first six and identify actual dependencies on current integrated game; rank only after evaluating the scenario. Reject or revise weak candidates before writing code. Select 1–2 strong cores with distinct mechanics; implement vertical slice through existing acquisition, ability status, meaningful use, limits, mastery, typed receipts, scoped prose, exact retry/reopen, actual native acceptance. Reuse shared effect primitives (damage mitigation, timed condition, movement, recovery, object integrity, bounded force), not one engine per power. Only expand after these show useful choices. Later candidates require existing general systems; defer if no present use. Build 50 via reviewed batches (e.g. 6, then 10–15, then remaining), never pad counts. Keep first functional Android playtest separate from full release target, no competing APK lane.

## Current dependencies and historical data
- Current owner directions: [OWNER_DECISIONS.md](OWNER_DECISIONS.md), [GAMEPLAY.md](GAMEPLAY.md), master #297, coordination #108.
- Historical pinned pilot data: `pilot_owner_rules_v03.review.json` and `pilot_mastery_calibration_v01.review.json` are unchanged to preserve compatibility; AB-00002 there is banned, not a candidate or allowed admission. Any new catalog or future runtime admission must exclude the banned ID/mechanism; do not edit legacy pinned definitions in place.
- Prior Echo review commit 4aab89387e74611be584a62a9b95f779070e71e1 remains historical evidence only; no cherry-pick/adoption. Thermal review artifacts remain inactive.
- The first APK integrator must confirm no Echo feature adoption in selected runtime. No new gameplay code, native test, build, real save or active release branch change authorized by this design plan.


## v7.6 — First-six design decisions and current gameplay dependencies (2026-12-12 AST)
The six proposed scenarios were reviewed as paper-play against actual M3/H1, B2 travel and economy source at combined review 4594f6eb. These are engineering estimates, not player-tested fun; a high score cannot pass an unresolved hard gate. No candidate is approved for implementation yet.

| Candidate | Proposed score | Decision | Reason / dependency |
|---|---:|---|---|
| Ironhide | 82/100 | priority design review | Current M3 guard avoids all damage and exchange costs 2 HP and can injure. A mere harden action duplicates guard. Review a timed armored strike with limited opportunity, immobility or other real tradeoff; no automatic invulnerability. Requires reviewed M3 attack resolution and H1 outcome mapping. |
| Vector Pulse | 78/100 | hold shared position | Push/pull creates decisions only when range or displacement changes the encounter. Existing M3 has no position field; current route and job do not have movable obstacle authority. Use simple shared range bands and an actual target before code; avoid force physics. |
| Matter Stitch | 77/100 | hold object integrity | Potentially useful repair choices and legitimate employment, but current shop records only quantity and work settles elapsed qualifying time. Requires shared object condition/repair task resolution, not a special repair economy. |
| Mend | 71/100 | revise recovery tradeoff | Existing H1 natural recovery already restores HP and resolves injuries with eligible elapsed time. Faster healing without deadlines or meaningful opportunity cost is a passive convenience. Review once actual danger, time constraints and treatment alternatives exist. |
| Burst Step | 69/100 | hold movement value | Current fixed 1 m/s short building routes and M3 without range make speed low-value; appointments are not connected. Require consequential timed travel or range choices, same duration/rate in preparation, staging and replay; no teleportation. |
| Tetherbind | 62/100 | reject current concept | The proposed restraint overlaps displacement tactics and needs new anchors, tension, expiry and resistance state. Do not implement the current form; reconsider only a clearly different compelling restraint mechanic after shared movement/target systems exist. Not an owner ban. |

**Priority design:** Ironhide only. Paper-play the contrast between (a) ordinary guard, which already avoids damage without dealing it, (b) ordinary exchange, which trades own HP/injury for partner damage, and (c) a limited armored attack opportunity that mitigates qualifying damage while retaining an actual offensive effect but has a real timing/mobility limitation. In a two-exchange practice bout, an always-available armored attack is a strictly better button; reject that design. Require two meaningful threats/choices, concrete authored eligibility, a finite fictional-time window/cooldown rather than a new meter, no immunity or automatic injury negation, same H1 writer and receipt. Numerical loss values for a new ability are not canon. Before implementation review the actual M3 attack resolution and paper scenario with affected combat/world reviewers. Do not create a new separate health engine. Vector Pulse and Matter Stitch are attractive but fail current dependency gate; do not build force or object physics merely for them. Tetherbind current concept rejected (not permanently banned). Mend/Burst Step held until real opportunity costs exist.

**Contact Bias:** independent actual M3/H1 counterfactual 22/22 on e5e644b5, absent/acquired/mastered metadata gives identical encounter choices and outcomes; current movement/economy do not consume contact effect. Retain only for first playtest continuity. No further isolated training investment. Thermal held. Echo banned. First-playtest active input correction 6ce17971 uses Contact Bias-only derived immutable input files and exact new pins; historical pinned schema/version labels are compatibility labels, not approval of old 10000-core metadata. Current register and owner decisions control. Design proposals do not delay the designated first APK lane.


## v7.7 — Ironhide paper-play decision and ordinary combat prerequisite (2026-12-12 AST)
Actual M3/H1/calendar stages executed against exact combined 4594f6eb source, five disposable paths from HP 10/10. Entry + two 5s exchanges: guard/guard = own10, partner10, zero injuries; guard/exchange and exchange/guard = own8, partner9, one injury; exchange/exchange = own6, partner8, two injuries; enter/withdraw = both10, zero injuries, 10s elapsed. Actual scoped domain executions, not Clock/native/Android. Current M3 has fixed incoming damage and no threat differentiation or positions. Unlimited armored attack dominates ordinary exchange; timed armor in the symmetric scenario still gives no meaningful timing choice.

Paper-only experiment: G guard (zero modeled harm/no strike), A ordinary strike (full incoming loss), I armored strike (qualifying physical threat only, illustrative ceil(loss/2), one strike; unavailable next 5s window). Model uses provisional values; 10s cooldown and 5s windows are not approved balance. No injuries, victory, actual enemy decision or world simulation modeled. Evaluate full offense under chosen HP-loss budget, not universal player utility.

| Scenario | Normal minimum loss for all strikes | Unlimited armor minimum loss | Timed armor best sequence and loss |
|---|---:|---:|---|
| P01 two identical 2 HP threats | 4 | 2 | A I or I A, 3 |
| P02 light 2, heavy 4, opening 0 | 6 | 3 | A I A, 4 |
| P03 heavy 4, light 2, opening 0 | 6 | 3 | I A A, 4 |
| P04 opening 0, bypass 3, physical 4 | 7 | 5 | A A I, 5 |

Enumerated 137 action sequences across three rulesets and four scenarios (not runtime test count). P02/P03 reverse the only feasible full-offense timing under 4 HP budget. P01 offers identical timing; P04 denies armor against bypass. Guard and withdrawal remain safety options. No human enjoyment evidence; this establishes a design dependency.

**Decision:** HOLD Ironhide in current fixed sparring. First build one meaningful ordinary encounter with a small authored set of distinguishable attack/opening intents and shared threat resolution. No full physics, range, energy or AI subsystem. The ordinary encounter must be worth playing unawakened. After affected design review, reuse Clock/CAS, H1 damage writer, scoped observation/receipt; define private intent, actor-visible cue, eligible action, committed outcome and next intent. Stable intent identity and versioned receipt; derive duration/effect from authoritative facts, consent/access, stale/retry/reopen, guard/withdraw. No new visible combat stat. Unsupported damage type fails closed on protection. Armor concept is short timed physical mitigation on an eligible strike, not immunity or automatic injury erasure. Use committed fictional time for recovery, never wall-clock or encounter-reset exploit. No extra meter, ability ID or numerical balance yet. Exact inputs/results and acceptance in register ironhidePaperReview.

**Next:** affected combat/world/narrative review, then one ordinary nonpowered encounter vertical slice on existing Clock and actual gateway/SQLite verification. Re-review Ironhide only after baseline useful; no isolated power helper. Preserve first-APK optimized fixture and historical receipts; do not delay first APK. Contact Bias compatibility only, Thermal held, Echo banned. 50 executable full-release target unchanged.


## v7.8 — Ordinary combat implementation candidate
See [current encounter review and evidence](qa/M3_AUTHORED_ENCOUNTER_REVIEW.md). Actual opt-in ordinary tactical review source dc4d218de03020334ec58dfc759f63876343405e introduces three distinguishable authored threat windows (quick/heavy/opening) and real H1 outcomes, shared Clock row/version dispatch and actor-visible narrative/Chronicle/CombatContext. Same strike/guard/strike sequence ends 9 vs 7 HP depending on authored order, opponent 8 both; actual stage and shared reader checks passed. No hostile NPC AI, production balance, native gateway/SQLite or human playtest evidence. This is a reversible concrete candidate prepared before final affected concurrence, not runtime admission. Existing native config remains old. Ironhide HOLD until ordinary candidate review, exact compatible native/gateway/SQLite acceptance and meaningful player experience. No new core approved. Preserve first APK, one writer, no new meter/stat, text-only, no runtime AI, Echo banned, 50 executable full-release target. 
