import assert from 'node:assert/strict';
import {
  CALENDAR_VERSION, MAX_TICK_MS, PRACTICE_VERSION, stageOrdinaryPracticeEvidence,
} from './ordinary_practice_evidence.mjs';

let checks = 0;
const check = (name, run) => { run(); checks++; };
const definitions = [{ actionDefinitionId: 'SYN-TRAIN-01', trackId: 'natural_coordination_v1', kind: 'ordinary_practice' }];
const state = () => ({
  version: PRACTICE_VERSION, worldId: 'W1', epochId: 'E1', actorId: 'A1',
  actorRevision: 7, progressionRevision: 0, totalsMsByTrack: {}, acceptedFacts: [],
});
const fact = (causalFactId = 'F1', start = 0, end = 750, overrides = {}) => ({
  worldId: 'W1', epochId: 'E1', actorId: 'A1', causalFactId,
  actionDefinitionId: 'SYN-TRAIN-01', trackId: 'natural_coordination_v1',
  calendarVersion: CALENDAR_VERSION, intervalStartTickMs: start,
  intervalEndTickMs: end, qualifyingElapsedMs: end - start,
  actorRevision: 7, expectedProgressionRevision: 0,
  eligibilityProofRefs: ['SYN-02-ELIGIBLE'], evidenceRefs: ['SYN-01-ELAPSED'],
  ...overrides,
});
const verdict = f => ({
  actorId: f.actorId, causalFactId: f.causalFactId,
  intervalStartTickMs: f.intervalStartTickMs,
  intervalEndTickMs: f.intervalEndTickMs,
  eligibilityProofRefs: [...f.eligibilityProofRefs], eligible: true,
});
const stage = (s, f, v = verdict(f), defs = definitions) => stageOrdinaryPracticeEvidence(s, f, v, defs);
const first = fact();
const firstStage = stage(state(), first);

check('partial actual interval accepts 750 ms once', () => {
  assert.equal(firstStage.status, 'proposed');
  assert.equal(firstStage.proposal.acceptedMs, 750);
  assert.equal(firstStage.state.totalsMsByTrack.natural_coordination_v1, 750);
});
check('resume at interruption boundary reaches 1000 ms', () => {
  const resumed = fact('F2', 750, 1000, { expectedProgressionRevision: 1 });
  const result = stage(firstStage.state, resumed);
  assert.equal(result.status, 'proposed');
  assert.equal(result.proposal.proposedTotalMs, 1000);
  assert.equal(result.state.acceptedFacts.length, 2);
});
check('split 400+600 equals unsplit 1000', () => {
  const a = stage(state(), fact('F3', 0, 400));
  const b = stage(a.state, fact('F4', 400, 1000, { expectedProgressionRevision: 1 }));
  const whole = stage(state(), fact('F5', 0, 1000));
  assert.equal(b.proposal.proposedTotalMs, whole.proposal.proposedTotalMs);
});
check('exact retry returns prior proposal without another increment', () => {
  const reordered = Object.fromEntries(Object.entries(first).reverse());
  const retry = stage(firstStage.state, reordered, null);
  assert.equal(retry.status, 'already_committed');
  assert.deepEqual(retry.proposal, firstStage.proposal);
  assert.equal(retry.state, firstStage.state);
});
check('same fact ID with different payload conflicts', () => {
  assert.equal(stage(firstStage.state, fact('F1', 0, 751)).code, 'FACT_ID_CONFLICT');
});
check('overlapping accepted interval rejects', () => {
  assert.equal(stage(firstStage.state, fact('F2', 700, 1000,
    { expectedProgressionRevision: 1 })).code, 'OVERLAPPING_INTERVAL');
});
check('adjacent interval is allowed', () => {
  assert.equal(stage(firstStage.state, fact('F2', 750, 751,
    { expectedProgressionRevision: 1 })).status, 'proposed');
});
check('stale progression revision rejects', () => {
  assert.equal(stage(firstStage.state, fact('F2', 750, 1000)).code, 'STALE_REVISION');
});
check('wrong epoch rejects without carryover', () => {
  assert.equal(stage(state(), fact('F1', 0, 750, { epochId: 'E2' })).code, 'FOREIGN_TIMELINE_OR_ACTOR');
});
check('untrusted count inconsistent with actual interval rejects', () => {
  assert.equal(stage(state(), fact('F1', 0, 750, { qualifyingElapsedMs: 1000 })).code, 'INVALID_FACT');
});
check('ineligible or incomplete 02 interval rejects', () => {
  const v = verdict(first); v.eligible = false;
  assert.equal(stage(state(), first, v).code, 'INELIGIBLE_INTERVAL');
  const shortened = verdict(first); shortened.intervalEndTickMs = 600;
  assert.equal(stage(state(), first, shortened).code, 'INELIGIBLE_INTERVAL');
});
check('unreviewed routine walk is not practice', () => {
  assert.equal(stage(state(), fact('F1', 0, 1000,
    { actionDefinitionId: 'SYN-WALK-01' })).code, 'UNREVIEWED_DEFINITION');
});
check('power request cannot enter ordinary evidence input', () => {
  assert.equal(stage(state(), fact('F1', 0, 750,
    { acquiredCoreId: 'AB-00001' })).code, 'INVALID_FACT');
});
check('only gregorian-ms-v1 is accepted', () => {
  assert.equal(stage(state(), fact('F1', 0, 750,
    { calendarVersion: 'gregorian-seconds-v1' })).code, 'INVALID_FACT');
});
check('one-past maximum is only accepted as exclusive endpoint', () => {
  assert.equal(stage(state(), fact('F1', MAX_TICK_MS, MAX_TICK_MS + 1)).status, 'proposed');
  assert.equal(stage(state(), fact('F1', MAX_TICK_MS, MAX_TICK_MS + 2)).code, 'INVALID_FACT');
});
check('checked total overflow rejects', () => {
  const s = state(); s.totalsMsByTrack.natural_coordination_v1 = Number.MAX_SAFE_INTEGER;
  assert.equal(stage(s, first).code, 'OVERFLOW');
});
check('a discarded stage leaves source bytes and retry result unchanged', () => {
  const original = state(); const bytes = JSON.stringify(original);
  const candidate = stage(original, first);
  assert.equal(JSON.stringify(original), bytes);
  assert.notEqual(candidate.state, original);
  assert.deepEqual(stage(original, first), candidate);
});

console.log(`${checks}/${checks} ordinary practice evidence checks PASS`);
