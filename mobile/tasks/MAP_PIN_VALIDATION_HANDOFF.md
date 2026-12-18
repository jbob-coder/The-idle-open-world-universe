# GS-MAP-002 — Pin placement validation increment

Status: isolated candidate implemented; independent review and runtime integration pending.
Base: 55c837c291dd26d195787274e6208ca3828efc8c. Source: mobile/map_event_pin.mjs (83217e21ca8126098a9403f03a9baeff58c8cb7c). Tests: mobile/check_map_event_pin.mjs (38a93964adfd65d8c1ae0eb48cbc25f4726e3c67).

The pure projection function takes a certified metric map revision, an authoritative event, fictional time, and upstream player-visible event IDs. Road events use a segment index and fraction to derive their coordinate; polygon events must lie in the target and on the correct surface. Unknown or ambiguous geometry, stale revision, invalid targets, private or inactive events produce no pin. The function never changes the map, event, clock, or save. Multiple event IDs remain distinct; aggregation/rendering is not implemented.

Evidence: 20/20 controlled JavaScript isolate fixture assertions executed against the exact function and test body before committing, including roadblock on water, forged off-road coordinate, shoreline ambiguity, building fire outside footprint, maritime incident, visibility, expiry, duplicate target, old revision and immutability. Both source files verified by exact GitHub readback. Native Node command `node --test mobile/check_map_event_pin.mjs`, full core suite, Android bundle/APK and A54 tests NOT RUN.

Limitations: geometry certification and scoped visibility are trusted upstream contracts, not proved by this module; simple polygon containment does not independently validate full topology. The approved image registration has no metric calibration, road traces or certified land/water polygons; it cannot be activated by this code. Conservative rules reject all road pins on water, including bridges until explicit deck/elevation geometry and review are available. Event types and land-only rift/mission defaults are provisional, not complete gameplay rules. No UI, runtime catalog, real event authority, save or APK modified.

Next: domain 01/04 review; trace actual image geometry with stable IDs and scale, validate coverage/topology, specify elevated transport and event-specific surfaces, wire authoritative scoped event projection and native pins only after review. Preserve prior map data until migration is safe. Interior blueprints remain deferred.
