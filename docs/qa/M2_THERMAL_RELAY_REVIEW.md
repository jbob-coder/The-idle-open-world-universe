# M2 Thermal Relay — executable review component
Base 98515e11b84cb85d88b3e49305a2e8a559401d81; reservation #108 comment 7647661652. AB-00003 existing inactive pilot, not new canon. No host, gateway, catalog, asset or save changes.

## Decision and rationale
Use the existing mastery replay and catalog. Energy in integer microjoules and capacity in mJ/K permit exact rational temperature comparison (BigInt). Bound by equilibrium, differential, duration, technique rate and total transfer. Missing contact, insulation or out-of-limit gradient produce no effect. Metered Relay uses the existing 295000 mK fixed receiving-solid boundary; selectable target temperatures remain unimplemented. Credit only whole milliseconds of actual transfer at the modeled maximum rate, not idle time. Host must authenticate contact and target state and atomically commit both energy changes and mastery through existing Clock receipts. No independent writer. Target model and balance remain review proposals, not owner-approved production mechanics.

## Evidence and limits
V8 3 groups, 34 assertions: actual fetched mastery, calendar, day-slice, catalog and policy. Initial concatenated module test failed on duplicate DAY_MS declaration before assertions; isolated module scopes corrected. ESM adaptation and assertion shim used. Native runner node --test tools/check_thermal_relay_review.mjs saved but NOT RUN. No actual native host/SQLite/Android, authored thermal state, gateway, acquisition or persistent replay acceptance. Third pilot review mechanism, not three admitted abilities or 50 completed.

## Integration and rollback
Existing ability editor: adopt with authenticated authored thermal state, versioned row/receipt and atomic two-solid effects; reuse acquisition/mastery authority and test retry, actual player access and reopen. No new schema without review. Rollback by not adopting this isolated branch; no migration. Index this note in existing #316/M3 navigation, not a new master ledger.

## Self-prompt v5.0
Read #108 current reservations, #297 milestone ledger, selected candidate and existing continuity index. Select a missing playable dependency, not repetitive audit or polish. Use one authoritative state and transaction path. Count a core only when its acquisition, distinct effect, mastery, persistent state and player access pass integrated tests. Record exact source, evidence, limits, rationale, alternatives and rollback. Replace historical decisions on stronger evidence, preserve owner rules. Fix blockers now; defer nonblocking polish. No second host, APK lane, ledger or artwork. Complete 50 executable cores and one verified text-only Android APK; retain remaining full-release catalog requirements.
