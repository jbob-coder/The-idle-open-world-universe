# D5 — Natural Balance progression candidate

Status: implemented reference, not activated in the playtest. Source 5d550f5fb3d2558233f882ae5c26d70a4f24c04d. The owner-approved human ceiling is 20; ordinary growth plateaus at age 40. The exact growth rate and personal origin/birth contract remain open.

The pure projection `projectNaturalBalance(view,segments,origin)` consumes an already validated B2 controller frame and the complete ordered scoped receipt history. It recomputes the value from an immutable origin. The origin binds world, epoch, actor, start tick, exact civil birth, starting natural Balance, and versioned policy with explicit controlled milliseconds per point. No default rate is installed. Synthetic test rates are not gameplay balance decisions.

Only completed TRAIN_CONTROL intervals after the three-session foundation qualify. Ordinary balance practice, waiting, walking and other activity do not qualify. The candidate counts the half-open part of each eligible interval before the exact 40th anniversary, preserves pre-plateau partial credit and never lowers attained value. It caps natural Balance at 20 and exposes no spendable excess at cap. Other attributes, XP, health, credits, ability mastery and enhanced performance remain unchanged.

## Required integration gates

- Agents 01/02: persist and independently review character/world/epoch-bound origin and birth date, atomically validate policy and receipt replay, preserve existing saves or mark growth unavailable when facts are absent. A selected starting age alone is not a birth date.
- Agent 03: review controlled practice eligibility, rate, maintenance, recovery and exceptions. No implicit policy changes or retroactive reinterpretation of historical receipts.
- Agent 04: display natural Balance only from the accepted authoritative projection. Do not label the reference output live player state.
- Native regression, SQLite reopen, old-save compatibility, independent review and device acceptance before activation.

Verification: committed-source V8 execution with an import/assert adapter, four test groups, 41 assertions, all passed. Native Node/SQLite/Android execution of this new reference not performed. The reference does not authenticate a privileged writer or replace the gateway. No save fields, runtime integration, gameplay rewards or APK workflow changed by this branch.
