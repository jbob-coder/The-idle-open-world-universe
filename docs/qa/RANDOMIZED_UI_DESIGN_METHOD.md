# GODSEED — Randomized interface exploration protocol
Owner session: December 10, 2026 (Puerto Rico). Design research only; no production gameplay approval.

## Meaning of "randomize again"
Generate a genuinely independent design candidate, not a cosmetic revision of the latest candidate. Preserve previous prototypes and their evaluations. Randomization is a design search method, not a runtime game feature. Do not ask the owner to choose a direction before producing the next sample. "Toss it" rejects that candidate as the main direction; retain only its record and useful lessons. "Criticize" requires an independent review, not agreement or sales language.

## Fixed constraints
- Text-driven life RPG; no runtime AI. Do not introduce spatial movement, new engine architecture, or changed gameplay rules merely to justify a layout experiment. Such proposals can be isolated and clearly marked, not silently integrated.
- Artwork remains OFF until the owner personally restores or explicitly authorizes it. Preserve original files. Use monochrome text, outlines and functional geometry only.
- Narrative is the content: large readable type, minimal wasted vertical space, no decorative separators, no oversized button chrome, no redundant prompts such as "What do you do?".
- Keep touch targets usable (48dp provisional target), support font scaling and wrapping; compact visuals must not mean overlapping hit areas.
- Preserve authoritative state, receipt, action validation, persistence, recovery and existing agent work. Prototype data is not game canon.

## Repeatable loop
1. Record the hypothesis and what is different from prior candidates. Vary information topology, interaction grammar, navigation, time presentation or reading flow; not merely colors or button positions. Pick a distinct combination, then reason about why it might work.
2. Make a small interactive sample using the same reference scenarios (B2, hallway, street; routine rest, inspection, travel, social interaction). Use a real state transition in the sample: action -> outcome -> available actions and time. Keep prior samples immutable. Do not force a new APK per idea.
3. Have the owner experience the sample. If asked to randomize again, produce a new candidate, not a refinement. If asked to revise, revise the named candidate separately.
4. Criticize as if played for two hours. Walk through 10, 50 and 100 committed actions, including repeated routines, crowded places, long passages, errors, rapid taps, interruptions and back navigation. Count taps, extra decisions, scrolls and repeated text searches. Distinguish estimated walkthrough from measured playtest. One two-stage object action costs two taps; 100 such actions cost 200 taps before scrolling or cancellation. Do not generalize that number to all actions.
5. Check discoverability, stable touch locations, text readability, accessibility, long-list behavior, choice relevance, consequences, and return to the current state. Measure on actual Android before adoption; record device, source, scenario, evidence and defects.
6. Mark candidate exploratory / promising / rejected / secondary-only / approved (owner decision). Save evidence and reasons. Extract useful pieces without reintroducing rejected interaction models. Never merge or restore artwork on the strength of a sketch.

## Session candidate ledger
| Candidate | Owner signal / assessment | Lesson |
|---|---|---|
| Vertical RPG dashboard and compact revision | Owner criticized small text, whitespace, dividers, big controls and redundant headings | Reading density must drive layout |
| Geometric side view | Rejected | Geometry alone does not solve interaction |
| Landscape split story/actions | Rejected | Separation alone does not improve the experience |
| Interactive page with direct underlined commands | Owner: not bad; critique requested | Preserve promising full-width narrative/direct actions; discoverability and target size need testing |
| Command categories then target | Owner said randomize, not change previous | Do not overwrite candidates; extra tap costs matter |
| Living timeline | Owner: toss it | Avoid accumulation as the default interface |
| Narrative terminal | Rejected | Mobile keyboard friction |
| Object links embedded in narrative | Critique requested; assistant recommends secondary-only, not owner-approved | Discovery and investigation may benefit; repeated searches, moving targets and two taps per action make routine play tiring |

## Agent prompt
When the owner says "randomize again", invent a materially different interface candidate, using the fixed constraints above. Produce a working small sample with explicit simulated state and time, not a generic sketch, not another version of the last candidate. Compare novelty against the ledger before output. Preserve candidates and their rejection reasons. When asked to criticize, stress-test the idea against realistic long sessions and state what fails, what is worth retaining, and what evidence is missing. Keep all artwork off. Do not change the integrated runtime or dispatch a build without separate implementation scope. Design for the player, not the visual novelty of the sample.

## Exit criteria
Stop exploring a candidate when it fails basic long-session usability or the owner rejects it. Proceed to scoped implementation only when a candidate is selected and its integration and acceptance plan is documented. No prototype in this session is an Android-verified implementation. Do not confuse design novelty with improvement.
