# UI05 Combat 01 — adopt the released passive context

2026-12-12 AST. Reservation #108 7657274715. Verified selected review base f395604d5b7ade41eda94fa6e18c61b01041b356 (branch review/godseed-ui03-character-adoption-20261212 identical at inspection), peer 9d638026fbb6e7d0b196f230cd9a19cf6851948c. Owner priority #325 7647482392 and Combat 01 approval 7621446814. This is a review successor, not final APK source.

## Decision and exact boundary
Adopt all four released peer files unchanged. Bind active context once in existing story ListHeaderComponent using the real current revision M3 choices; pass busy/pending/recovery flags. Active encounter replaces only duplicate HP and inactive scene artwork slot with existing passive HP/injury context; credits remain visible. Noncombat retains existing layout. Existing latest receipt, shared action rows, time previews, Continue, Character, drawer, selection, state and recovery are unchanged; exact action-area string comparison passed. No new action or mode authority. No invented opponent HP, distance, condition, attack or abilities. Approved future combat detail fields remain unavailable where no authoritative projection exists. No artwork generation/restoration/deletion. No game mechanics/narrative expansion.

```text
Current trusted view -> combatContext (existing M3 active rows)
   | offer or ordinary life -> existing story header
   | active -> CombatContext (own HP / injury / unknown opponent fields)
   | busy / pending / recovery -> awaiting confirmation
All paths -> same current outcome + action catalog + Continue + Character
```
Alternative rejected: separate combat screen, duplicate M3 engine, or another design prototype; those conflict with the approved shared shell. Only the released component is adopted. No host/config changes or new writer.

## Evidence
Executed peer saved runner against actual 9 fetched modules and exact peer component; 47 assertions, 3/3 groups. New runner mobile/check_combat_context_binding.mjs executes actual extracted App gate plus source checks: 33 assertions, 1/1 group; ESM/test/assert/source-read adapters. Actual action-area text unchanged. No JSX/React renderer or native Node/SQLite/Android acceptance; do not claim installed combat UI. Native feature opt-in remains OFF, so M3 review still requires isolated native acceptance. Run node --test mobile/check_combat_context.mjs mobile/check_combat_context_binding.mjs on selected checkout. Device: enter/guard/exchange/withdraw, pending recovery, history/menu/Character preserves selection and time; compare actual HP and injury to receipts. Opponent detail and contextual use-ability list require authoritative domain metadata, not guesses. NPC and Move/map prototypes await owner approval. Existing UI06/07/08 and native UI09 remain incomplete. 50-core final delivery remains independent of UI-first sequence.

## Rationale and next action
Index formerly began with a stale title-era task and only appended successors. Put current verified base and supersession at top of existing index, retain historical sections and correct self-prompt. Do not repeat UI01–04 or previously completed catalog timing. Next coordinate remaining approved Journal/history and management UI, review pending NPC/map design when owner authorizes, then single native acceptance and build; only correct release-blocking issues during completion. No peer ref movement, CI, build, APK or save access. Rollback omit the adoption commit's seven/eight paths or narrow header change and peer files; preserve peer sources. Existing selected editor should adopt this exact compatible successor or equivalent. Revise notes with better evidence, not another ledger.
