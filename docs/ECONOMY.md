# GODSEED — Currency and financial knowledge

## CURRENT — A02 opening finance domain support (2026-12-13 AST)

Source/test deaaa8d8fc055f2ecf5586d2641fb13e8c3d5fb9, isolated child of released employment de04a1774836d59d88de772c4cbeffb8d8110548. #108 reservation 7668211185. Current owner pregame family/personal financial circumstances approved; numerical opening balances and debt terms remain undecided. Latest owner directives supersede historical conflicts. No new player-visible wording or final UI polish.

Finding: actual tools/b2_economy_review.mjs always creates a zero-balance player and enforces total 100 minor units. This makes different starting resources mechanically impossible. The existing reducer now accepts an optional trusted revision-zero opening-finance configuration (version/world/epoch/actor/policy ID/amount minor), creates the player's separate clean once-only endowment lot when positive, retains its scoped provenance and checks conservation against the same trusted config before and after each stage. Default null remains byte-identical for the tested genesis and apply/accept/work/purchase outputs. This is review-only clean initial endowment support, not authority for actual grants or a complete economy. The caller, not UI or saved bytes, must supply a reviewed pinned policy; the gateway must validate full deterministic genesis/replay and scope. Metadata is not a cryptographic proof or a replacement for trusted admission. Family money never becomes personal money here. No debts, household funds, production balance, legal origin inference from alignment, bank or creditor logic added.

Executed exact source readback: 37 financial opening checks using actual five repository module bodies with V8 ESM/assert adapter, including real existing purchase, job, wage and provenance transfers, invalid scope/amount/revision, conservation and serialized state reconstruction; plus five exact default-output comparisons against previous module. Test values 50/100 minor units are synthetic, not final values. No native Node/SQLite/React/Android, gateway, persistence or device acceptance. Reproduce domain suite: node tools/check_b2_opening_finance_review.mjs. Existing employment gateway and active convergence not edited.

Next: existing A02/A07 genesis owners must approve actual financial policy and map personal choices to reviewed opening lots, then pass pinned scope into existing gateway open AND stage/replay, same atomic initializer/host and verified native file-SQLite close/reopen. Reject unmapped debt/family/residence/occupation intents rather than discard or pretend implemented. Preserve old default history. Do not enable this configuration just because it passes detached domain tests. Complete family actors, housing, liabilities and intended ability route separately through same genesis. No second writer, no forced rebuild. Rollback omit these source/test/doc changes; historical baseline unaffected.

Self-prompt: verify latest owner instructions and exact integrated branch via #108/#297/#316, respect active reservations; complete mechanical effects first. After full mechanics integration only, execute exhaustive per-line narrative and rendered UI audit documented in #327/7668070405 and A02 CHARACTER_CREATION.md: second-person narration, natural NPC speech, remove cliché/padding/redundant/technical text only when meaning and accessibility preserved; record path, before/after, reason, evidence and rollback. Keep existing historical notes, correct superseded claims with evidence. Do not repeat detached prototypes or audit loops.

Owner-approved direction, 2026-11-26.

## Credits and provenance

- The currency is Credits. Track clean (legitimate) and dirty (illicit-origin) funds separately. Proposed display notation: CR for clean and DCR for dirty. These are accounting classifications of the same underlying unit, not two unrelated currencies.
- Clean and dirty funds are not determined by alignment. A hero can hold illicit-origin funds; a villain can earn legitimate income. Track origin and balance in authoritative financial state rather than inferring origin from a character's title or reputation.
- The split is visible to the player in their own financial status. Do not reveal private balances or provenance to NPCs merely because a transaction occurs.
- A normal payment does not automatically disclose illicit origin or fail solely because the funds are dirty. Acceptance, scrutiny and consequences depend on the actual transaction, applicable institutions, evidence and independently acting NPCs.

## Sensitive circumstances and perception

- The owner approved conditional discovery rather than automatic NPC knowledge. The owner's additional suggestion is that an NPC's superior perception or similar capability could help detect suspicious circumstances.
- Proposed resolution rule: perception helps notice available sensory clues; awareness helps identify contextual irregularities; reasoning and relevant financial or investigative expertise help interpret evidence. These are distinct roles, not multiple automatic bonuses for the same check.
- Sensitive circumstances may warrant scrutiny, such as a regulated transaction, an authorized financial review, or other evidence of illicit involvement. These are candidate fictional triggers, not finalized thresholds or a guide to real-world financial evasion.
- High perception alone does not expose hidden ledgers, prove a crime, or let an NPC know something that has no observable or otherwise accessible evidence. Suspicion is not proof. Record each NPC's acquired knowledge, uncertainty and evidence source separately; subsequent behavior depends on their own goals, duties and decisions.
- Do not globally broadcast suspicion to other NPCs. Information transfers require an actual supported communication or evidence-sharing event. Avoid forced cooperation or universal hostility based on dirty funds.
- Exact detection checks, trigger thresholds, transfer rules, legal consequences and payment resolution remain open. Preserve ordinary NPC autonomy and information boundaries.

## Interface

The header's center retains character name, current/max health and currency. Proposed compact display: 250 CR · 80 DCR. In the full status panel, label both balances explicitly. The values are examples, not starting funds. Final compact layout remains subject to mobile review. Physical and digital payment support was proposed but not finalized.

## Purchasing power and initial economic reference — approved 2026-11-26

One Credit has approximately the purchasing power of one modern US dollar as a familiar design reference, not a real-world exchange rate. This applies to the nominal unit regardless of clean or dirty provenance.

### Apartment B2 coastal settlement — reference prices

| Item or service | Reference price |
|---|---:|
| Bottled water | 1 CR |
| Local bus ride | 2 CR |
| Basic breakfast | 4 CR |
| Local restaurant meal | 8 CR |
| Modest apartment rent | 650 CR/month |

### Reference wages

| Work category | Reference gross hourly pay |
|---|---:|
| Entry-level worker | 12 CR |
| Skilled worker | 18–25 CR |
| Experienced specialist | 30–50 CR |

These are approved balancing references, not fixed prices for every seller, a guaranteed job or a universal wage law. Actual prices and pay depend on the region, supply, demand, qualifications, contracts and economic conditions. Apartment B2's actual tenure and rent remain character-dependent; the apartment benchmark does not establish its individual rent.

Illustrative monthly budget: 160 paid hours × 12 CR/hour = 1,920 CR gross; estimated living expenses 1,368 CR leave 552 CR before taxes and other unspecified deductions. The expense total is a placeholder, not an itemized or validated cost-of-living model.

Clean and dirty Credits have the same nominal value; underground prices may differ due to scarcity, demand and risk, not an automatic currency multiplier. Preserve the separate provenance ledger and evidence-based NPC knowledge rules.

## Pending implementation checks

- [ ] Legitimate and illicit-origin earnings maintain separate authoritative balances.
- [ ] A normal transaction does not grant an NPC hidden knowledge or trigger automatic suspicion solely from the balance classification.
- [ ] Sensitive circumstances with accessible clues can trigger an evidence-based review.
- [ ] Different perception capabilities can yield different observations without revealing inaccessible information.
- [ ] Distinguish observation, suspicion and confirmed knowledge; preserve independent NPC memory and decisions.
- [ ] Financial updates reconcile with the transaction ledger; do not duplicate currency or infer provenance from alignment.

The purchasing-power reference and initial example price/wage benchmarks are approved. Actual local prices and wages, itemized living expenses, starting balances, taxes, banking, transfers, conversion mechanics, market restrictions and numerical attribute checks remain undecided. No game code or runtime tests are included.

## Employment extension — 2026-11-26

See [POPULATION_AND_EMPLOYMENT.md](POPULATION_AND_EMPLOYMENT.md) for initial establishment and role records, reference wages, employment lifecycle and funding/ledger constraints. Candidate roles are not live vacancies. Actual balances, operating budgets, prices, pay obligations and payment schedules still require initialization.

## Local life reference — 2026-11-26

[LOCAL_LIFE.md](LOCAL_LIFE.md) defines provisional opening household/organization funds, payroll and open-economy budget scenarios. This supersedes the absence of budget references, not the need to initialize actual transactions or funding. No guaranteed revenue or infinite external payer.

## Persistent assets and code-protected bank storage — owner-approved (2026-11-26)

After a character dies, possessions remain in the persistent world. Inheritance depends on relationships, laws and circumstances; assets can be stolen when circumstances permit. There is no automatic account-wide transfer of personal possessions, money, level, abilities, stats or mastery. The owner explicitly permits a character to create a bank account, store assets behind a code, and use the code later to unlock the stored assets, including as a successor-access mechanism. This does not grant ownership of every estate asset or transfer personal progression.

Proposed safeguards: use persistent account/storage identifiers, actual deposited asset records, and atomic access/withdrawal transactions; do not duplicate assets or reset their provenance. Preserve separate clean/dirty Credit balances and evidence-based NPC knowledge. Access should depend on the defined code-protected arrangement, not automatic universal knowledge or player ownership of the world. Theft is a possible simulated event, not guaranteed loss. Exact storage types, ownership/beneficiary rules, code setup and knowledge exception for successors, bank procedures, access failures, fees and security mechanics remain open. Do not assume a real-world banking procedure or add a real credential requirement. See [GAMEPLAY.md](GAMEPLAY.md). Documentation only; no runtime implementation or tests performed.
