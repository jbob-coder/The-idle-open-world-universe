# GODSEED — Narration implementation and verification

**Delegated implementation:** [GS-NARR-001](tasks/NARRATION_IMPLEMENTATION.md) is pending. This guide is a permanent standard, not a claim that the remaining work is complete.

Owner clarification, 30 November 2026: the player experiences the story, not the background mechanics. Use this handoff when extending the current native preview (#131). This does not replace the shared narrative contract or authorize changes to another agent's files. Read [narrative rules](../docs/NARRATIVE_VARIATION.md), [gameplay](../docs/GAMEPLAY.md), [world](../docs/WORLD.md), [owner decisions](../docs/OWNER_DECISIONS.md), and [coordination](../docs/AGENT_COORDINATION.md). Verify the active branch and current HEAD before editing.

## Player-facing writing

- Second person, present tense: describe what you do, perceive and experience. Do not assign unchosen thoughts, emotions, dialogue, decisions or actions to the player.
- Use natural, connected novel paragraphs. A brief wait needs little text; meaningful travel, work, conversations and events may need several paragraphs. Do not pad simple actions.
- Keep milliseconds, millimeters, internal IDs, revisions, probability rolls, calculations and diagnostic receipts out of ordinary narration. The clock, location, relevant known attributes and finances belong in the established header/status interface. Preserve meaningful consequences and approved, feasible warnings; do not hide material information merely because it is numerical.
- Describe only actual, actor-visible facts. Do not invent weather, objects, NPC reactions, injuries, money, arrival, ownership or dialogue to make prose more vivid. Brief location detail may come from an established and perceptible location record; expand progressively.
- Use locally bundled authored text, deterministic context selection and typed substitutions. No runtime AI model, inference service or free-text generation. Do not manufacture new gameplay by changing wording.

## Implementation flow

```mermaid
flowchart TD
 A[Scoped world view] --> B[Prepared eligible choices]
 B --> C[Select or change choice: no mutation]
 C --> D[Continue once]
 D --> E[Engine resolves real effects and time]
 E --> F[Atomic commit and scoped receipt]
 F --> G[Validate receipt and observation scope]
 G --> H[Select authored prose using actual outcome]
 H --> I[Append story and refresh valid choices]
 I --> B
```

Keep simulation and prose independent. The renderer must never mutate world state, grant rewards, decide NPC behavior, advance time, or create new choices. Reading, opening status and changing selection do not advance time. Reopening must restore the same committed narrative without duplicating actions.

## Current implementation to extend

- `tools/m1a_demo_gateway.mjs`: authoritative B2 fixture resolution, scoped receipts.
- `tools/narrative_player_flow.mjs`: validated views, prepared choice binding, commit/recovery and canonical receipt history.
- `tools/m1a_player_session.mjs`: host projection and optional passage renderer; keep private state out.
- `mobile/b2_novel.mjs`: current bundled opening and deterministic movement/wait/arrival presentation. It consumes only validated receipt segments. Supported text changes do not modify receipt bytes.
- `mobile/index.js`: text-only reading column, staged choices and Continue, status bubble.
- `mobile/check_b2_novel.mjs`: actual gateway and reopen regression plus unsupported-effect fallback.

Current preview is deliberately limited to B2. Its fallback can still show diagnostic-style text for unsupported effects; this is a known limitation, not an acceptable production narration standard. Extend typed outcome coverage before adding new gameplay. Do not change historical receipt semantics or silently discard unknown consequences. For production, pin authored content/version and variant identity to each committed presentation record; define a reviewed migration/replay policy. The preview renderer version alone does not establish that guarantee across future upgrades.

## Examples (illustrative, not new world facts)

| Actual committed result | Suitable prose | Incorrect |
|---|---|---|
| Partial movement; not yet arrived | You continue along the route. Your destination is still ahead. | You traveled 3,000 mm; or claiming arrival. |
| Confirmed arrival at upper-floor landing | You reach the upper-floor landing, a shared corridor with access to the stairs. | You meet a neighbor who was not observed. |
| Completed wait with no new visible effects | You remain where you are for a moment. | Inventing a conversation or an event to fill space. |
| Confirmed refusal (future supported interaction) | Use the actual attributed reply and observable result. | Inventing the NPC's private motive or granting the requested reward. |

## Agent verification checklist

1. Identify the domain contract, typed action/outcome, authored source and allowed observations. Do not activate unreviewed routes, NPCs, or ability content.
2. Implement outcome-specific prose without changing engine authority. Cover failure, refusal, interruption and partial success where applicable.
3. Verify no unchosen action, premature arrival, hidden knowledge, technical units in ordinary supported prose, invented consequence or unapproved preview.
4. Verify selection and status access do not mutate the clock; Continue commits once; replay/reopen retains identical committed passages for the pinned renderer; previous paragraphs remain.
5. Run the existing native tests and add a real gateway regression for each new supported outcome. Run `node --test mobile/check_b2_novel.mjs tools/check_m1a_player_session.mjs` and the full suite specified by [the native workflow](../.github/workflows/godseed-native-preview.yml); run `npm run bundle:android`. Inspect narrative on an actual device when available. Do not equate a bundle or an automated test with reviewed literary quality.
6. Record exact HEAD, files, actual test counts/results, limitations and next step in the PR/coordination handoff and completion tracker. Obtain independent review before integration.

## Evidence at this handoff

Source baseline `541cd24611adebbf95db36d92375ffe6479da14b`. [CI run 46525747700](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/46525747700): combined native test step and Android bundle succeeded at last inspection; APK assembly still in progress. No claim of device testing or full narrative-engine acceptance. The owner confirmed the narration direction; implementation remains subject to independent review.
