import assert from 'node:assert/strict';
import { decideM1aNpcIntent } from './m1a_npc_intents.mjs';
import { readFileSync } from 'node:fs';
import { openM1aNpc, stageM1aWork, stageM1aRefusal, stageM1aPayment } from './npc_life_m1a.mjs';

const fixture = JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json', import.meta.url), 'utf8'));
const admission = { world_id: 'M1A-FIX', epoch_id: 'E1', region_id: 'FIX-REGION',
  reservation_id: 'FIX-RESERVATION', generation_version: 'g1', opening_key: 'FIX-W-OPEN-1',
  opening_ms: 63924365100000, opening_event_id: 'FIX-OPEN-ENDOW' };
const initial = () => openM1aNpc(fixture, admission);
const work = (state, event, start, end, override = {}) => ({ world_id: state.world_id,
  epoch_id: state.epoch_id, causal_event_id: event, activity_id: 'ACT-WORK-1',
  actor_id: state.actor_id, agreement_id: state.agreement.id,
  agreement_version: state.agreement.version, employer_entity_id: state.agreement.employer_entity_id,
  employer_account_id: state.agreement.employer_account_id, worksite_id: state.agreement.worksite_id,
  start_ms: start, end_ms: end, eligible_elapsed_ms: end - start,
  authorization_evidence_id: 'FIX-H-AGREE', task_evidence_id: 'FIX-TASK-MAINTENANCE',
  expected_subject_revision: state.revision, ...override });
const pay = (state, event, amount, override = {}) => ({ world_id: state.world_id,
  epoch_id: state.epoch_id, causal_event_id: event, actor_id: state.actor_id,
  agreement_id: state.agreement.id, employer_account_id: state.accounts.employer.id,
  worker_account_id: state.accounts.worker.id, source_lot_id: 'FIX-LOT-ORG-OPEN',
  transfer_lot_id: `LOT-${event}`, amount_minor: amount,
  expected_subject_revision: state.revision, ...override });
const t = admission.opening_ms;
let count = 0;
function test(name, action) { action(); count++; console.log(`PASS ${name}`); }
function rejectedWithoutChange(state, action, pattern) {
  const before = JSON.stringify(state);
  assert.throws(action, pattern);
  assert.equal(JSON.stringify(state), before);
}

test('reviewed synthetic actor opens with separate identity, history, self evidence and one clean lot', () => {
  const state = initial();
  assert.equal(state.actor_id, 'FIX-W');
  assert.equal(state.region_id, 'FIX-REGION');
  assert.equal(state.history.length, 4);
  assert.equal(state.knowledge.length, 2);
  assert.equal(state.agreement.rate_minor_per_hour, 1800);
  assert.equal(state.accounts.employer.lots[0].amount_minor, 100);
  assert.equal(state.accounts.worker.lots.length, 0);
  assert.equal(state.agreement.payable_minor, 0);
  assert.equal(state.allocations.length, 0);
});
test('foreign reservation region or changed source endowment fails before admission', () => {
  assert.throws(() => openM1aNpc(fixture, { ...admission, region_id: 'OTHER' }), /incoherent/);
  const f = structuredClone(fixture); f.accounts[0].opening_lot.amount_minor = 101;
  assert.throws(() => openM1aNpc(f, admission), /incoherent/);
});
test('actual 2+1+6 second stages retain exact carry and equal one 9 second fact', () => {
  let state = initial();
  const first = stageM1aWork(state, work(state, 'WORK-1', t, t + 2000)); state = first.state;
  assert.equal(first.earned_minor, 1);
  assert.equal(state.agreement.carry_numerator, 0);
  const second = stageM1aWork(state, work(state, 'WORK-2', t + 2000, t + 3000)); state = second.state;
  assert.equal(second.earned_minor, 0);
  assert.equal(state.agreement.carry_numerator, 1800000);
  const third = stageM1aWork(state, work(state, 'WORK-3', t + 3000, t + 9000)); state = third.state;
  assert.equal(third.earned_minor, 3);
  assert.equal(state.agreement.payable_minor, 4);
  assert.equal(state.agreement.carry_numerator, 1800000);
  const once = initial();
  const uninterrupted = stageM1aWork(once, work(once, 'WORK-ONE', t, t + 9000)).state;
  assert.equal(uninterrupted.agreement.payable_minor, state.agreement.payable_minor);
  assert.equal(uninterrupted.agreement.carry_numerator, state.agreement.carry_numerator);
});
test('one minute of eligible work earns 30 minor and no automatic cash', () => {
  const state = stageM1aWork(initial(), work(initial(), 'WORK-60', t, t + 60000)).state;
  assert.equal(state.agreement.earned_minor, 30);
  assert.equal(state.agreement.payable_minor, 30);
  assert.equal(state.agreement.carry_numerator, 0);
  assert.equal(state.accounts.employer.lots[0].amount_minor, 100);
  assert.equal(state.accounts.worker.lots.length, 0);
});
test('independent refusal records decision without forcing wage or public reason', () => {
  const state = initial();
  const fact = { world_id: state.world_id, epoch_id: state.epoch_id,
    causal_event_id: 'REF-1', actor_id: state.actor_id, at_ms: t,
    opportunity_id: 'OP-WORK', decision_id: 'DEC-REST', expected_subject_revision: 0 };
  const result = stageM1aRefusal(state, fact);
  assert.equal(result.state.decisions[0].outcome, 'refused');
  assert.equal(result.state.agreement.payable_minor, 0);
  assert.equal(result.state.accounts.employer.lots[0].amount_minor, 100);
  assert.equal(stageM1aRefusal(result.state, fact).replayed, true);
});
test('exact work retry has no new effect, divergent reuse and overlap reject', () => {
  const start = initial(), fact = work(start, 'WORK-1', t, t + 9000);
  const state = stageM1aWork(start, fact).state;
  assert.deepEqual(stageM1aWork(state, fact).state, state);
  rejectedWithoutChange(state, () => stageM1aWork(state, { ...fact, end_ms: t + 10000,
    eligible_elapsed_ms: 10000 }), /divergent/);
  rejectedWithoutChange(state, () => stageM1aWork(state, work(state, 'WORK-2', t + 8000,
    t + 12000, { agreement_id: 'ANOTHER' })), /authority|allocated/);
  rejectedWithoutChange(state, () => stageM1aWork(state, work(state, 'WORK-3', t + 8000,
    t + 12000)), /allocated/);
});
test('stale, foreign, untrusted elapsed and unauthorized task work all reject', () => {
  const state = initial();
  const base = work(state, 'WORK-1', t, t + 9000);
  for (const [patch, pattern] of [
    [{ expected_subject_revision: 2 }, /authority/], [{ epoch_id: 'E2' }, /foreign/],
    [{ eligible_elapsed_ms: 10000 }, /interval/], [{ task_evidence_id: '' }, /authority/],
    [{ task_evidence_id: 'FORGED-TASK' }, /authority/],
    [{ authorization_evidence_id: 'FORGED-AGREE' }, /authority/],
    [{ causal_event_id: 'FIX-OPEN-ENDOW' }, /reserved/],
    [{ worksite_id: 'OTHER' }, /authority/]
  ]) rejectedWithoutChange(state, () => stageM1aWork(state, { ...base, ...patch }), pattern);
});
test('partial funded settlement transfers exact lot provenance and leaves payable', () => {
  const earned = stageM1aWork(initial(), work(initial(), 'WORK-60', t, t + 60000)).state;
  const transfer = pay(earned, 'PAY-1', 20);
  const state = stageM1aPayment(earned, transfer).state;
  assert.equal(state.agreement.earned_minor, 30);
  assert.equal(state.agreement.paid_minor, 20);
  assert.equal(state.agreement.payable_minor, 10);
  assert.equal(state.accounts.employer.lots[0].amount_minor, 80);
  assert.deepEqual(state.accounts.worker.lots[0], { id: 'LOT-PAY-1', class: 'clean',
    amount_minor: 20, origin_kind: 'once_only_initial_endowment',
    origin_event_id: 'FIX-OPEN-ENDOW', source_lot_id: 'FIX-LOT-ORG-OPEN',
    transfer_event_id: 'PAY-1' });
  assert.deepEqual(stageM1aPayment(state, transfer).state, state);
  rejectedWithoutChange(state, () => stageM1aPayment(state,
    { ...transfer, amount_minor: 21 }), /divergent/);
});
test('insufficient funds, payable overdraw and wrong lot roll back whole settlement', () => {
  const state = stageM1aWork(initial(), work(initial(), 'WORK-60', t, t + 60000)).state;
  for (const [patch, pattern] of [
    [{ amount_minor: 31 }, /authority/], [{ source_lot_id: 'UNKNOWN' }, /lot/],
    [{ expected_subject_revision: 99 }, /authority/]
  ]) rejectedWithoutChange(state, () => stageM1aPayment(state,
    { ...pay(state, 'PAY-BAD', 20), ...patch }), pattern);
  const low = structuredClone(state); low.accounts.employer.lots[0].amount_minor = 10;
  rejectedWithoutChange(low, () => stageM1aPayment(low, pay(low, 'PAY-LOW', 20)), /insufficient/);
});
test('dirty source lot retains class and origin without automatic refusal', () => {
  const state = stageM1aWork(initial(), work(initial(), 'WORK-60', t, t + 60000)).state;
  state.accounts.employer.lots[0].class = 'dirty';
  state.accounts.employer.lots[0].origin_kind = 'synthetic_illicit_origin';
  const paid = stageM1aPayment(state, pay(state, 'PAY-DIRTY', 20)).state;
  assert.equal(paid.accounts.worker.lots[0].class, 'dirty');
  assert.equal(paid.accounts.worker.lots[0].origin_kind, 'synthetic_illicit_origin');
  assert.equal(paid.accounts.worker.lots[0].origin_event_id, 'FIX-OPEN-ENDOW');
});
test('checked wage overflow rejects without touching source state', () => {
  const state = initial(); state.agreement.rate_minor_per_hour = Number.MAX_SAFE_INTEGER;
  rejectedWithoutChange(state, () => stageM1aWork(state,
    work(state, 'WORK-HUGE', t, t + 7200000)), /overflow/);
});
test('settled half-open end remains a representable world instant', () => {
  const max = 315537897599999;
  const state = initial();
  assert.equal(stageM1aWork(state, work(state, 'WORK-LAST', max - 1, max)).state.allocations.length, 1);
  rejectedWithoutChange(state, () => stageM1aWork(state,
    work(state, 'WORK-PAST', max, max + 1)), /interval/);
});
test('reserved causal event IDs reject work, refusal and payment without mutation', () => {
  const original = initial();
  const earned = stageM1aWork(original, work(original, 'WORK-60', t, t + 60000)).state;
  for (const badId of ['__proto__', 'constructor', 'prototype']) {
    rejectedWithoutChange(original, () => stageM1aWork(original,
      work(original, badId, t, t + 9000)), /foreign or reserved/);
    rejectedWithoutChange(original, () => stageM1aRefusal(original, {
      world_id: original.world_id, epoch_id: original.epoch_id,
      causal_event_id: badId, actor_id: original.actor_id, at_ms: t,
      opportunity_id: 'OP-WORK', decision_id: 'DEC-REST',
      expected_subject_revision: original.revision
    }), /foreign or reserved/);
    rejectedWithoutChange(earned, () => stageM1aPayment(earned,
      pay(earned, badId, 20)), /foreign or reserved/);
  }
});
test('causal identity cannot cross command kinds or epochs, and late exact retries are inert', () => {
  const start = initial();
  const job = work(start, 'CAUSAL-ONE', t, t + 60000);
  const earned = stageM1aWork(start, job).state;
  const refusal = { world_id: earned.world_id, epoch_id: earned.epoch_id,
    causal_event_id: 'CAUSAL-ONE', actor_id: earned.actor_id, at_ms: t + 60000,
    opportunity_id: 'OP-WORK', decision_id: 'DEC-REST',
    expected_subject_revision: earned.revision };
  rejectedWithoutChange(earned, () => stageM1aRefusal(earned, refusal), /divergent/);
  rejectedWithoutChange(earned, () => stageM1aPayment(earned,
    pay(earned, 'CAUSAL-ONE', 20)), /divergent/);
  const payment = pay(earned, 'CAUSAL-PAY', 20);
  const paid = stageM1aPayment(earned, payment).state;
  rejectedWithoutChange(paid, () => stageM1aRefusal(paid,
    { ...refusal, causal_event_id: 'CAUSAL-PAY', expected_subject_revision: paid.revision }), /divergent/);
  rejectedWithoutChange(paid, () => stageM1aWork(paid,
    { ...job, epoch_id: 'E2' }), /foreign/);
  const lateWork = stageM1aWork(paid, job);
  assert.equal(lateWork.replayed, true);
  assert.deepEqual(lateWork.state, paid);
  const latePayment = stageM1aPayment(paid, payment);
  assert.equal(latePayment.replayed, true);
  assert.deepEqual(latePayment.state, paid);
  assert.equal(paid.agreement.paid_minor, 20);
  assert.equal(paid.agreement.payable_minor, 10);
});
test('new work cannot precede an already committed work interval', () => {
  const original = initial();
  const later = work(original, 'WORK-LATER', t + 2000, t + 4000);
  const state = stageM1aWork(original, later).state;
  rejectedWithoutChange(state, () => stageM1aWork(state, work(state, 'WORK-BACKDATED', t, t + 2000)), /chronological/);
  assert.equal(stageM1aWork(state, later).replayed, true);
  const next = stageM1aWork(state, work(state, 'WORK-NEXT', t + 4000, t + 6000)).state;
  assert.equal(next.agreement.earned_minor, 2);
  assert.equal(decideM1aNpcIntent(next, {start_ms:t + 6000,end_ms:t + 11000}), 'work');
});
console.log(`${count}/${count} PASS`);
