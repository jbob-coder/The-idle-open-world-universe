// Run: node --test tools/check_narrative_player_flow.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {createNarrativePlayerFlow, validateM1aScopedReceipt} from './narrative_player_flow.mjs';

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

test('overlapping reads cannot restore an older epoch after a newer view arrives', async () => {
  const reads = [];
  const gateway = {
    readView: () => new Promise(resolve => reads.push(resolve)),
    submit: async () => ({status: 'rejected'}),
    reconcile: async () => ({status: 'rejected'}),
  };
  const p = createNarrativePlayerFlow({gateway, newCommandId: () => 'CMD1'});
  const first = p.refresh(), second = p.refresh();
  reads[1](view({epoch_id: 'E2', choices: []}));
  await second;
  reads[0](view());
  await first;
  assert.equal(p.state().view.epoch_id, 'E2');
  assert.deepEqual(p.state().segments, []);
});

test('late old-epoch acknowledgement cannot publish after another epoch refresh', async () => {
  let resolveOld, send = 0, current = view(), ids = 0;
  const gateway = {
    readView: async () => clone(current),
    submit: async ({command_id}) => {
      if (++send === 1) return new Promise(resolve => { resolveOld = resolve; });
      return {status: 'rejected'};
    },
    reconcile: async () => ({status: 'rejected'}),
  };
  const p = createNarrativePlayerFlow({gateway, newCommandId: () => 'CMD' + (++ids)});
  await p.refresh(); p.select('C1');
  const old = p.continueSelection();
  current = view({epoch_id: 'E2', choices: []});
  await p.refresh();
  resolveOld({status: 'committed', receipt: receipt()});
  assert.equal((await old).status, 'stale');
  assert.equal(p.state().view.epoch_id, 'E2');
  assert.equal(p.state().pending, null);
  assert.deepEqual(p.state().segments, []);
});

test('late reconciliation cannot clear a newer epoch or pending command', async () => {
  let settleOld, current = view(), ids = 0;
  const gateway = {
    readView: async () => clone(current),
    submit: async () => { throw Error('ack lost'); },
    reconcile: async () => new Promise(resolve => { settleOld = resolve; }),
  };
  const p = createNarrativePlayerFlow({gateway, newCommandId: () => 'CMD' + (++ids)});
  await p.refresh(); p.select('C1');
  assert.equal((await p.continueSelection()).status, 'uncertain');
  const old = p.reconcile();
  current = view({epoch_id: 'E2', choices: []});
  await p.refresh();
  settleOld({status: 'rejected'});
  assert.equal((await old).status, 'stale');
  assert.equal(p.state().view.epoch_id, 'E2');
  assert.equal(p.state().pending, null);
});

test('committed receipt without a refreshed gateway view cannot reuse stale choices', async () => {
  const f = fixture(), p = f.make();
  await p.refresh(); p.select('C1');
  const commit = await p.continueSelection();
  assert.equal(commit.status, 'committed');
  assert.equal(p.state().view, null);
  assert.throws(() => p.select('C1'), /view not loaded/);
  assert.equal(p.state().segments.length, 1);
  f.setView(view({actor_visible_revision: 2, now_ms: 2500,
    choices: [{...view().choices[0], choice_id: 'C2', actor_visible_revision: 2,
      prepared_ms: 2500, expires_ms: 5000}]}));
  await p.refresh();
  p.select('C2');
  assert.equal(p.state().selected.choice_id, 'C2');
});

test('row, public-head and outcome contradictions fail closed before narrative append', async () => {
  for (const [badReceipt, error] of [
    [receipt({source_row_id: 'another-row'}), /invalid scoped receipt/],
    [receipt({resulting_public_head: {actor_visible_revision: 2, private_revision: 99}}), /invalid scoped receipt/],
    [receipt({outcome: 'refused', own_effects: [{kind: 'arrival', location_label: 'Lobby'}]}),
      /contradictory arrival outcome/],
  ]) {
    const f = fixture({submit: async () => ({status: 'committed', receipt: badReceipt})});
    const p = f.make();
    await p.refresh(); p.select('C1');
    await assert.rejects(() => p.continueSelection(), error);
    assert.equal(p.state().segments.length, 0);
    assert.equal(p.state().pending.command_id, 'CMD1');
  }
});

test('in-flight old view is ignored after an acknowledged commit', async () => {
  let delayed, reads = 0;
  const gateway = {
    readView: async () => (++reads === 1 ? view() : new Promise(resolve => { delayed = resolve; })),
    submit: async command => ({status: 'committed', receipt: receipt({command_id: command.command_id})}),
    reconcile: async () => ({status: 'rejected'}),
  };
  const p = createNarrativePlayerFlow({gateway, newCommandId: () => 'CMD1'});
  await p.refresh(); p.select('C1');
  const oldRefresh = p.refresh();
  await Promise.resolve();
  assert.equal((await p.continueSelection()).status, 'committed');
  delayed(view()); // Outdated C1 from before the commit.
  await oldRefresh;
  assert.equal(p.state().view, null);
  assert.throws(() => p.select('C1'), /view not loaded/);
});

test('a rejected command requires a fresh authorized choice set', async () => {
  const f = fixture({submit: async () => ({status: 'rejected'})}), p = f.make();
  await p.refresh(); p.select('C1');
  assert.equal((await p.continueSelection()).status, 'rejected');
  assert.equal(p.state().view, null);
  assert.throws(() => p.select('C1'), /view not loaded/);
  await p.refresh(); p.select('C1');
  assert.equal(p.state().selected.choice_id, 'C1');
});

test('late E1 acknowledgement cannot overwrite a newer E2 pending command', async () => {
  let resolveOld, count = 0, current = view(), idCount = 0;
  const gateway = {
    readView: async () => clone(current),
    submit: async () => {
      if (++count === 1) return new Promise(resolve => {resolveOld = resolve;});
      throw Error('ack lost');
    },
    reconcile: async () => ({status: 'pending'}),
  };
  const p = createNarrativePlayerFlow({gateway, newCommandId: () => 'CMD' + (++idCount)});
  await p.refresh(); p.select('C1');
  const original = p.continueSelection();
  current = view({epoch_id: 'E2', choices: [{
    ...view().choices[0], choice_id: 'C2', epoch_id: 'E2',
  }]});
  await p.refresh();
  p.select('C2');
  assert.equal((await p.continueSelection()).status, 'uncertain');
  assert.equal(p.state().pending.command_id, 'CMD2');
  resolveOld({status: 'committed', receipt: receipt()});
  assert.equal((await original).status, 'stale');
  assert.equal(p.state().pending.command_id, 'CMD2');
  assert.equal(p.state().view.epoch_id, 'E2');
  assert.deepEqual(p.state().segments, []);
});

test('strict nested view allowlist rejects private canaries in status, facts and choices', async () => {
  const variants = [
    {own_status: {private_canary: 981}},
    {own_status: {health: {current: 9, max: 10, npc_private_injury: 'secret'}}},
    {location: {anchor_id: 'LOC-0001', private_route_closure: true}},
    {visible_facts: [{fact_id: 'F1', source_id: 'EV1', as_of_ms: 900, private_motive: 'hidden'}]},
    {visible_facts: [{fact_id: 'F1', source_id: 'EV1', as_of_ms: 1500, text: 'future'}]},
    {known_capabilities: [{core_id: 'CORE1', technique_id: 'TECH1', learned_level: 1, hidden_condition: 'secret'}]},
    {active_activity: {kind: 'travel', route_id: 'R1', traversed_mm: 100, remaining_mm: 900, private_schedule: 9}},
    {choices: [{...view().choices[0], preview: {kind: 'exact',
      authorized_deltas: [{field: 'health', delta: 1, private_reason: 'secret'}]}}]},
    {choices: [{...view().choices[0], warnings: [{text: 'unsafe', private_reason: 'secret'}]}]},
    {choices: [{...view().choices[0], preview: {kind: 'conditional', authorized_deltas: [{field: 'health', delta: 1}]}}]},
  ];
  for (const bad of variants) {
    const f = fixture(), p = f.make();
    f.setView(view(bad));
    await assert.rejects(() => p.refresh(), /invalid actor view|invalid prepared choice/);
    assert.equal(p.state().view, null);
  }
});

test('M1-A safe typed subset preserves verified public own data and witnessed facts', async () => {
  const safe = view({
    own_status: {display_name: 'Visitor', health: {current: 8, max: 10},
      credits: {clean_minor: 120, dirty_minor: 0}, alignment: 'Undefined', background: 'civilian'},
    location: {anchor_id: 'LOC-0001', label: 'Lobby'},
    visible_facts: [{fact_id: 'F1', source_id: 'EV1', as_of_ms: 900,
      text: 'You observed the gate open.', certainty: 'observed'}],
    known_capabilities: [{core_id: 'CORE1', technique_id: 'TECH1', learned_level: 1}],
    active_activity: {kind: 'travel', route_id: 'R1', traversed_mm: 100, remaining_mm: 900},
    choices: [{...view().choices[0], preview: {kind: 'exact',
      authorized_deltas: [{field: 'clean_credits_minor', delta: -10}]}, warnings: ['Actual fees may change.']}],
  });
  const f = fixture(), p = f.make();
  f.setView(safe);
  assert.deepEqual((await p.refresh()).view, safe);
  assert.equal(f.writes, 0);
});

test('receipt nested private canaries fail closed and preserve the pending command', async () => {
  const variants = [
    {observed_facts: [{fact_id: 'F2', source_id: 'EV2', as_of_ms: 1900, private_motive: 'secret'}]},
    {observed_facts: [{fact_id: 'F2', source_id: 'EV2', as_of_ms: 3100, text: 'future'}]},
    {own_effects: [{kind: 'travel_progress', traversed_mm: 1000, remaining_mm: 8000,
      private_balance: 123456}]},
    {visible_counterparty_response: {source_id: 'EV2', text: 'No vacancy.', hidden_reason: 'secret'}},
    {activity_view: {remaining_mm: 8000, internal_checkpoint: 'private'}},
    {visible_event_ids: ['EV1', {id: 'EV2', hidden: true}]},
    {own_effects: [{kind: 'unreviewed_private_award', amount_minor: 900}]},
  ];
  for (const patch of variants) {
    const f = fixture({submit: async () => ({status: 'committed', receipt: receipt(patch)})});
    const p = f.make();
    await p.refresh(); p.select('C1');
    await assert.rejects(() => p.continueSelection(), /invalid scoped receipt/);
    assert.equal(p.state().segments.length, 0);
    assert.equal(p.state().pending.command_id, 'CMD1');
  }
});

test('malformed nested result view cannot publish partial committed prose', async () => {
  const f = fixture({submit: async () => ({
    status: 'committed', receipt: receipt(),
    view: view({own_status: {private_canary: 981}}),
  })});
  const p = f.make();
  await p.refresh(); p.select('C1');
  await assert.rejects(() => p.continueSelection(), /invalid actor view/);
  assert.deepEqual(p.state().segments, []);
  assert.equal(p.state().pending.command_id, 'CMD1');
  assert.equal((await p.reconcile()).status, 'committed');
  assert.equal(p.state().segments.length, 1);
});

test('saved presentation cannot import private nested command state', async () => {
  const f = fixture(), p = f.make();
  await p.refresh(); p.select('C1');
  const saved = p.snapshot();
  const bad = clone(saved);
  bad.selected.private_motive = 'hidden';
  assert.throws(() => f.make(bad), /invalid saved selection/);
  const poisoned = clone(saved);
  poisoned.view.own_status.private_canary = 17;
  assert.throws(() => f.make(poisoned), /invalid actor view/);
});

test('conflicting refused travel progress fails before the action is narrated', async () => {
  const f = fixture({submit: async () => ({status: 'committed', receipt:
    receipt({outcome: 'refused', own_effects: [{kind: 'travel_progress', traversed_mm: 50, remaining_mm: 500}]})})});
  const p = f.make();
  await p.refresh(); p.select('C1');
  await assert.rejects(() => p.continueSelection(), /contradictory travel outcome/);
  assert.deepEqual(p.state().segments, []);
});

test('an E2 rewind after a committed E1 receipt clears abandoned segments even with null view', async () => {
  const f = fixture(), p = f.make();
  await p.refresh(); p.select('C1');
  assert.equal((await p.continueSelection()).status, 'committed');
  assert.equal(p.state().view, null);
  assert.equal(p.state().segments.length, 1);
  // A technical same-epoch refresh keeps the actual accepted receipt.
  f.setView(view({actor_visible_revision: 2, now_ms: 2500, choices: []}));
  await p.refresh();
  assert.equal(p.state().segments.length, 1);
  // A deliberate world rewind changes epoch. The abandoned future must disappear.
  f.setView(view({epoch_id: 'E2', choices: []}));
  await p.refresh();
  assert.equal(p.state().view.epoch_id, 'E2');
  assert.equal(p.state().segments.length, 0);
  assert.equal(p.state().pending, null);
});

test('pending command snapshot remains restorable after a same-epoch view advances', async () => {
  const f = fixture({submit: async () => {throw Error('ack lost')}});
  const first = f.make();
  await first.refresh(); first.select('C1');
  assert.equal((await first.continueSelection()).status, 'uncertain');
  f.setView(view({actor_visible_revision: 2, now_ms: 2500, choices: []}));
  await first.refresh();
  const saved = first.snapshot();
  assert.equal(saved.view.actor_visible_revision, 1);
  assert.equal(saved.selected.choice_id, 'C1');
  assert.equal(saved.pending.command_id, 'CMD1');
  const reopened = f.make(saved);
  assert.deepEqual(reopened.snapshot(), saved);
  await reopened.refresh();
  assert.equal((await reopened.reconcile()).status, 'committed');
  assert.equal(reopened.state().segments.length, 1);
  assert.equal(reopened.state().pending, null);
  assert.equal(f.writes, 1);
});

test('scope change clears the original pending snapshot and blocks abandoned command', async () => {
  const f = fixture({submit: async () => ({status: 'pending'})}), p = f.make();
  await p.refresh(); p.select('C1'); await p.continueSelection();
  f.setView(view({epoch_id: 'E2', actor_visible_revision: 0, choices: []}));
  await p.refresh();
  const saved = p.snapshot();
  assert.equal(saved.view.epoch_id, 'E2');
  assert.equal(saved.pending, null);
  assert.equal(saved.selected, null);
  await assert.rejects(() => p.reconcile(), /no pending command/);
  assert.equal(f.writes, 1);
});

test('receipt-backed refresh resolves exact committed acknowledgement across reopen', async () => {
  const choice = {...view().choices[0], choice_id:'TRAVEL-0', row_id:'TRAVEL',
    actor_visible_revision:0};
  let frame = {view:view({actor_visible_revision:0, choices:[choice]}), receipts:[]};
  const committed = receipt({source_choice_id:'TRAVEL-0', source_row_id:'TRAVEL',
    content_version:'m1a-demo-v1', resulting_public_head:{actor_visible_revision:1}});
  let writes = 0;
  const gateway = {readView:async()=>clone(frame.view), readFrame:async()=>clone(frame),
    submit:async()=>{writes++; frame={view:view({actor_visible_revision:1,now_ms:2500,choices:[]}),
      receipts:[committed]}; throw Error('ack lost');},
    reconcile:async()=>({status:'committed',receipt:clone(committed)})};
  const make = saved => createNarrativePlayerFlow({gateway,newCommandId:()=> 'CMD1',saved});
  const first=make(); await first.refresh(); first.select('TRAVEL-0');
  assert.equal((await first.continueSelection()).status,'uncertain');
  await first.refresh();
  assert.equal(first.state().segments.length,1);
  const reopened=make(first.snapshot()); await reopened.refresh();
  assert.equal(reopened.state().segments.length,1);
  assert.equal(reopened.state().pending,null);
  assert.equal(reopened.state().segments.length,1);
  assert.equal(reopened.state().pending,null);
  assert.equal(writes,1);
});


test('B2 direct acknowledgement enforces the same revision, clock and version as recovery', async () => {
  const c = {...view().choices[0], choice_id:'TRAVEL-0', row_id:'TRAVEL',actor_visible_revision:0};
  const initial = view({actor_visible_revision:0,choices:[c]});
  const good = receipt({source_choice_id:'TRAVEL-0',source_row_id:'TRAVEL',
    content_version:'m1a-demo-v1',resulting_public_head:{actor_visible_revision:1}});
  const cases = [
    ['unchanged revision',{...good,resulting_public_head:{actor_visible_revision:0}},undefined,/invalid scoped receipt binding/],
    ['skipped revision',{...good,resulting_public_head:{actor_visible_revision:2}},undefined,/invalid scoped receipt binding/],
    ['late start',{...good,start_ms:1100},undefined,/invalid scoped receipt binding/],
    ['zero duration',{...good,end_ms:1000},undefined,/invalid scoped receipt binding/],
    ['version downgrade',{...good,content_version:'v1'},undefined,/invalid framed receipt version/],
    ['clock gap',good,view({actor_visible_revision:1,now_ms:2600,choices:[]}),/invalid result public head/],
  ];
  for (const [name,bad,resultView,pattern] of cases) {
    let writes=0;
    const gateway={readView:async()=>clone(initial),readFrame:async()=>({view:clone(initial),receipts:[]}),
      submit:async()=>{writes++;return {status:'committed',receipt:clone(bad),...(resultView?{view:clone(resultView)}:{})}},
      reconcile:async()=>({status:'committed',receipt:clone(good)})};
    const p=createNarrativePlayerFlow({gateway,newCommandId:()=> 'CMD1'});
    await p.refresh();p.select('TRAVEL-0');
    await assert.rejects(()=>p.continueSelection(),pattern,name);
    assert.equal(p.state().segments.length,0,name);
    assert.equal(p.state().pending.command_id,'CMD1',name);
    assert.deepEqual(p.state().view,initial,name);
    assert.equal(p.snapshot().pending.command_id,'CMD1',name);
    assert.equal((await p.reconcile()).status,'committed',name);
    assert.equal(p.state().segments.length,1,name);
    assert.equal(p.state().pending,null,name);
    assert.equal(writes,1,name);
  }
});

test('B2 valid direct acknowledgement with exact result view is replayable', async () => {
  const c={...view().choices[0],choice_id:'TRAVEL-0',row_id:'TRAVEL',actor_visible_revision:0};
  const initial=view({actor_visible_revision:0,choices:[c]});
  const good=receipt({source_choice_id:'TRAVEL-0',source_row_id:'TRAVEL',
    content_version:'m1a-demo-v1',resulting_public_head:{actor_visible_revision:1}});
  const after=view({actor_visible_revision:1,now_ms:2500,choices:[]});
  let frame={view:initial,receipts:[]},writes=0;
  const gateway={readView:async()=>clone(frame.view),readFrame:async()=>clone(frame),
    submit:async()=>{writes++;frame={view:after,receipts:[good]};return {status:'committed',receipt:clone(good),view:clone(after)}},
    reconcile:async()=>({status:'committed',receipt:clone(good)})};
  const p=createNarrativePlayerFlow({gateway,newCommandId:()=> 'CMD1'});
  await p.refresh();p.select('TRAVEL-0');await p.continueSelection();
  const committed=p.state();
  await p.refresh();
  assert.deepEqual(p.state(),committed);
  assert.equal(writes,1);
});

test('own health requires positive maximum, rejects invalid values and preserves legitimate zero', async () => {
  for (const health of [{current:0,max:0},{current:0,max:-1},{current:0,max:1.5},{current:0,max:Number.MAX_SAFE_INTEGER+1},{current:11,max:10},{current:-1,max:10},{current:0,max:'10'},null]) {
    const f=fixture(),p=f.make();
    f.setView(view({own_status:{health}}));
    await assert.rejects(()=>p.refresh(),/invalid actor view/);
    assert.equal(p.state().view,null);
    assert.equal(f.writes,0);
  }
  for (const own_status of [{},{health:{current:0,max:10}},{health:{current:10,max:10}},{health:{current:Number.MAX_SAFE_INTEGER,max:Number.MAX_SAFE_INTEGER}}]) {
    const f=fixture(),p=f.make(),valid=view({own_status});
    f.setView(valid);
    assert.deepEqual((await p.refresh()).view.own_status,own_status);
    assert.equal(f.writes,0);
  }
});
test('invalid health refresh cannot replace the previously validated view or commit an action', async () => {
  const f=fixture(),p=f.make();
  const good=view({own_status:{health:{current:5,max:10}}});
  f.setView(good);await p.refresh();p.select('C1');
  f.setView(view({own_status:{health:{current:0,max:0}}}));
  await assert.rejects(()=>p.refresh(),/invalid actor view/);
  assert.deepEqual(p.state().view,good);
  assert.equal(f.writes,0);
  assert.deepEqual(p.state().segments,[]);
});


// Regression for the existing v1 acknowledgement contract. Test-only malformed
// transport responses; this does not prove that the live gateway emits them.
for (const phase of ['submit','reconcile']) {
  test(`malformed acknowledgement during ${phase} retains exact pending intent`, async () => {
    const cases = [
      ['unknown rejection field',()=>({status:'rejected',reason:'unverified'})],
      ['pending with view',()=>({status:'pending',view:view()})],
      ['rejected with view',()=>({status:'rejected',view:view()})],
      ['undefined receipt on rejection',()=>({status:'rejected',receipt:undefined})],
      ['undefined receipt on pending',()=>({status:'pending',receipt:undefined})],
      ['inherited status',()=>Object.create({status:'rejected'})],
      ['hidden status',()=>Object.defineProperty({},'status',{value:'rejected'})],
      ['hidden extra',()=>Object.defineProperty({status:'rejected'},'extra',{value:true})],
      ['symbol extra',()=>({status:'rejected',[Symbol('extra')]:true})],
      ['array envelope',()=>Object.assign([],{status:'rejected'})],
      ['committed extra',()=>({status:'committed',receipt:receipt(),extra:true})],
      ['accessor status',read=>Object.defineProperty({},'status',{enumerable:true,get(){read();return 'rejected';}})],
      ['accessor receipt',read=>Object.defineProperty({status:'committed'},'receipt',{enumerable:true,get(){read();return receipt();}})],
      ['accessor extra',read=>Object.defineProperty({status:'rejected'},'extra',{enumerable:true,get(){read();return true;}})],
    ];
    for (const [name,make] of cases) {
      let reads=0,reconciles=0;
      const malformed=()=>make(()=>{reads++;});
      const f=fixture({
        submit:async()=>phase==='submit'?malformed():{status:'pending'},
        reconcile:async()=>phase==='reconcile'&&++reconciles===1?malformed():{status:'committed',receipt:receipt()},
      });
      const p=f.make();await p.refresh();p.select('C1');const before=p.state();
      const pending={...before.selected,command_id:'CMD1'};
      if(phase==='submit')await assert.rejects(()=>p.continueSelection(),/invalid gateway result/,name);
      else{
        assert.equal((await p.continueSelection()).status,'pending',name);
        await assert.rejects(()=>p.reconcile(),/invalid gateway result/,name);
      }
      assert.equal(reads,0,name);
      assert.deepEqual(p.state(),{...before,pending},name);
      const saved=p.snapshot();assert.equal(saved.pending.command_id,'CMD1',name);
      const reopened=f.make(saved);await reopened.refresh();
      assert.deepEqual(reopened.snapshot(),saved,name);
      assert.equal((await reopened.reconcile()).status,'committed',name);
      assert.equal(reopened.state().pending,null,name);
      assert.equal(reopened.state().segments.length,1,name);
      assert.equal(f.writes,1,name);
      assert.deepEqual(f.submitted,{choice_id:'C1',command_id:'CMD1'},name);
    }
  });
}
test('valid own-data acknowledgement records keep existing terminal semantics',async()=>{
  for(const result of [Object.freeze({status:'rejected'}),Object.assign(Object.create(null),{status:'rejected'})]){
    const p=fixture({submit:async()=>result}).make();await p.refresh();p.select('C1');
    assert.equal((await p.continueSelection()).status,'rejected');
    assert.equal(p.state().pending,null);assert.deepEqual(p.state().segments,[]);
  }
  const f=fixture({submit:async()=>Object.freeze({status:'pending'})}),p=f.make();
  await p.refresh();p.select('C1');assert.equal((await p.continueSelection()).status,'pending');
  assert.equal(p.state().pending.command_id,'CMD1');assert.equal((await p.reconcile()).status,'committed');
  assert.equal(p.state().segments.length,1);assert.equal(f.writes,1);
});


// Peer review #291 comment 7400167474: never validate one object then serialize
// another. These malformed values are test doubles, not observed production traffic.
function hiddenJSON(object, replacement, read) {
  Object.defineProperty(object,'toJSON',{value(){read();return replacement;}});
  return object;
}
for (const phase of ['submit','reconcile']) {
  test(`nested acknowledgement snapshot during ${phase} retains original command`, async () => {
    const cases=[
      ['hidden receipt serializer',read=>hiddenJSON(receipt(),receipt({actor_id:'OTHER'}),read)],
      ['nested actor accessor',read=>Object.defineProperty(receipt(),'actor_id',{enumerable:true,get(){read();return 'P';}})],
      ['nested effect serializer',read=>receipt({own_effects:[hiddenJSON({kind:'travel_progress',traversed_mm:1000,remaining_mm:8000},{kind:'travel_progress',traversed_mm:999999,remaining_mm:1},read)]})],
      ['symbol on effect',()=>receipt({own_effects:[{kind:'travel_progress',traversed_mm:1000,remaining_mm:8000,[Symbol('extra')]:true}]})],
      ['sparse events',()=>receipt({visible_event_ids:Array(1)})],
      ['hidden array element',()=>receipt({visible_event_ids:Object.defineProperty(['EV1'],'0',{enumerable:false})})],
      ['extended array',()=>receipt({visible_event_ids:Object.assign(['EV1'],{extra:true})})],
      ['custom array prototype',()=>receipt({visible_event_ids:Object.setPrototypeOf(['EV1'],Object.create(Array.prototype))})],
      ['nonplain effect',()=>receipt({own_effects:[Object.assign(Object.create({extra:true}),{kind:'travel_progress',traversed_mm:1000,remaining_mm:8000})]})],
      ['undefined array item',()=>receipt({visible_event_ids:[undefined]})],
      ['nonfinite number',()=>receipt({own_effects:[{kind:'travel_progress',traversed_mm:Infinity,remaining_mm:0}]})],
      ['cycle',()=>{const r=receipt();r.observed_facts.push(r);return r;}],
      ['excessive nesting',()=>{let v=null;for(let i=0;i<66;i++)v=[v];return receipt({observed_facts:v});}],
      ['oversize string',()=>receipt({visible_counterparty_response:{source_id:'EV1',text:'x'.repeat(4000001)}})],
    ];
    for(const [name,make] of cases){
      let reads=0,reconciles=0;
      const malformed=()=>({status:'committed',receipt:make(()=>{reads++;})});
      const f=fixture({submit:async()=>phase==='submit'?malformed():{status:'pending'},
        reconcile:async()=>phase==='reconcile'&&++reconciles===1?malformed():{status:'committed',receipt:receipt()}});
      const p=f.make();await p.refresh();p.select('C1');const before=p.state();
      if(phase==='submit')await assert.rejects(()=>p.continueSelection(),/invalid gateway result/,name);
      else{await p.continueSelection();await assert.rejects(()=>p.reconcile(),/invalid gateway result/,name);}
      assert.equal(reads,0,name);
      assert.deepEqual(p.state(),{...before,pending:{...before.selected,command_id:'CMD1'}},name);
      const saved=p.snapshot(),reopened=f.make(saved);await reopened.refresh();
      assert.deepEqual(reopened.snapshot(),saved,name);
      assert.equal((await reopened.reconcile()).status,'committed',name);
      assert.equal(reopened.state().segments.length,1,name);
      assert.equal(reopened.state().pending,null,name);assert.equal(f.writes,1,name);
    }
  });
}
test('nested acknowledgement result view cannot alter validated public data',async()=>{
  let reads=0;
  const v=view({actor_visible_revision:2,now_ms:2500,choices:[]});
  const f=fixture({submit:async()=>({status:'committed',receipt:receipt(),view:hiddenJSON(v,{...v,own_status:{private_canary:1}},()=>{reads++;})})});
  const p=f.make();await p.refresh();p.select('C1');const before=p.state();
  await assert.rejects(()=>p.continueSelection(),/invalid gateway result/);
  assert.equal(reads,0);assert.deepEqual(p.state(),{...before,pending:{...before.selected,command_id:'CMD1'}});
  assert.equal((await p.reconcile()).status,'committed');assert.equal(f.writes,1);
});
test('readView and saved state use the same detached data boundary',async()=>{
  let raw=view(),reads=0;
  const f=fixture();
  const gateway={...f.gateway,readView:async()=>raw};
  const p=createNarrativePlayerFlow({gateway,newCommandId:()=> 'CMD1'});
  await p.refresh();p.select('C1');const before=p.state(),saved=p.snapshot();
  raw=hiddenJSON(view(),view({own_status:{private_canary:1}}),()=>{reads++;});
  await assert.rejects(()=>p.refresh(),/invalid actor view/);
  assert.equal(reads,0);assert.deepEqual(p.state(),before);
  Object.defineProperty(saved.selected,'actor_id',{enumerable:true,get(){reads++;return 'P';}});
  assert.throws(()=>createNarrativePlayerFlow({gateway,newCommandId:()=> 'CMD1',saved}),/invalid saved presentation state/);
  assert.equal(reads,0);
});
test('history frame must validate the same receipt bytes used to recover pending',async()=>{
  const c={...view().choices[0],choice_id:'TRAVEL-0',row_id:'TRAVEL',actor_visible_revision:0};
  const initial=view({actor_visible_revision:0,choices:[c]});
  const good=receipt({source_choice_id:'TRAVEL-0',source_row_id:'TRAVEL',content_version:'m1a-demo-v1',resulting_public_head:{actor_visible_revision:1}});
  const after=view({actor_visible_revision:1,now_ms:2500,choices:[]});
  let frame={view:initial,receipts:[]},reads=0,writes=0;
  const gateway={readView:async()=>frame.view,readFrame:async()=>frame,submit:async()=>{writes++;throw Error('ack lost');},reconcile:async()=>({status:'pending'})};
  const p=createNarrativePlayerFlow({gateway,newCommandId:()=> 'CMD1'});
  await p.refresh();p.select('TRAVEL-0');await p.continueSelection();const before=p.state();
  frame={view:after,receipts:[hiddenJSON({...good},{...good,actor_id:'OTHER'},()=>{reads++;})]};
  await assert.rejects(()=>p.refresh(),/invalid history frame/);
  assert.equal(reads,0);assert.deepEqual(p.state(),before);
  frame={view:after,receipts:[good]};await p.refresh();
  assert.equal(p.state().pending,null);assert.equal(p.state().segments.length,1);assert.equal(writes,1);
  const binding={...c,command_id:'CMD1'};
  const poisoned=Object.defineProperty({...good},'actor_id',{enumerable:true,get(){reads++;return 'P';}});
  assert.throws(()=>validateM1aScopedReceipt(poisoned,binding),/invalid scoped receipt/);assert.equal(reads,0);
  assert.deepEqual(validateM1aScopedReceipt(Object.freeze({...good}),binding),good);
});
test('detached frozen and null-prototype records preserve valid nested values',async()=>{
  const effect=Object.freeze(Object.assign(Object.create(null),{kind:'travel_progress',traversed_mm:1000,remaining_mm:8000}));
  const r=Object.freeze({...receipt(),own_effects:Object.freeze([effect])});
  const f=fixture({submit:async()=>Object.freeze({status:'committed',receipt:r})});
  const p=f.make();await p.refresh();p.select('C1');const result=await p.continueSelection();
  assert.equal(result.status,'committed');assert.match(result.segment.text,/1000 millimeters/);
  assert.equal(f.writes,1);
});
