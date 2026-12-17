# Godseed — B2 first substantive ordinary-life encounter

Date: 2026-12-02. Original authored content candidate for scoped peer review. Not active gameplay, final canon, a new receipt version, or an APK.

## Why this encounter

The earlier lobby candidate covers greetings, generic TALK, name and contact permission. The quality baseline requires actual information and consequences rather than padding each greeting. This optional encounter establishes a modest, practical reason to interact with another person before the meteorite. No required tutorial, forced friendship, age, age proxy, or runtime AI. Keep free exploration available.

## Source evidence inspected

- #255/#260/#263 existing stacked narrative work; #263 gateway blob 44c2c3c3d51ec0630fb429264f06a318bee9fb11. Existing TALK admission requires observation, encounter memory and presence. The receipt has a scoped visible reply and currently emits observed facts only for LOOK. Generic TALK does not establish work-related knowledge.
- data/npcs/m1a_synthetic.json blob b26c80dc296bbb6821b511a49d97a2e076ad08e5: review-only FIX-W has a basic-maintenance work agreement at LOC-0003 and a self-record claim FIX-E-SELF-AGREE. This does not authorize public disclosure, management authority or a promise of repairs. The fixture contains obsolete age/birth data; do not use it in this content or extend that schema.
- data/world/local_route_design.json blob 1213d7db3dbbbfef43ed3ed77cc376dcbd0b7e83: LOC-0003 is the building lobby. The larger graph is review-only and does not establish that this NPC knows the neighborhood.
- tools/m1a_relationship.mjs blob 549bfdef1a7fc4c8db64d4b4872b8bfb4e4f8e13: existing TALK can contribute rapport once per fictional day; refusal does not penalize rapport. No public friendship/trust value is implied. No new numerical effects proposed.

## Scene — What needs looking after?

Proposed new topic: “Ask who looks after the shared areas of the building.” No new mandatory branch. This is a proposed editorial topic ID, not an existing runtime row: B2_MAINTENANCE_INTRO.

Admission (proposed): actual presence, appropriate prior encounter, player able to interact, topic eligibility and NPC authorized to disclose an actual relevant work agreement. The domain owner must confirm the scope of the disclosure. If unavailable, do not show this new option or expose hidden reasons. Other already-admitted actions remain unchanged. Do not presume the player is a tenant, newcomer, employee or building owner.

The following passages are complete candidate outcome text, original to Godseed. They may be revised after review of disclosure and response contracts. Do not display any new dialogue or information for the old generic TALK receipt.

### Accepted and disclosure authorized (167 words)

“Some of it is my work,” the person replies. “I have an agreement to do basic maintenance in the shared parts of this building. That doesn't mean I manage the apartments, though.”

There is a useful distinction there. A person who works in the building is not necessarily the person who can authorize repairs to a private home, settle a dispute over rent, or give you access to somewhere you do not have permission to enter. Your question has established who does at least some of the maintenance, not who is responsible for everything that happens here.

“If you need something in a shared area looked at, you can ask,” the person adds. “I'll tell you whether it's something I can deal with.”

You have an answer to your original question. It gives you a reason to speak to this person again if a relevant problem actually arises. For now, there is no repair to request, no agreement to make, and no need to prolong the conversation.

### Refused (45 words)

“I can't discuss that right now.”

The answer leaves your question unresolved. Whatever the person's connection to the building might be, they have not explained it to you. You can leave the matter there without losing the opportunity to find out through another legitimate source.

### Failed / no actual reply (24 words)

You ask about maintenance in the shared parts of the building, but there is no reply. You have learned nothing about the person's responsibilities.

The accepted response is proposed characterization and limited knowledge, not proof of a new service contract. The final line of dialogue needs 02's explicit review as an invitation to ask, not a future commitment. If permission to disclose only the work agreement is approved, remove that line and corresponding reference to future requests rather than expanding the NPC's authority. No repair menu, payment, quest, contact permission, identity disclosure, employer name, schedule, or private home address is granted by this scene.

## Required contract review

Proposed outcome mapping: an authorized accepted disclosure records a player-scoped **reported** fact about the NPC's basic maintenance agreement at LOC-0003, linked to the actual NPC source, committed event/receipt, and fictional timestamp. Use the existing accepted fact/evidence schema where supported; do not create a new source-of-truth ledger. The NPC report does not establish objective truth of all building arrangements. The proposed follow-up opportunity may only become eligible when a real issue and an admitted domain action exist; do not add an unconditional repair quest. Repeated disclosure must be idempotent as knowledge and must not bypass the existing rapport daily cap. Refusal and absence add no topic fact. Existing name and contact permissions are separate. Optional thanks or leaving should use reviewed actions, not pretend a new effect happened on reading Continue.

01 owns transaction/admission and replay; 02 owns consent, knowledge/disclosure and relationship effects; 04 owns authored scene and rendering. #255/#260/#263 pin v1 and candidate v2 content semantics: keep them immutable. A later compatible version/contract must bind this topic to prospective actual receipts and include a causal audit for its reported fact. Do not patch the old v2 renderer silently. Review migration dependencies #253/#256/#264 and current no-age rule #249. No changes to gameplay code, actor data, numeric balance or saves in this draft.

```text
Actual lobby presence + eligible encounter
                  |
          Select authored topic
                  |
        Continue / authoritative commit
       /              |                \
  Accepted         Refused          No reply
  Reported fact    No new fact      No new fact
       \              |                /
     Existing persistent receipt & eligible choices
                  |
      Optional later action only if actually admitted
```

## Review and verification requirements

1. Validate topic source, consent and permitted disclosure; no private profile fields or invented NPC knowledge.
2. Reject stale/duplicate choices, replay mismatches, forged facts, unauthorized source, and unavailable interaction. Reading/selecting/cancel does not mutate time or state.
3. Successful actual receipt supplies only approved facts. Refusal/failure supply none. Prior knowledge remains intact; repeated consent never multiplies effects or circumvents existing relationship policy.
4. Reopen/rewind from committed state preserves scoped knowledge and exact historical text. No age, runtime AI or hidden NPC statistics. Retain ordinary travel and other options.
5. Integrate after independent domain review; run actual gateway, save/reopen and Android regression tests. No runtime tests or APK performed in this content-only step.

Editorial check: accepted 167 words, refused 45, failed 24. The ordinary conversation is intentionally longer than its unsuccessful outcomes; do not pad a refusal. The actual scene is drafted, but gameplay integration is gated by the currently missing topic/evidence contract and independent review.
