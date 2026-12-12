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
