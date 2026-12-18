# UI03 — owner-approved Character overview and detail navigation

Reservation #108 7657016678. Owner-approved specification b24506908f671cc55504f22dc06bfaef7dfca879; released UI02 953b7f6a; final parent 654ee1f62a678b8aa7fcd507063c26fa32710f27 already includes the released Settings binding 654ee1f6. Use that compatible later parent rather than fork competing UI versions. Adopt exact existing injury producer/controller/session/test/evidence from 323b005ff4434992e4183e192532b068dd1a4deb; reconcile its model and panel with the approved overview. No new gameplay or progression authority, host option changes, artwork, saves, CI or build. Owner UI-first sequence remains; new mechanics/narrative paused.

## Implemented design and reasons

- One Character entry (existing UI02), header with Close, shared identity and four ordered progress rows retained on all detail pages. No redundant HUD/RETURN button, icon placeholders or second scroll owner. Narrow width/large font can wrap stat tiles to one column. Text-only monochrome presentation, 48dp controls, 52dp detail rows.
- Six core-stat tiles in approved order, opening the exact group and expanded attribute; group switch and ordinary detail entry clear expansion. Back goes to overview, Close to story. Android Back uses existing UI02 modal navigation; no new writer or action. Group/page scroll memory retained; core shortcut resets destination group offset so selected early stat is reachable.
- Eight ordered detail routes; add actual Inventory route separate from Finance, preserve actual ownership projection and existing income/purchase history. Existing ability page and committed injury information retained. Unknown equipment/evolution/recognition/etc remain explicitly unavailable. No claim of item use or unsupported allocation.
- Authoritative health ratio only. General XP, Ability XP and Ability-use points are distinct display concepts, not mastery or fabricated resources. Attributes stay unavailable until actual runtime values exist; approved 0–20 display scale and safe ratio helper, not an assumed value. Progress uses unrounded ratio for width, rounded percentage for text. No age or invented defaults. Read-only inspection does not advance time.

## Layout and navigation

```text
STORY [Character]
       |
       v
CHARACTER                         [Close] -> STORY (unchanged)
[Name]                            [Level or Unavailable]
[Health current/max · % + bar]
[General XP: Unavailable]
[Ability XP: Unavailable]
[Ability-use points: Unavailable]
Core stats: Strength | Agility
            Endurance | Intelligence
            Perception | Charisma
  tap core -> Attributes (group + expanded stat)
Character details
  Attributes / Abilities / Inventory / Development
  Field mastery / Public standing / Finances & employment
  Personal details
       |
       v
Same identity + progress rows
[Back] -> Overview
Detail data, one scroll surface
```

## Evidence

Actual new model/routes/memory/ownership helpers and saved status/UI02 runners executed against candidate with released UI04 parent. 16/16 executed groups, 310 assertion calls, 16 loaded modules including runners. Two existing asset-file hash tests explicitly skipped (native bytes unavailable); original files retained in quarantine. V8 ESM/test/assert/source-file adapters, exact tree-matched blob IDs. Initial same suite passed on UI02 before rebase; not double-counted. Final five targeted static checks after adding explicit unavailable recognition/evolution labels (no model changes). See UI03_CHARACTER_EVIDENCE.json. Native command: node --test mobile/check_character_overview_ui03.mjs mobile/check_approved_status.mjs tools/check_ui02_game_navigation.mjs (not run natively). JSX compile/React rendering, device, actual accessibility/scroll fit, SQLite, integrated APK NOT RUN. Prior injury gameplay evidence retained, not rerun on this child. Native feature option remains off; no release claim.

## Self-prompt v6.2

Complete owner-approved UI and actual application before expanding narrative or game mechanics. Start with latest compatible release, #108/#297/#325, UI-first index, approved spec and evidence. Prefer one lineage; reuse released source, do not overwrite peer work. Implement only the next missing player-facing interaction, preserve underlying authority, mark unsupported data unavailable instead of inventing values. Audit specific uncertainty, record alternatives, reasons, exact source and tests; revise earlier decisions with evidence. Fix blocking functional/integrity/delivery issues now, defer nonblocking polish. Keep artwork indefinitely quarantined; no restoration/generation/deletion. Next approved scoped action shell and remaining UI05–08, then actual native host acceptance with isolated save identity, real gameplay activation and one free APK. Final 50 executable cores remain required after UI priority. Rollback: omit this review child, not a peer reset. No unauthorized merge or build.
