# GODSEED — N02: central mystery and revelation boundaries
2026-12-12 AST. Documentation only. Proposed author truth, NOT approved canon or implementation. N01 remains unchanged.
## 1. Authority and scope
Owner confirmed mystery as main narrative direction, ordinary local life first, freedom between authored developments, text-only presentation and incremental documentation. Read N01 and ten-chapter blueprint on this documentation branch, current main OWNER_DECISIONS.md (blob ff81735a1f5c6e0c1b652fcbc0a396122de0e77a), #325 (observed integration head 4e038d067dd33fe7998b5b8cd7ad79d77ff444ae), #297, WORLD.md, NARRATIVE_VARIATION.md and B2 introduction. Earlier age/preselected-power and 10,000-ability wording is historical; latest age-free, one-core and 50-core current delivery rules prevail. Existing acquisition contracts remain unchanged; no new mechanical cause, eligibility, power, event date or route is enacted here. Do not import another game's bridge, city or characters.
## 2. Recommended author-only hypothesis (H01)
The cosmic phenomenon was a single external disturbance that changed the conditions of the world. Its shockwave, fallen glowing material, and the appearance of rifts are proposed to be related manifestations of that disturbance, rather than independent coincidences. The origin of the disturbance and whether it was natural or intentional remain open. This is a proposed causal relationship for narrative review, not a new simulation rule. It does not imply that every meteorite opens a rift, all witnesses awaken, or every rift has a known class.
The initial local mystery is more concrete: why do independently observed local effects and available accounts disagree? Proposed local answer: multiple real manifestations of the same event occurred in different places and at different times, and people recorded only parts of them. Some interested actors may selectively withhold evidence for their own reasons. Do not declare a conspiracy, assign a culprit or falsify an account merely to make a twist work. The ten-chapter arc should establish the common connection, resolve a real local consequence, and leave the ultimate origin open for a subsequent arc.
Alternative H02: deliberate external intervention. It provides an immediate antagonist direction but risks forcing a global conflict before the local life and NPC foundations are ready. Alternative H03: unrelated phenomena exploited by opportunists. It permits a grounded social mystery but weakens the connection between established supernatural systems. Recommend H01 because it gives the initial arc a testable local question without pre-deciding the ultimate cosmology. No alternative is canon until owner review.
## 3. Separate four information layers
- Author truth: proposed cause, actual event dependencies, actual world consequences and source provenance. Store separately from player-facing prose; a public repository or offline client is not a secure secret store.
- World facts: only events and effects actually resolved by authoritative simulation; stable IDs, location/time, causal links and actual affected actors.
- NPC knowledge: what a specific NPC observed, learned, inferred or was told; refusal, uncertainty and honest mistakes are possible. Motives are not automatically known.
- Player knowledge: evidence actually observed or received, with source, confidence and corroboration. Never expose private truth via objective labels, menu, UI or narrator omniscience.
## 4. Reveal ladder (proposed, not chapter lock)
| Stage | Player-facing question | Evidence requirement | Boundary |
|---|---|---|---|
| R0 Ordinary life | What is happening around me? | Existing B2 opening, routine actions and actual contacts | No compulsory clue or supernatural event |
| R1 Disruption | What changed locally? | A real observable effect or credible authored report | No guaranteed eyewitness or awakening |
| R2 Correlation | Are the reports connected? | Independent sources with compatible observations or an authored substitute | Correlation does not establish ultimate cause |
| R3 Consequences | How does this affect people and choices? | Actual local consequence and a feasible player response | No forced combat, allegiance or ability |
| R4 Local resolution | What explains the local pattern? | Authored sufficient evidence and a committed consequential decision | Confirm only what the evidence supports; ultimate origin remains open |
Sources can include existing accessible town services, residents, coastal routes or public reports only when actual NPCs, schedules, geography and content permit. These are candidate channels, not new events or live capabilities. If a path is unavailable, use an authored alternative with comparable information, cost and consequences, never a magically revealed clue. Unrelated routine grinding cannot satisfy discovery conditions. If the player ignores the mystery, ordinary life continues and world events resolve under their own prerequisites; missed opportunities remain missed unless a valid later route exists.
```mermaid
flowchart TD
 W[Authored world event and actual effects] --> O[Observation or sourced testimony]
 O --> K[Player knowledge and uncertainty]
 K --> C{Evidence supports a local conclusion?}
 C -->|No| F[Free roam or seek an available source]
 F --> O
 C -->|Yes| D[Feasible decision and committed consequence]
 D --> R[Local resolution and next open question]
 W --> N[NPC knowledge and independent goals]
 N --> O
```
## 5. Proposed evidence contract for later implementation
Stable evidence ID; event/source reference; actual location and fictional time; observer or speaker; observation versus testimony versus inference; fact/claim payload; visibility prerequisites; optional corroboration IDs; confidence category; contradictory claims; acquisition outcome receipt; persistence and nonrepeatable discovery semantics. Avoid arbitrary confidence percentages and do not treat two copies of the same source as independent. No new engine schema is authorized by this design.
## 6. Review and acceptance gates (not executed runtime tests)
A01: mundane play continues without any story acceptance. A02: a character without a core ability can reach local resolution via feasible alternatives. A03: a missed source cannot give an impossible interaction; a valid authored substitute can supply equivalent necessary facts. A04: NPC testimony cannot reveal information outside that NPC's knowledge. A05: contradictory reports remain distinct; player UI does not expose author truth. A06: duplicate acquisition does not duplicate rewards, world events or chapter transitions. A07: only committed action outcomes and actual event resolution update knowledge/time; reading and menu navigation do not. A08: reload preserves source provenance, prior conclusions and world history. A09: existing acquisition rules, one-core limit, age-free policy, artwork lock, no runtime AI/audio, and shared UI remain untouched. A10: local arc gives a meaningful answer and consequence without requiring a global origin reveal.
## 7. Handoff
N02 is a bounded proposal. No NPC names, faction, exact event timetable, rift mechanism, chapter prose, dialogue, UI or runtime changes. H01 and the local answer require owner approval; ultimate origin intentionally unresolved, not an excuse for contradictory clues. N03 next: inspect existing local NPC roster, relationships and actual roles, then propose which can carry meaningful ordinary-life and mystery consequences. Do not treat suggested roles as new NPC canon. Preserve N01 and prior blueprint; reconcile with designated integration owner through #325; no merge, build, APK or CI dispatch.
