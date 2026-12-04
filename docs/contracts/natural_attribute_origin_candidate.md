# D3/D5 — age-free natural attribute origin (review candidate)

Not approved for activation. This supplements #303's nonzero Balance origin, #302's inactive roster and the #291 status projection. It does not resolve any of the 264 roster unknowns or generate a player baseline.

## Authority and taxonomy

Owner #249 (456ac47212ba3ec22746af67977e8f682fc3dbd7) removes age data and retains natural 0–20, individual variation, separate effective/superhuman values, HP and field mastery. Eight is a reference, not a default. Candidate stable IDs derive from the 28 physical, mental and social labels in #291's initial_human_attributes.mjs (ca0ac719cb0e5482c4cee817a5fddbde1a195001). Do not call the historical age-based generator. Combat-derived attributes and ability-specific limits require separate reviewed definitions. Whole-number values are a proposed first-slice representation, not a final precision rule.

01 owns authoritative origin admission and checkpoint binding; 02 provides coherent NPC origin/history and condition; 03 owns attribute definitions, authoring/generation policy and progression; 04 displays only authoritative available values. All applicable peer reviews remain required.

The trusted host must authenticate the world, epoch, actor, exact committed revision/tick/checkpoint digest, origin ID, definition registry and approved policy. It must resolve each attestation ID from authoritative approved evidence. The reference validator requires a complete natural-only vector and one scoped attestation per value; different attestations may cite the same source event. Three candidate evidence kinds: reviewed authored baseline, reviewed deterministic generated baseline, validated non-age migration. Evidence records must agree with the exact origin binding, attribute and value, and not refer to a future event. This is a narrow interface check, not a cryptographic or source-authentication mechanism. A caller-provided resolver or digest is not authority. Only invoke after the host has validated source event identities, their types and facts, actor roles, approved policy and causal history.

Unknown or incomplete baseline yields unavailable, not 0 or 8. Zero means an explicitly supported absent capability. An old age-derived value cannot be relabelled as validated non-age migration. Preserve real non-age evidence; no fabricated experiences, birth proxies, uniform defaults, occupation templates or inherited powers. Do not infer health, mastery, enhancement or employment from natural values. Persist origin and subsequent committed progression in a reviewed versioned world transaction; ordinary reopen cannot regenerate it. Intentional rewind must restore origin and earned state with reviewed epoch rebinding, never trust a stale origin. No actual storage or rewind protocol is introduced here.

## Balance connection

Use the trusted natural_values.balance at the authenticated origin revision/tick as the input baseline to #303's prospective projector **only** if the rate/policy and full frame/checkpoint binding are independently approved and verified. Preserve historical practice and prerequisites; do not silently grant historical credit twice or discard committed prior gains. The prospective policy is a proposal. No fixed rate, player/NPC production values or generator are approved. The in-memory prefix adapter is a review reference, not a persistent receipt format.

## Verification

Run `node --test tools/review/check_natural_attribute_origin_candidate.mjs`. Synthetic evidence/anchor fixtures only; verify missing data, exact scope, malformed records, immutable results and layer separation. Production admission, authenticated provenance, native SQLite, migration, rollback, actual roster data and UI remain separate gates. No live imports or existing runtime changes.
