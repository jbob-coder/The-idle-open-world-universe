# GS-NARR-001 — Authored lobby scene candidate v2

Status: PARTIAL — implementation candidate; not enabled in the APK.

Base: #247 `8a85d21b35a32fbf9fafa2b255b96cc13e626794`. Candidate PR [#255](https://github.com/jbob-coder/The-idle-open-world-universe/pull/255), reservation #108 comment 7332954420. Source/tests `cbd6a4f32ca450b4cb603930d1cfc302d60a095a`.

## Scope

Existing B2 clock-mode gateway already implements LOOK, GREET, GREET_AGAIN, TALK, ASK_NAME, ASK_CONTACT. The candidate adds 16 authored passages (one observed presence, five actions with three outcomes each) to a separate presentation module. It reads only scoped, already validated v1 receipt segments in offline/editorial preview. Explicit matching of observed evidence, reply source and exact approved reply text, actor/world/epoch, choice revision, stationary activity and absence of material effects prevents a mismatched passage. No model, network call, new actor decisions or unapproved canon. No age, health or awakening changes.

The underlying gateway still decides availability and resolves NPC behavior. V1 source and receipt bytes remain unchanged. Ordinary gameplay continues using v1. Do not substitute the candidate for v1 in a persisted session or infer that all 16 branches are reachable in the current bounded fixture. Synthetic tests cover the authored outcome shapes; actual gateway integration covers the observed subset. Short passages are deliberate where the existing facts do not support a fuller scene.

## Integration gate

1. Obtain independent 01/04 review of the authored passages, evidence matching, and the current-head tests.
2. Establish a versioned presentation binding for newly committed receipts, with stable variant identity. Keep old receipt versions mapped to their exact old renderer. Do not retrospectively render an existing v1 history with v2.
3. Define a reviewed migration/compatibility policy for new and old saves; do not add a second source of world authority or modify committed receipts to change prose.
4. After review, integrate into the existing session renderer and appropriate native suite; test exact retry, reopen, backward compatibility, no hidden information, and physical reading flow. The candidate returns null for unsupported evidence; the eventual dispatcher must preserve the existing safe scoped fallback.
5. Extend authored scenes only as real, reviewed outcome contracts become available. The meteorite story premise, impact chronology and acquisition policy are not established by this work.

## Verification

Focused native run [46796174479](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/46796174479) uses Node 22, exact test/source blobs and unchanged v1 regression suite. **Verified result:** Node v22.23.5, job 143170701348 completed SUCCESS: 10/10 tests passed, zero failures or skips, including all three new groups and seven unchanged v1 tests (9.46 s suite). Actual gateway covered observation, refusal, consent, name and contact, unchanged live v1 story replay. All 16 authored variants and 24 malformed/null inputs checked by fixtures. No claim all branches occur in this fixture. No APK or full native suite triggered by this candidate. Independent review remains pending.
