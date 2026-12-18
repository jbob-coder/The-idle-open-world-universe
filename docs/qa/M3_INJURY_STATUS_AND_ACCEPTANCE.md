# M3 — actual encounter acceptance and player injury status

Exact base 98515e11b84cb85d88b3e49305a2e8a559401d81, reservations #108 7647549093 / 7647600160. Existing native host option-forwarding reservations 7647526490 and 7647536520 are separate and not modified. This is a narrow review successor, not another gameplay host or APK target.

## Actual result

The saved encounter gateway test had never been executed through all its actual dependencies on the combined skeleton. Executed unchanged in V8: 1/1 scenario, 92 assertion calls, 47 modules including test. First loader attempt failed before any assertion because existing named re-export was not adapted; corrected loader, no gameplay source change. Exact tree-matched connector blob IDs; no independent byte hashing. Real modules, existing Clock, NPC window, H1, encounter stage, session, memory CAS and receipt projections. ESM/test/assert/fixture/JSON clone adapted, no gameplay substitutions.

Observed gap: Character status unconditionally printed injury unavailable despite verified H1 active injury state. Adopted one read-only H1 producer (same validated actor/world/revision state), optional typed own_injuries field in existing actor view, strict schema/controller admission, session's gated injuryStatus, model and existing text-only panel. Stable own injury ID, body site, severity, functional limitations only. No NPC records, private recovery counters, inferred status effects, fabricated diagnosis, or duplicate health engine. Empty list means no active recorded injuries, absent/unresolved means unavailable. Existing ownHealth shape, recovery rules, action choices, transactions, save schema and receipt versions untouched. Historical health-disabled path does not gain a new view field. No claim of general enforcement of every functional limit; display reflects H1 recorded restriction.

Extended existing runner, not a competing test system. PASS 1/1, 122 calls, 52 modules including test. Initial empty confirmed, exchange 10→8 HP, minor left-leg injury and sprint restriction, withdrawal retains injury, 120s waiting restores HP and resolves injury; current own status reflects committed state and is read-only. Busy/pending suppress display. Duplicate IDs, invalid severity/duplicate restrictions, private extra actor field rejected; malformed frame fails actual session safely. Retry and reopened frame unchanged, recovered status confirmed. See M3_INJURY_STATUS_EVIDENCE.json for exact dependency pins. Native command: node --test tools/check_m3_encounter_gateway_review.mjs (not run natively).

## Screen and authority diagram

```text
Existing Clock CAS + receipt history
              |
       replay-validated H1
              |
       own active injuries only
              |
  scoped view -> strict controller
              |
      committed player session
              |
   Character status / INJURIES
   [left leg — minor]
   Restricted functions: sprint
   OR No active recorded injuries
   OR Injury information unavailable
```

Status is output, never an input or time-advancing action. Existing menu, inventory, ability page and quarantine remain unchanged. Text wraps naturally; no art, graphics or new controls. Actual React Native rendering, accessibility, SQLite, Android and APK NOT RUN. Synthetic review policies only, no production admission or final 50-core claim.

## Self-prompt v6.1

Resume from the current selected source, #108 live reservations, #297 ledger, #325 and existing continuity index. Finish missing player-visible outcomes; don't retest unchanged components or build competing host paths. Use actual committed state, not mock UI. When a feature exists internally but is unavailable to the player, connect the existing authority through typed scoped views and prove actual gameplay. Keep exact pins and evidence; supersede earlier decisions with stronger evidence. Correct gameplay/integrity/delivery blockers now, defer nonblocking polish. Keep the owner artwork lock indefinite. No runtime AI, no competing writer, no real save migration. Next adopt this narrow packet alongside the designated native feature-admission successor; complete treatment and 50 mechanically distinct executable cores through existing contracts, then one exact-source free build, offline Android play and persistence QA. Do not claim installed acceptance from V8. Rollback: omit this child; don't move peer refs. No unauthorized main merge or build dispatch.
