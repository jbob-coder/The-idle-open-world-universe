// Run: node --test tools/check_narrative_player_flow.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {createNarrativePlayerFlow} from './narrative_player_flow.mjs';

const clone = value => structuredClone(value);
const view = (overrides = {}) => ({
  version: 'ActorViewM1A-v1', world_id: 'W', epoch_id: 'E1', actor_visible_revision: 1,
  actor_id: 'P', now_ms: 1000, calendar_version: 'gregorian-ms-v1',
  display_date: 'fictional day', location: {anchor_id: 'LOC-0001'}, own_status: {},
  visible_facts: [], known_capabilities: [], active_activity: null,
  choices: [{choice_id: 'C1', row_id: 'travel', row_version: 'v1', actor_id: 'P',
    world_id: 'W', epoch_id: 'E1', actor_visible_revision: 1, prepared_ms: 1000,
    expires_ms: 4000, label: 'Go to lobby', preview: {kind: 'conditional'}, warnings: []}],
  ...overrides,
});
const receipt = (overrides = {}) => ({
  receipt_id: 'R1', command_id: 'CMD1', world_id: 'W', epoch_id: 'E1', actor_id: 'P',
  source_choice_id: 'C1', source_row_id: 'travel', start_ms: 1000, end_ms: 2500,
  outcome: 'interrupted', visible_event_ids: ['EV1'], observed_facts: [],
  own_effects: [{kind: 'travel_progress', traversed_mm: 1000, remaining_mm: 8000}],
  visible_counterparty_response: null, activity_view: {remaining_mm: 8000},
  resulting_public_head: {actor_visible_revision: 2}, content_version: 'v1',
  ...overrides,
});

function fixture(options = {}) {
  let current = view(), writes = 0, now = 1000, next = 0, submitted = null;
  const gateway = {
    readView: async () => clone(current),
    submit: async command => {
      writes++;
      submitted = clone(command);
      if (options.submit) return options.submit(command);
      now = 2500;
      return {status: 'committed', receipt: receipt({command_id: command.command_id})};
    },
    reconcile: async command => options.reconcile ? options.reconcile(command) :
      {status: 'committed', receipt: receipt({command_id: command.command_id})},
  };
  const make = saved => createNarrativePlayerFlow({gateway, newCommandId: () => `CMD${++next}`, saved});
  return {gateway, make, get writes() {return writes}, get now() {return now},
    get submitted() {return submitted}, setView: value => {current = clone(value)}};
}

test('reading, selection changes and status inspection do not submit or advance time', async () => {
  const f = fixture(), player = f.make();
  await player.refresh();
  player.select('C1');
  assert.equal(player.state().selected.choice_id, 'C1');
  player.clearSelection();
  player.select('C1');
  assert.equal(f.writes, 0);
  assert.equal(f.now, 1000);
  assert.deepEqual(player.state().segments, []);
});

test('Continue submits once, then composes only the committed actor receipt', async () => {
  const f = fixture(), player = f.make();
  await player.refresh(); player.select('C1');
  const result = await player.continueSelection();
  assert.equal(f.writes, 1);
  assert.deepEqual(f.submitted, {choice_id: 'C1', command_id: 'CMD1'});
  assert.equal(result.status, 'committed');
  assert.match(result.segment.text, /^You travel 1000 millimeters/);
  assert.match(result.segment.text, /1\.500 seconds/);
  assert.deepEqual(result.segment.evidence_ids, ['EV1']);
  assert.equal(player.state().segments.length, 1);
  await assert.rejects(() => player.continueSelection(), /no selectable choice/);
});

test('unknown acknowledgment survives normal reopen and reconciles same command', async () => {
  const f = fixture({submit: async () => {throw Error('ack lost')}}), first = f.make();
  await first.refresh(); first.select('C1');
  assert.equal((await first.continueSelection()).status, 'uncertain');
  const saved = first.snapshot();
  const reopened = f.make(saved);
  assert.equal(reopened.state().view, null); // A saved projection cannot authorize a new choice.
  await reopened.refresh();
  const result = await reopened.reconcile();
  assert.equal(result.status, 'committed');
  assert.equal(result.segment.text.includes('You travel'), true);
  assert.equal(f.writes, 1);
  assert.equal(reopened.state().pending, null);
});

test('an unrelated private NPC commit leaves player bytes and choice unchanged', async () => {
  const f = fixture(), player = f.make();
  const before = JSON.stringify((await player.refresh()).view);
  player.select('C1');
  // Private state changes behind gateway; its actor-bound projection is unchanged.
  f.setView(view());
  assert.equal(JSON.stringify((await player.refresh()).view), before);
  assert.equal(player.state().selected.choice_id, 'C1');
  assert.equal((await player.continueSelection()).status, 'committed');
});

test('stale selection, rejection and epoch change cannot narrate abandoned future', async () => {
  const f = fixture({submit: async () => ({status: 'rejected'})}), player = f.make();
  await player.refresh(); player.select('C1');
  assert.equal((await player.continueSelection()).status, 'rejected');
  assert.equal(player.state().segments.length, 0);
  f.setView(view({epoch_id: 'E2', choices: []}));
  await player.refresh();
  assert.equal(player.state().selected, null);
  assert.equal(player.state().pending, null);
  assert.deepEqual(player.state().segments, []);
});

test('refusal text requires a committed attributed response; foreign receipt fails closed', async () => {
  const communicated = receipt({outcome: 'refused', own_effects: [],
    visible_counterparty_response: {source_id: 'EV-REFUSAL', text: 'There is no opening today.'}});
  const f = fixture({submit: async () => ({status: 'committed', receipt: communicated})}), p = f.make();
  await p.refresh(); p.select('C1');
  assert.match((await p.continueSelection()).segment.text, /You hear the reply: “There is no opening today/);
  const bad = fixture({submit: async () => ({status: 'committed', receipt: receipt({actor_id: 'OTHER'})})});
  const q = bad.make(); await q.refresh(); q.select('C1');
  await assert.rejects(() => q.continueSelection(), /invalid scoped receipt/);
  assert.deepEqual(q.state().segments, []);
});

test('private top-level fields and receipt on rejection fail closed', async () => {
  const f = fixture(), p = f.make();
  f.setView(view({private_balance: 999}));
  await assert.rejects(() => p.refresh(), /invalid actor view/);
  const bad = fixture({submit: async () => ({status: 'rejected', receipt: receipt()})});
  const q = bad.make(); await q.refresh(); q.select('C1');
  await assert.rejects(() => q.continueSelection(), /receipt without commit/);
  assert.deepEqual(q.state().segments, []);
});

for (const [description, resultView, message] of [
  ['foreign', view({actor_id: 'OTHER', choices: []}), /foreign result view/],
  ['malformed', view({private_balance: 999}), /invalid actor view/],
]) {
  test(`${description} committed result view cannot publish a partial narrative update`, async () => {
    const f = fixture({submit: async () => ({status: 'committed', receipt: receipt(), view: resultView})});
    const player = f.make();
    await player.refresh(); player.select('C1');
    const before = player.state();
    await assert.rejects(() => player.continueSelection(), message);
    assert.deepEqual(player.state(), {...before, pending: {...before.selected, command_id: 'CMD1'}});
    // Correct acknowledgement recovery publishes exactly once, without resubmitting.
    const recovered = await player.reconcile();
    assert.equal(recovered.status, 'committed');
    assert.equal(player.state().segments.length, 1);
    assert.equal(player.state().pending, null);
    assert.equal(f.writes, 1);
  });
}
