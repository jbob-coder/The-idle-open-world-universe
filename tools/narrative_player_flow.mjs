// Portable player-side controller. The injected gateway is the only authority.
// It must authenticate the actor, issue prepared choices, and return committed scoped receipts.
const fail = message => { throw Error(message); };
const id = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(value);
const ms = value => Number.isSafeInteger(value) && value >= 0;
const copy = value => JSON.parse(JSON.stringify(value));
const keys = (value, required, optional = []) => value && typeof value === 'object' && !Array.isArray(value) &&
  required.every(key => Object.hasOwn(value, key)) &&
  Object.keys(value).every(key => required.includes(key) || optional.includes(key));

function checkView(view) {
  if (!keys(view, ['version','world_id','epoch_id','actor_visible_revision','actor_id','now_ms','calendar_version',
    'display_date','location','own_status','visible_facts','known_capabilities','active_activity','choices']) ||
      view.version !== 'ActorViewM1A-v1' || !id(view.world_id) || !id(view.epoch_id) ||
      !id(view.actor_id) || !ms(view.actor_visible_revision) || !ms(view.now_ms) ||
      view.calendar_version !== 'gregorian-ms-v1' || !Array.isArray(view.choices) ||
      !Array.isArray(view.visible_facts) || !Array.isArray(view.known_capabilities)) fail('invalid actor view');
  const seen = new Set();
  for (const choice of view.choices) {
    if (!keys(choice, ['choice_id','row_id','row_version','actor_id','world_id','epoch_id',
      'actor_visible_revision','prepared_ms','expires_ms','label','preview','warnings'],
      ['target_view_id','known_technique_level_id']) || !id(choice.choice_id) || seen.has(choice.choice_id) ||
        choice.world_id !== view.world_id || choice.epoch_id !== view.epoch_id ||
        choice.actor_id !== view.actor_id || choice.actor_visible_revision !== view.actor_visible_revision ||
        !ms(choice.prepared_ms) || !ms(choice.expires_ms) || choice.prepared_ms > view.now_ms ||
        choice.expires_ms < choice.prepared_ms || typeof choice.label !== 'string' ||
        !keys(choice.preview, ['kind'], ['authorized_deltas','warning_text']) ||
        !['exact','conditional','unresolved'].includes(choice.preview.kind) || !Array.isArray(choice.warnings)) fail('invalid prepared choice');
    seen.add(choice.choice_id);
  }
  return copy(view);
}

function elapsed(msValue) {
  const whole = Math.floor(msValue / 1000);
  const fraction = msValue % 1000;
  return fraction ? `${whole}.${String(fraction).padStart(3, '0')} seconds` : `${whole} seconds`;
}

function renderReceipt(receipt) {
  const duration = receipt.end_ms - receipt.start_ms;
  const effects = receipt.own_effects;
  const arrival = effects.find(effect => effect.kind === 'arrival');
  const progress = effects.find(effect => effect.kind === 'travel_progress');
  const response = receipt.visible_counterparty_response;
  let sentence;
  if (arrival) {
    if (receipt.outcome !== 'completed') fail('contradictory arrival outcome');
    if (typeof arrival.location_label !== 'string' || !arrival.location_label) fail('invalid arrival fact');
    sentence = `You arrive at ${arrival.location_label} after ${elapsed(duration)}.`;
  } else if (progress) {
    if (!ms(progress.traversed_mm) || !ms(progress.remaining_mm)) fail('invalid travel fact');
    sentence = `You travel ${progress.traversed_mm} millimeters along the route in ${elapsed(duration)}. ${progress.remaining_mm} millimeters remain.`;
  } else {
    const endings = {completed: 'completes', refused: 'ends in a refusal', interrupted: 'is interrupted', failed_actual: 'fails after the attempt'};
    sentence = `You spend ${elapsed(duration)} on the action; it ${endings[receipt.outcome]}.`;
  }
  if (response !== null) {
    if (!response || !id(response.source_id) || typeof response.text !== 'string' || !response.text) fail('invalid attributed response');
    sentence += ` You hear the reply: “${response.text}”`;
  }
  return sentence;
}

function checkReceipt(receipt, pending) {
  if (!keys(receipt, ['receipt_id','command_id','world_id','epoch_id','actor_id','source_choice_id',
    'source_row_id','start_ms','end_ms','outcome','visible_event_ids','observed_facts','own_effects',
    'visible_counterparty_response','activity_view','resulting_public_head','content_version']) ||
      !id(receipt.receipt_id) || !id(receipt.command_id) || !id(receipt.actor_id) ||
      !id(receipt.world_id) || !id(receipt.epoch_id) || !id(receipt.source_choice_id) ||
      receipt.command_id !== pending.command_id || receipt.source_choice_id !== pending.choice_id ||
      receipt.source_row_id !== pending.row_id ||
      receipt.world_id !== pending.world_id || receipt.epoch_id !== pending.epoch_id ||
      receipt.actor_id !== pending.actor_id || !ms(receipt.start_ms) || !ms(receipt.end_ms) ||
      receipt.end_ms < receipt.start_ms || !['completed', 'refused', 'interrupted', 'failed_actual'].includes(receipt.outcome) ||
      !Array.isArray(receipt.visible_event_ids) || !Array.isArray(receipt.observed_facts) ||
      !Array.isArray(receipt.own_effects) || !id(receipt.content_version) ||
      !keys(receipt.resulting_public_head, ['actor_visible_revision']) ||
      !ms(receipt.resulting_public_head.actor_visible_revision) ||
      receipt.resulting_public_head.actor_visible_revision < pending.actor_visible_revision ||
      receipt.start_ms < pending.prepared_ms) fail('invalid scoped receipt');
  return copy(receipt);
}

export function createNarrativePlayerFlow({gateway, newCommandId, saved = null}) {
  if (!gateway || typeof gateway.readView !== 'function' || typeof gateway.submit !== 'function' ||
      typeof gateway.reconcile !== 'function' || typeof newCommandId !== 'function') fail('invalid gateway');
  let view = null, restoredView = null, selected = null, pending = null;
  const segments = new Map();
  let refreshGeneration = 0;
  const samePending = binding => pending !== null && binding !== null &&
    ['command_id','choice_id','row_id','world_id','epoch_id','actor_id','actor_visible_revision']
      .every(field => pending[field] === binding[field]);
  if (saved !== null) {
    if (!keys(saved, ['view','selected','pending'])) fail('invalid saved presentation state');
    restoredView = saved.view === null ? null : checkView(saved.view);
    selected = saved.selected ?? null;
    pending = saved.pending ?? null;
    if ((selected || pending) && (!restoredView ||
        [selected, pending].some(item => item && (item.world_id !== restoredView.world_id ||
          item.epoch_id !== restoredView.epoch_id || item.actor_id !== restoredView.actor_id)))) fail('invalid saved selection scope');
  }
  const state = () => copy({view, selected, pending, segments: [...segments.values()]});
  const snapshot = () => copy({view, selected, pending}); // Presentation cache is not authoritative history.
  async function refresh() {
    const request = ++refreshGeneration;
    const response = await gateway.readView();
    // A delayed read cannot restore a choice set invalidated by a newer read or commit.
    if (request !== refreshGeneration) return state();
    const next = checkView(response);
    const prior = view ?? restoredView;
    if (prior && (next.world_id !== prior.world_id || next.epoch_id !== prior.epoch_id || next.actor_id !== prior.actor_id)) {
      selected = null; pending = null; segments.clear();
    }
    view = next; restoredView = null;
    if (selected && !view.choices.some(c => c.choice_id === selected.choice_id &&
        c.actor_visible_revision === selected.actor_visible_revision)) selected = null;
    return state();
  }
  function select(choiceId) {
    if (!view) fail('view not loaded');
    if (pending) fail('command pending');
    const choice = view.choices.find(c => c.choice_id === choiceId);
    if (!choice || choice.expires_ms < view.now_ms) fail('choice unavailable');
    selected = {choice_id: choice.choice_id, row_id: choice.row_id, prepared_ms: choice.prepared_ms,
      world_id: view.world_id, epoch_id: view.epoch_id, actor_id: view.actor_id,
      actor_visible_revision: view.actor_visible_revision};
    return state();
  }
  function clearSelection() { if (pending) fail('command pending'); selected = null; return state(); }
  function apply(result, binding) {
    // An old result must never be interpreted as an acknowledgement of a newer command.
    if (!samePending(binding)) return {status: 'stale', ...state()};
    if (!pending || !result || !['committed', 'rejected', 'pending'].includes(result.status)) fail('invalid gateway result');
    if (result.status !== 'committed' && result.receipt !== undefined) fail('receipt without commit');
    if (result.status === 'pending') return {status: 'pending', ...state()};
    if (result.status === 'rejected') {
      ++refreshGeneration;
      view = null; pending = null; selected = null;
      return {status: 'rejected', ...state()};
    }
    const receipt = checkReceipt(result.receipt, pending);
    const key = JSON.stringify([receipt.world_id, receipt.epoch_id, receipt.actor_id, receipt.receipt_id]);
    const bytes = JSON.stringify(receipt);
    const previous = segments.get(key);
    if (previous && previous.receipt_bytes !== bytes) fail('conflicting receipt replay');
    const segment = previous ?? {key, receipt_bytes: bytes, text: renderReceipt(receipt),
      evidence_ids: [...receipt.visible_event_ids], content_version: receipt.content_version};
    let nextView = view;
    if (result.view !== undefined) {
      nextView = checkView(result.view);
      if (nextView.world_id !== receipt.world_id || nextView.epoch_id !== receipt.epoch_id || nextView.actor_id !== receipt.actor_id) fail('foreign result view');
      if (nextView.actor_visible_revision !== receipt.resulting_public_head.actor_visible_revision ||
          nextView.now_ms < receipt.end_ms) fail('invalid result public head');
    }
    // Publish presentation changes only after the whole acknowledgement validates.
    // Invalid acknowledgements retain the command for exact reconciliation.
    ++refreshGeneration;
    if (!previous) segments.set(key, segment);
    // Without a new gateway-issued view, no old prepared choice remains selectable.
    view = result.view === undefined ? null : nextView;
    pending = null; selected = null;
    return {status: 'committed', segment: copy(segments.get(key)), ...state()};
  }
  async function continueSelection() {
    if (!view || !selected || pending) fail('no selectable choice');
    const command_id = newCommandId();
    if (!id(command_id)) fail('invalid command identity');
    pending = {...selected, command_id};
    const binding = {...pending};
    let result;
    try { result = await gateway.submit({choice_id: pending.choice_id, command_id}); }
    catch { return {status: samePending(binding) ? 'uncertain' : 'stale', ...state()}; }
    return apply(result, binding);
  }
  async function reconcile() {
    if (!view || !pending) fail('no pending command');
    const binding = {...pending};
    let result;
    try { result = await gateway.reconcile({command_id: binding.command_id}); }
    catch { return {status: samePending(binding) ? 'uncertain' : 'stale', ...state()}; }
    return apply(result, binding);
  }
  return Object.freeze({refresh, select, clearSelection, continueSelection, reconcile, state, snapshot});
}
