# Fictional calendar and cosmic chronology — gregorian-ms-v1 review specification

Agent 01 D1 amendment. Baseline f75bdd14827bd6ea8555f6ca428132e91cff97c3. Companion to [world integration contract](world.md). All dates below are synthetic QA data, NOT canon. This is the versioned calendar boundary offered for independent 03/04 review; cosmic eligibility and gameplay scheduling remain separate gates. No runtime implementation, seed, NPC or save created by this document.

## 1. Pure calendar boundary

Calendar version `gregorian-ms-v1`. Proleptic Gregorian civil calendar, fixed 86,400,000 ms days, year 1–9999 inclusive, no leap seconds or DST in initial slice. Civil date is a strict seven-integer record `{year,month,day,hour,minute,second,millisecond}`, not locale text or OS Date. The millisecond field is required, including explicit zero. Tick is safe integer `0..315537897599999` inclusive. Reject fractions, NaN, infinity, coercion, missing/extra fields, impossible dates and range overflow. Every date argument includes a time; no hidden default. A display formatter may omit milliseconds visually but cannot discard the underlying instant. An explicitly requested six-field seconds display/conversion must reject a tick with nonzero milliseconds, rather than truncate. Weekday Monday=1 through Sunday=7, calculated as `floor(tick/86400000) mod 7 + 1`; weekday schedules require this common convention. Date selection and current fictional time are independent of device timezone and clock. No canonical opening year selected.

Leap year: divisible by 4 except centuries not divisible by 400. Let a = year-1; `D(year) = 365a + floor(a/4) - floor(a/100) + floor(a/400)`. Let P be sum of actual month lengths before selected month. `Tick = (D + P + day-1)*86400000 + hour*3600000 + minute*60000 + second*1000 + millisecond`. Inverse: integer divide by 86400000, find largest year with D(year) <= day index via bounded binary search, subtract month lengths until remaining day fits, decode time remainder. Maximum 14 binary search iterations and 12 month steps; no unbounded loop. Reject rather than clamp overflow. Duration = integer ms tick difference; only authoritative coordinator may advance; a read-only date conversion never writes.

Pure interfaces: `toTick(civil)`, `fromTick(tick)`, `fromTickSeconds(tick)`, `weekday(tick)`, `anniversary(birthCivil,years)`, `ageAt(birthCivil,tick)`, `addMilliseconds(tick,nonnegativeDuration)`, and `legacySecondsToMilliseconds({calendar_version,tick})`. `fromTickSeconds` returns an exact six-field civil record only when `tick % 1000 === 0`; otherwise it rejects. Functions reject invalid input without mutation. Anniversary uses original birth date, not prior clamped anniversary; Feb 29 -> Feb 28 in a non-leap target year (delegated engineering policy). Preserve original birth hour/minute/second/millisecond. At later leap anniversary Feb 29 returns. Age increments exactly at anniversary tick; before birth rejected. Reject anniversary beyond year 9999. Age validation 5–18 inclusive only for new playable starting character; NPC and subsequent life not restricted by this range. Initial ages do not imply invented date of birth: 02 supplies coherent reviewed date or tagged unresolved draft. No actor activation while required dates are unknown.

`legacySecondsToMilliseconds` accepts only an exact explicit `calendar_version: "gregorian-seconds-v1"` and safe integer tick `0..315537897599`, then checked multiply by 1000. This old calendar label described an unimplemented draft, not the existing V1 executor/scheduler format. V1 generic `tick`/`now` and `+1`/`+10` policy constants have no audited physical unit; never pass them through this function by guessing. Preserve legacy checkpoint/journal bytes and replay under their original version. Any persistent conversion requires a source-version allowlist, proven unit provenance, new schema version and separate reviewed copy/CAS migration; unknown versions or mixed units reject. All new time fields and origin keys bind `gregorian-ms-v1` through an immutable world identity or explicit record version. A milestone origin includes the semantic anniversary with millisecond precision and calendar version, excludes epoch; status/effect/RNG evidence commit once in the same CAS. A pre-phenomenon age-18 boundary is unavailable, not a failed awakening roll, and consumes no RNG. Event ordering uses actual ms boundaries; elapsed interval effects settle before same-tick due events, whose causal tie policy is reviewed with affected domains.

Continuous rates integrate exact integer rational elapsed ms with persisted carry owned by the domain/agreement (e.g. units/s denominator 1000; Credits minor/hour denominator 3600000). Check intermediate product via BigInt or proven safe bound and check serialized output/carry. Partitioning a committed interval cannot change accumulated units. No fixed millisecond polling loop, rounding per batch, guessed V1 freshness/retry scaling, or carry mutation on failed CAS.

## 2. Golden calendar vectors

| Civil timestamp (explicit millisecond) | Tick in ms | Weekday |
|---|---:|---|
| 0001-01-01T00:00:00.000 | 0 | Monday |
| 0001-01-02T00:00:00.000 | 86400000 | Tuesday |
| 1900-03-01T00:00:00.000 | 59931705600000 | Thursday |
| 2000-02-29T00:00:00.000 | 63087379200000 | Tuesday |
| 2000-03-01T00:00:00.000 | 63087465600000 | Wednesday |
| 2005-06-15T08:00:00.000 | 63254419200000 | Wednesday |
| 2017-06-15T08:00:00.000 | 63633110400000 | Thursday |
| 2018-06-15T08:00:00.000 | 63664646400000 | Friday |
| 2022-06-15T08:00:00.000 | 63790876800000 | Wednesday |
| 2023-06-15T08:00:00.000 | 63822412800000 | Thursday |
| 9999-12-31T23:59:59.999 | 315537897599999 | Friday |

Additional boundary vector: 2023-06-15T08:00:00.250 = `63822412800250`, and 2023-06-15T08:00:00.350 = `63822412800350`. They remain distinct ordered instants within the same civil second. Six-field conversion at either tick rejects instead of truncating.

## 3. Milestone schedule and initialization

Proposed world record: calendar_version (`gregorian-ms-v1`), opening_tick, first_character_id, first_birth_civil, cosmic_tick (anniversary 17), cosmic_origin_key, chronology_version. The immutable first-character chronology is outside the rewindable state; event occurrence/status and effects are inside it. Active snapshot carries only actual timeline history, future scheduled milestones, private RNG state and receipts. The cosmic event is universe-global and never scheduled again for a successor. An ordinary confirmed rewind before it restores pending event status, not a changed cosmic date. Identity/prehistory materialization is explicit and atomic; normal recovery never performs initialization or draws new randomness.

Milestone records: stable origin key (derived from world, actor or world scope, milestone kind, immutable anniversary tick and generation version), due_tick, actor_id nullable for universe-global event, status pending/resolved, resolution_ref nullable, causal refs. Origin key is stable across epoch replay; per-epoch event receipt ID unique, with canonical source identity retained. No duplicate pending record or resolved receipt for the same milestone in an active timeline. Resolved statuses include applied, failed chance, ineligible, already acquired, or prehistory-equivalent actual documented result; 03 determines natural awakening eligibility and outcomes. Never invent success, redraw or auto-awaken all eligible actors. No distribution/probability defined here. For older NPCs already past 18 when cosmic occurs, natural awakening eligibility remains explicitly unresolved; do not retroactively invent pre-phenomenon powers or grant them at cosmic date. Resolve with 03 before activation.

Chronology states:
- opening < cosmic_tick: schedule phenomenon; no phenomenon-derived effects or ability acquisitions in prehistory.
- opening == cosmic_tick: process milestone exactly once in atomic world initialization before first player-facing choice; no fictional elapsed time added for initialization.
- opening > cosmic_tick: require coherent authored or simulated prehistory record and actual effects at original date, not a delayed event at opening. Same applies to age-18 natural awakening when due before opening; provenance distinguishes authored initialization vs observed information.
- If opening equals actor's eligible 18th anniversary, resolve once at entry. If before, schedule; if after, require prehistory eligibility/outcome. If already has a core ability, record skipped/ineligible result, not a second grant. If 03's required rules are not reviewed, block affected activation rather than assuming probability or result.
- Succession keeps immutable cosmic date and world seed; no character-creation wall time. New character birth chronology must be coherent with existing world; successor may not change historic event. Exact successor activation rules are separately reviewed.

At a due tick, settle elapsed phases, then process event prerequisites and domain effects atomically with scheduler/knowledge. Pending same-tick events are drained before offering new player decisions; a technical processing budget may retain an admitted session, but must not expose a new choice against half-settled state. Events at tick equal to current clock must be handled once through approved initialization or already-admitted session, never from read-only view. Natural milestone depends on established phenomenon and 03 eligibility. Stable RNG origin for milestone, resolved receipt and draw evidence committed atomically; failure or stale CAS does not consume draw. On rewind, same logical milestone and restored causal state use same origin and deterministic draw, not epoch ID. Other domains may change eligibility by real prior actions; no forced identical outcome if inputs genuinely differ.

## 4. Synthetic chronology scenarios

Fixture first birth: 2005-06-15 08:00:00.000, cosmic at 2022-06-15 08:00:00.000 (`63790876800000` ms); natural age-18 boundary 2023-06-15 08:00:00.000 (`63822412800000` ms). Distinct hypothetical opening cases for the SAME fixture timeline; never create multiple live worlds. A start one millisecond before 17th birthday is age 16.

| Case | Opening tick (ms) | Age | Cosmic requirement | Natural milestone requirement |
|---|---:|---:|---|---|
| C01 | 63412185600000 | 5 | pending | pending |
| C02 | 63790876799999 | 16 | pending, due +1ms | pending |
| C03 | 63790876800000 | 17 | resolve at entry | pending |
| C04 | 63790876800001 | 17 | prehistory | pending |
| C05 | 63822412799999 | 17 | prehistory | pending, due +1ms |
| C06 | 63822412800000 | 18 | prehistory | resolve once if eligible |
| C07 | 63822412800001 | 18 | prehistory | prehistory result |
| C08 | 63854035200000 | 19 | prehistory | reject as first-character starting age |

C09: leap birth 2004-02-29 08:00:00.125 -> age-17 anniversary 2021-02-28 08:00:00.125, age-18 2022-02-28 08:00:00.125, age-20 2024-02-29 08:00:00.125. No annual clamping drift. C10: successor creation must preserve cosmic origin and tick regardless of successor birth. C11: same-tick event, partial travel and NPC work commit exactly once; technical recovery and canceled UI leave clock unchanged. C12: snapshot immediately before cosmic -> cross milestone -> confirmed rewind -> same origin and preserved external judgement; exact retry of committed rewind never increments counter twice. C13: opening after cosmic with missing prehistory fails closed. C14: age-18 evaluation already resolved, reopening must not reroll. C15: actor acquired meteorite core before age 18 -> no second core; receipt records eligibility outcome. C16: aged NPC whose 18th birthday preceded phenomenon requires explicit reviewed 03 rule, cannot assume awakening at any date. C17: invalid birthday or age-range overflow blocks initialization. C18: same-tick technical budget exhaustion does not allow early player choice or duplicate effect. C19: failed domain validation or storage CAS leaves RNG and milestone pending status unchanged. C20: date formatting and weekday scheduling are invariant across OS timezone. C21: second-field civil conversion rejects `.250` tick, while seven-field conversion round-trips it exactly. C22: old generic V1 checkpoint has no proven seconds unit and cannot be silently relabeled; explicit draft `gregorian-seconds-v1` value converts exactly and only by checked adapter.

## 5. Verification and implementation gate

Historical v0.1 design arithmetic executed in Python 3 standard-library environment, not repository JS runtime. Independent integer formula matched datetime over all 146,097 days in Gregorian cycle 1600-01-01 through 1999-12-31 at midnight; an inverse model round-tripped all day ends, with eleven whole-second vectors and ten invalid integer cases. The v0.1 seconds values above were multiplied by 1000, except the maximum day end gains `.999` and the C02/C04/C05/C07 boundary cases now differ by 1 ms. After scoped D1 independent 03 and 04 review of contract head `5adaeba`, the portable `tools/world_calendar.mjs` conversion module and `tools/check_world_calendar.mjs` Node tests exercise all eleven vectors, 250/350 ms, leap birthday, C01–C08 age boundaries, strict shapes/ranges, and explicit legacy-tag rejection. `node --test tools/check_world_calendar.mjs` passed 6/6 on Linux Node; this verifies pure arithmetic, not milestone scheduling. C10–C20 gameplay/chronology acceptance, Android and persistent migration are NOT RUN.

02 accepted the birthday/work-window/carry interface; 03 accepted the pure D1 calendar gate with independent Node arithmetic checks; 04 accepted the same exact head as ring reviewer with independent Python arithmetic checks. These reviews apply to the design head `5adaeba`, not automatically to implementation correctness. Milestone activation requires further 03 rule review. Next: independent current-head code review, then the route/parallel-work boundary for M1-A. No canonical world date or actor is selected here.
