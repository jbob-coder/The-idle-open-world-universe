# AB-TRAIN-06 — first authored ability training interaction

Status: inactive proposal for 01/02/03/04 review. Not a new scene in the live world, approved content, or executable row. Existing M0/M1 and D5 gates remain. Reuse one Clock transaction; no second host.

## Source pins and scope

- Existing #291 15335418435f9ea04ed11d2eebeb831974beb658: tools/b2_training.mjs blob 7672c57c9a519a27e34857667fa6f16998fe1b90, actual one-minute ordinary practice at LOC-0001 Apartment B2 when not in transit and Clock enabled. TRAIN_BALANCE / TRAIN_CONTROL are not ability practice and must retain historical semantics.
- #307 pilot catalog 3b21da26985707e284441ca394f5f8b7b0904dfd, mastery policy ff99ff77703f577031f61bd735cb1f78329ce9e9, effect review 384e55cb720d7e9bbcc50cc5ad710a9f88f8fa5d; all inactive. Existing #308 8aac31a5 day adapter cec836239c7d74a2ee75a119387a02b94551511b and integration decision packet 5945f56aafa370947274b9bb22cd38e598d7643b. Owner rules 456ac47212ba3ec22746af67977e8f682fc3dbd7.

## Proposed row and actual admission prerequisites

Reservation TRAIN_CONTACT_BIAS (illustrative row ID). Label: "Practise Grip Bias for one minute." Location candidate is existing Apartment B2, only if the world/scene authority establishes an available, safe, stable solid contact target with an actual controllable contact patch and normal load. No new item, location, canonical fragment scene or target ID is established here. Root AB-00001-N01 must already be acquired and available. Actor must not be travelling; check limb function, access, target custody, direction, elapsed interval and actual contact continuously. Reject unsupported facts or ineligible prepared action before time/effect commit. No client-supplied evidence, arbitrary geometry, target override or force creation.

One minute is a proposed authored activity window, aligned with existing ordinary training duration but separate semantics. Six 10-second drill segments: up to five seconds of maintained meaningful effect testing and five seconds release/reposition/observe. At most 30 seconds of credited use; no reward simply because time passed or a button was pressed. Distinct meaningful evidence is required per credited segment, with actual elapsed, direction, target and effect boundary. Repetitive unmeaningful attempts may earn zero. Interruptions record actual committed duration and only justified completed qualifying intervals; do not claim the entire drill finished. No automatic recovery, stamina, normal-attribute XP, passive unlock, damage, movement or material alteration. Stop modifier when contact ends. No permanent change to target coefficient.

## Original authored text candidates (not active narrative)

Preview: "Test the change in grip against a suitable solid surface, releasing your contact between attempts."

Completed with observed modifier and meaningful practice: "You establish contact, then work through a series of short holds. Each time you release the surface, the change ends. Comparing the holds gives you a clearer sense of how the ability behaves under pressure."

Completed with meaningful partial evidence: "Several attempts end before you can hold the change steady. You compare what you managed to observe, including the moments when your control failed."

Resolved no qualifying evidence: "You stop the exercise without establishing a useful result. There is nothing from these attempts that you can reliably build on."

Interrupted after some qualifying evidence: "The exercise ends early. You release contact and keep what you learned from the attempts you actually completed."

Each text is eligible only if its typed committed effect/observation/qualifying evidence matches. No numerical mastery or rank increase invented in prose. No rejection receipt rendered as completed action; versioned renderer must distinguish definitive rejection from committed interruption. Automatic unlocked technique notification comes only from actual newly unlocked IDs, no extra learning action. Agent 04 must review wording and version binding.

## Mastery and receipt integration

Reuse #308 day slicing and existing #291 prepared command identity, actual clock stage, scoped receipt validator, deterministic history audit and CAS. Credit only authoritative qualified half-open intervals, validate the technique was available at action/interval start; keep one technique fixed for this authored drill. All pulses belong to one committed action; never allow a duplicate command or split segment to count twice. At current provisional rates, 20 fully qualifying one-minute drills (10 effective minutes) unlock branch; 60 drills (30 effective minutes, all root) unlock E+ upgrade; F cannot unlock upgrade. These are idealized lower bounds with no failed or unmeaningful repetition, not expected play pacing. At 5s isolated actions the branch needs 120 separate actions, so group drills rather than demand repeated taps. Actual rate and cadence need playtest calibration. Replay exact allocations and compare authoritative history to saved state; no aggregate-only acceptance.

Test on one reviewed host: awakening, eligible drill, interrupted drill, no evidence, duplicate exact retry, stale command, invalid surface/foreign actor/locked technique, day rollover, automatic visible unlock, normal SQLite close/reopen and strict old receipt compatibility. No new store. No actual ability runtime or scene executed by this packet.


## AB-FAILURE-12 — meaningful unsuccessful attempts (review addendum)

Supersedes the earlier candidate's limitation that all practice evidence requires a sustained modifier. Source: owner-authorized mastery through ordinary life, 456ac47212ba3ec22746af67977e8f682fc3dbd7. The existing staged adapter now accepts a separate typed failure observation, control_lost_before_modifier, only for a conscious attempt on an initially valid local contact, with actor, target and time bound to the existing staged action. No modifier or successful physical change is manufactured. Same six slots, at most five seconds per slot, same maximum 30 qualifying seconds, same credit rates and calendar. Meaningfulness remains a trusted observation, not a player flag or guaranteed reward. The host must still authenticate the actual contact and failed attempt. Reusing a command with no qualifying evidence remains a host ledger problem.

The internal stage now returns failedAttempts, qualifiedEffectMs and qualifiedFailedMs separately. These are not a public receipt format, and must not be published before the atomic commit. Existing outcome labels still work for sustained-only inputs. New completed_failed_observed / interrupted_failed_observed labels mean meaningful failed attempts with no meaningful sustained effect, not proof of actual mastery gain. Mixed observations can produce completed_partial. Even a qualifying attempt may receive zero mastery when the daily allowance is exhausted.

Proposed narrative replacements (04 review required; supersede conflicting candidate text above):
- completed_partial: "You finish the exercise. Some attempts provide useful observations, but the results are incomplete." Do not imply failed control unless the actual failure facts are present.
- completed_failed_observed: "You attempt the change in grip, but lose control before the effect takes hold. You have a result to compare with your next attempt." Do not claim a modifier.
- interrupted_observed: "The exercise ends early. You have the results of the attempts you made before stopping."
- interrupted_failed_observed: "The exercise ends early, before you establish a sustained change in grip."
- interrupted_no_qualifying_evidence: "The exercise ends early, without a useful observation to carry into your next attempt."

Only select prose when the actual committed observation facts support it. In particular, a failure-only qualifying result may coexist with other nonmeaningful sustained effects; do not select a passage that claims no sustained effect occurred anywhere in the drill when effects is nonempty. Separate gain/unlock notices require actual positive masteryDelta or newlyAvailable IDs, not an outcome label. For mixed meaningful/nonmeaningful events use the generic partial/interruption wording. These are review-only authoring proposals, not a renderer or registered receipt version.

Native isolated regression: old adapter with expanded tests 8/11 expected results, three failures; corrected 11/11 drill and 73/73 cumulative, zero failures/skips. Both code/test blobs verified against actual local Git hashes. Historical d50f40c0 remains pinned for #308's independently reserved durable fixture. Coordinate re-pin after review, not during the peer's test run.
