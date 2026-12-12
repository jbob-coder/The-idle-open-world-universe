# M3 navigation — encounter and recovery

#297 remains the milestone authority; #108 is the reservation channel; #316 continuity is the master locator. This folder only points to M3 implementation and evidence.

| Capability | Source / status |
|---|---|
| H1 Health, injuries and natural recovery | tools/h1_health_review.mjs, data/health/h1_synthetic_policy.review.json; exact peer f18b5a29, see [H1 evidence](../../../qa/M3_H1_HEALTH_REVIEW.md) |
| Authored encounter decisions | tools/m3_encounter_review.mjs, data/combat/m3_sparring_fixture.review.json; see [M3 encounter decision and test receipt](../../../qa/M3_AUTHORED_ENCOUNTER_REVIEW.md) |
| Native runner | tools/check_m3_encounter_review.mjs |
| Actual gateway adoption | H1 editors 7608212483 / 7608223840; encounter row integration pending |
| Persistent Android gameplay | Not accepted; one Clock CAS, exact replay, native/SQLite/Android gate still required |

Avoid creating further Health or encounter variants. Adopt these exact compatible pieces or a stronger tested successor and record why. Finish playable loop before minor polish.

## Integrated successor v4.7

[Gateway adoption and decision record](../../../qa/M3_ENCOUNTER_GATEWAY_ADOPTION.md). Existing M1/M2/H1 convergence 25dae5171 plus released M3 encounter. Native runner `node --test tools/check_m3_encounter_gateway_review.mjs`; do not infer Android acceptance from review-stage tests.

Selected stronger peer foundation: 4b9b82ab actual combined memory-CAS scenario, with separate M3 extension. Current exact commit must pass combined native and Android gates. See adoption note; earlier H1 variants remain historical.

## Native skeleton admission dependency (v4.9)

[Exact-pinned feature configuration and portable acquisition](../../../qa/NATIVE_SKELETON_FEATURE_CONFIGURATION.md). Peer forwarding reservation 7647536520 owns actual host integration; use the factory rather than duplicating configuration. No new artwork, production activation, 50-core or APK claim. Native runner: `node --test mobile/check_skeleton_feature_review.mjs`.
