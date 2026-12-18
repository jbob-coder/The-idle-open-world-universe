// M1-A private NPC domain reducer. A world coordinator must validate trusted facts,
// actor-wide occupancy, admission, revisions and atomic persistence around these calls.
const DENOMINATOR = 3_600_000n;
const MAX_MS = 315_537_897_599_999;
const id = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(x);
const integer = x => Number.isSafeInteger(x) && x >= 0;
const requireThat = (condition, message) => { if (!condition) throw Error(message); };
const copy = value => JSON.parse(JSON.stringify(value));
const exact = (record, fields) => record !== null && typeof record === 'object' && !Array.isArray(record) &&
  Object.keys(record).length === fields.length && fields.every(field => Object.hasOwn(record, field));

function validState(state) {
  requireThat(state?.version === 'npc-m1a-state-v1' && id(state.world_id) && id(state.epoch_id) &&
    id(state.actor_id) && id(state.region_id) && integer(state.opening_ms) && state.opening_ms <= MAX_MS &&
    integer(state.revision) && exact(state.accounts, ['employer', 'worker']) &&
    Array.isArray(state.allocations) && Array.isArray(state.decisions) && Array.isArray(state.settlements) &&
    state.processed && typeof state.processed === 'object' && !Array.isArray(state.processed), 'invalid NPC state');
  const agreement = state.agreement;
  requireThat(id(agreement?.id) && integer(agreement.version) && agreement.version > 0 &&
    integer(agreement.rate_minor_per_hour) && agreement.rate_minor_per_hour > 0 &&
    integer(agreement.carry_numerator) && agreement.carry_numerator < Number(DENOMINATOR) &&
    integer(agreement.earned_minor) && integer(agreement.payable_minor) &&
    integer(agreement.paid_minor) && agreement.earned_minor === agreement.payable_minor + agreement.paid_minor,
    'invalid agreement state');
  for (const account of Object.values(state.accounts)) {
    requireThat(id(account.id) && id(account.owner_id) && Array.isArray(account.lots), 'invalid account');
    for (const lot of account.lots) requireThat(id(lot.id) && ['clean', 'dirty'].includes(lot.class) &&
      integer(lot.amount_minor) && id(lot.origin_event_id) && id(lot.origin_kind), 'invalid provenance lot');
  }
  return state;
}

// Called within 01's once-only new-world admission and account endowment stage.
export function openM1aNpc(fixture, admission) {
  const fresh=fixture?.version==='npc-m1a-synthetic-v0.3';
  requireThat((fresh||fixture?.version === 'npc-m1a-synthetic-v0.2') && fixture.status === 'review_only' &&
    fixture.calendar_version === 'gregorian-ms-v1', 'unsupported fixture');
  requireThat(exact(admission, ['world_id', 'epoch_id', 'region_id', 'reservation_id',
    'generation_version', 'opening_key', 'opening_ms', 'opening_event_id']) &&
    [admission.world_id, admission.epoch_id, admission.region_id, admission.reservation_id,
      admission.generation_version, admission.opening_key, admission.opening_event_id].every(id) &&
    integer(admission.opening_ms) && admission.opening_ms <= MAX_MS, 'invalid admission');
  requireThat(admission.region_id === fixture.actor.origin_region_id &&
    admission.opening_key === fixture.opening_key && fixture.actor.id === 'FIX-W' &&
    fixture.actor.control === 'autonomous' && fixture.actor.condition.life_status === 'living' &&
    fixture.agreement.status === 'accepted_active' && fixture.agreement.worker_id === fixture.actor.id &&
    fixture.agreement.accepted_event_id === 'FIX-H-AGREE' &&
    fixture.employer.entity_id === fixture.agreement.employer_entity_id &&
    fixture.employer.account_id === fixture.agreement.employer_account_id &&
    fixture.employer.worksite_id === fixture.actor.worksite_id &&
    fixture.employer.task_id === fixture.agreement.task_id &&
    fixture.actor.initial_location_id === fixture.actor.worksite_id &&
    fixture.actor.access.locations.includes(fixture.actor.worksite_id) &&
    fixture.actor.condition.basic_maintenance_eligible === true &&
    fixture.actor.condition.walking_eligible === true, 'incoherent actor or agreement');
  requireThat(fixture.unit.minor_per_cr === 100 && fixture.unit.ms_per_hour === Number(DENOMINATOR) &&
    fixture.agreement.rate_minor_per_hour === 1800 &&
    fixture.accounts.length === 2 && fixture.accounts[0].id === fixture.agreement.employer_account_id &&
    fixture.accounts[1].id === fixture.agreement.worker_account_id &&
    fixture.accounts[0].owner_id === fixture.employer.entity_id &&
    fixture.accounts[1].owner_id === fixture.actor.id &&
    fixture.accounts[1].opening_lot === null, 'incoherent funding');
  const openingLot = fixture.accounts[0].opening_lot;
  requireThat(openingLot.id === 'FIX-LOT-ORG-OPEN' && openingLot.class === 'clean' &&
    openingLot.amount_minor === 100 && openingLot.origin_kind === 'once_only_initial_endowment' &&
    openingLot.origin_event_id === admission.opening_event_id, 'incoherent opening lot');
  if(fresh){const expected=[['FIX-H-TRAIN','basic_maintenance_training_completed'],['FIX-H-HOME','residence_access_granted'],['FIX-H-AGREE','work_agreement_accepted']];requireThat(admission.generation_version==='g2-review'&&!Object.hasOwn(fixture.actor,'birth_civil')&&fixture.actor.history.length===3&&expected.every(([id,kind],i)=>fixture.actor.history[i]?.id===id&&fixture.actor.history[i]?.kind===kind),'invalid age-free opening history');}
  requireThat((fresh||fixture.actor.history.length >= 4) && new Set(fixture.actor.history.map(x => x.id)).size === fixture.actor.history.length &&
    fixture.actor.knowledge.every(x => x.recipient_id === fixture.actor.id &&
      fixture.actor.history.some(h => h.id === x.basis_event_id)), 'incoherent authored history or self knowledge');
  const state = {
    version: 'npc-m1a-state-v1', world_id: admission.world_id, epoch_id: admission.epoch_id,
    region_id: admission.region_id, reservation_id: admission.reservation_id,
    generation_version: admission.generation_version, opening_key: admission.opening_key,
    opening_ms: admission.opening_ms, opening_event_id: admission.opening_event_id,
    actor_id: fixture.actor.id, location_id: fixture.actor.initial_location_id,
    history: copy(fixture.actor.history), knowledge: copy(fixture.actor.knowledge),
    condition: copy(fixture.actor.condition), goals: copy(fixture.actor.goals), revision: 0,
    agreement: { ...copy(fixture.agreement), earned_minor: 0 },
    accounts: {
      employer: { id: fixture.accounts[0].id, owner_id: fixture.accounts[0].owner_id, lots: [copy(openingLot)] },
      worker: { id: fixture.accounts[1].id, owner_id: fixture.accounts[1].owner_id, lots: [] }
    },
    allocations: [], decisions: [], settlements: [], processed: {}
  };
  return validState(state);
}

function sameFact(state, fact, fingerprint) {
  if (!Object.hasOwn(state.processed, fact.causal_event_id)) return false;
  const previous = state.processed[fact.causal_event_id];
  requireThat(previous === fingerprint, 'divergent causal fact');
  return true;
}
function scope(state, fact) {
  requireThat(fact.world_id === state.world_id && fact.epoch_id === state.epoch_id &&
    fact.actor_id === state.actor_id && id(fact.causal_event_id) &&
    !['__proto__', 'constructor', 'prototype'].includes(fact.causal_event_id) &&
    fact.causal_event_id !== state.opening_event_id && fact.causal_event_id !== 'FIX-H-BIRTH' &&
    !state.history.some(h => h.id === fact.causal_event_id), 'foreign or reserved causal fact');
}
function result(state, replayed, earned_minor = 0) {
  return { state: copy(state), replayed, earned_minor };
}

// fact must be supplied by 01's authoritative staged executor, not a UI caller.
export function stageM1aWork(source, fact) {
  const state = validState(copy(source));
  const fields = ['world_id', 'epoch_id', 'causal_event_id', 'activity_id', 'actor_id',
    'agreement_id', 'agreement_version', 'employer_entity_id', 'employer_account_id',
    'worksite_id', 'start_ms', 'end_ms', 'eligible_elapsed_ms',
    'authorization_evidence_id', 'task_evidence_id', 'expected_subject_revision'];
  requireThat(exact(fact, fields), 'invalid work fact shape');
  scope(state, fact);
  const fingerprint = JSON.stringify(fields.map(field => fact[field]));
  if (sameFact(state, fact, fingerprint)) return result(state, true);
  requireThat(fact.expected_subject_revision === state.revision &&
    [fact.activity_id, fact.agreement_id, fact.employer_entity_id, fact.employer_account_id,
      fact.worksite_id, fact.authorization_evidence_id, fact.task_evidence_id].every(id) &&
    integer(fact.agreement_version) && fact.agreement_version === state.agreement.version &&
    fact.agreement_id === state.agreement.id &&
    fact.employer_entity_id === state.agreement.employer_entity_id &&
    fact.employer_account_id === state.agreement.employer_account_id &&
    fact.worksite_id === state.agreement.worksite_id &&
    fact.authorization_evidence_id === state.agreement.accepted_event_id &&
    fact.task_evidence_id === state.agreement.task_id &&
    state.location_id === fact.worksite_id && state.condition.life_status === 'living' &&
    state.condition.basic_maintenance_eligible === true &&
    state.agreement.status === 'accepted_active', 'work authority or revision');
  requireThat(integer(fact.start_ms) && integer(fact.end_ms) &&
    fact.start_ms >= state.opening_ms && fact.start_ms < fact.end_ms &&
    fact.end_ms <= MAX_MS && fact.eligible_elapsed_ms === fact.end_ms - fact.start_ms,
    'invalid eligible interval');
  requireThat(!state.allocations.some(x => fact.start_ms < x.end_ms && x.start_ms < fact.end_ms),
    'actor time already allocated');
  requireThat(state.allocations.length === 0 ||
    fact.start_ms >= state.allocations[state.allocations.length - 1].end_ms,
    'work must extend chronological history');
  const numerator = BigInt(state.agreement.rate_minor_per_hour) * BigInt(fact.eligible_elapsed_ms) +
    BigInt(state.agreement.carry_numerator);
  const earned = numerator / DENOMINATOR, carry = numerator % DENOMINATOR;
  requireThat(earned <= BigInt(Number.MAX_SAFE_INTEGER) &&
    BigInt(state.agreement.earned_minor) + earned <= BigInt(Number.MAX_SAFE_INTEGER) &&
    BigInt(state.agreement.payable_minor) + earned <= BigInt(Number.MAX_SAFE_INTEGER), 'wage overflow');
  state.agreement.earned_minor += Number(earned);
  state.agreement.payable_minor += Number(earned);
  state.agreement.carry_numerator = Number(carry);
  state.allocations.push({ causal_event_id: fact.causal_event_id, activity_id: fact.activity_id,
    start_ms: fact.start_ms, end_ms: fact.end_ms, agreement_id: fact.agreement_id,
    eligible_elapsed_ms: fact.eligible_elapsed_ms, earned_minor: Number(earned) });
  state.processed[fact.causal_event_id] = fingerprint;
  state.revision++;
  return result(validState(state), false, Number(earned));
}

// An independent NPC refusal is retained privately; only an observed/communicated
// result may be projected by 01 to the player.
export function stageM1aRefusal(source, fact) {
  const state = validState(copy(source));
  const fields = ['world_id', 'epoch_id', 'causal_event_id', 'actor_id', 'at_ms',
    'opportunity_id', 'decision_id', 'expected_subject_revision'];
  requireThat(exact(fact, fields), 'invalid refusal fact shape');
  scope(state, fact);
  const fingerprint = JSON.stringify(fields.map(field => fact[field]));
  if (sameFact(state, fact, fingerprint)) return result(state, true);
  requireThat(fact.expected_subject_revision === state.revision &&
    integer(fact.at_ms) && fact.at_ms >= state.opening_ms && fact.at_ms <= MAX_MS &&
    id(fact.opportunity_id) && id(fact.decision_id) &&
    state.condition.life_status === 'living', 'invalid refusal authority');
  state.decisions.push({ causal_event_id: fact.causal_event_id, at_ms: fact.at_ms,
    opportunity_id: fact.opportunity_id, decision_id: fact.decision_id, outcome: 'refused' });
  state.processed[fact.causal_event_id] = fingerprint;
  state.revision++;
  return result(validState(state), false);
}

export function stageM1aPayment(source, fact) {
  const state = validState(copy(source));
  const fields = ['world_id', 'epoch_id', 'causal_event_id', 'actor_id', 'agreement_id',
    'employer_account_id', 'worker_account_id', 'source_lot_id', 'transfer_lot_id',
    'amount_minor', 'expected_subject_revision'];
  requireThat(exact(fact, fields), 'invalid payment fact shape');
  scope(state, fact);
  const fingerprint = JSON.stringify(fields.map(field => fact[field]));
  if (sameFact(state, fact, fingerprint)) return result(state, true);
  requireThat(fact.expected_subject_revision === state.revision &&
    fact.agreement_id === state.agreement.id &&
    fact.employer_account_id === state.accounts.employer.id &&
    fact.worker_account_id === state.accounts.worker.id &&
    id(fact.source_lot_id) && id(fact.transfer_lot_id) &&
    fact.source_lot_id !== fact.transfer_lot_id && integer(fact.amount_minor) &&
    fact.amount_minor > 0 && fact.amount_minor <= state.agreement.payable_minor &&
    !state.accounts.worker.lots.some(x => x.id === fact.transfer_lot_id) &&
    !state.accounts.employer.lots.some(x => x.id === fact.transfer_lot_id), 'invalid settlement authority');
  const lot = state.accounts.employer.lots.find(x => x.id === fact.source_lot_id);
  requireThat(lot && lot.amount_minor >= fact.amount_minor, 'insufficient authorized lot');
  lot.amount_minor -= fact.amount_minor;
  state.accounts.worker.lots.push({ id: fact.transfer_lot_id, class: lot.class,
    amount_minor: fact.amount_minor, origin_kind: lot.origin_kind,
    origin_event_id: lot.origin_event_id, source_lot_id: lot.id,
    transfer_event_id: fact.causal_event_id });
  state.agreement.payable_minor -= fact.amount_minor;
  state.agreement.paid_minor += fact.amount_minor;
  state.settlements.push({ causal_event_id: fact.causal_event_id, agreement_id: fact.agreement_id,
    source_lot_id: lot.id, transfer_lot_id: fact.transfer_lot_id,
    class: lot.class, amount_minor: fact.amount_minor });
  state.processed[fact.causal_event_id] = fingerprint;
  state.revision++;
  return result(validState(state), false);
}
