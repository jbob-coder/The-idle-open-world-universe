// Pure, inactive D5 stage reducer. The caller must supply a 01-authored elapsed
// fact and a 02-validated interval verdict inside one authoritative CAS stage.
// No ability, attribute, XP, qualification, or hidden-condition grant occurs here.

export const PRACTICE_VERSION = 'ordinary-practice-evidence-v1';
export const CALENDAR_VERSION = 'gregorian-ms-v1';
export const MAX_TICK_MS = 315537897599999;
const EXCLUSIVE_END_MS = MAX_TICK_MS + 1;

const keysAre = (value, keys) => value !== null && typeof value === 'object' &&
  !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype &&
  Object.keys(value).sort().join('|') === [...keys].sort().join('|');
const id = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,79}$/.test(value);
const safe = value => Number.isSafeInteger(value) && value >= 0;
const ids = value => Array.isArray(value) && value.length > 0 &&
  value.every(id) && new Set(value).size === value.length;
const rejection = code => ({ status: 'rejected', code });

const FACT_KEYS = ['worldId', 'epochId', 'actorId', 'causalFactId',
  'actionDefinitionId', 'trackId', 'calendarVersion', 'intervalStartTickMs',
  'intervalEndTickMs', 'qualifyingElapsedMs', 'actorRevision',
  'expectedProgressionRevision', 'eligibilityProofRefs', 'evidenceRefs'];
const VERDICT_KEYS = ['actorId', 'causalFactId', 'intervalStartTickMs',
  'intervalEndTickMs', 'eligibilityProofRefs', 'eligible'];
const STATE_KEYS = ['version', 'worldId', 'epochId', 'actorId', 'actorRevision',
  'progressionRevision', 'totalsMsByTrack', 'acceptedFacts'];
const DEFINITION_KEYS = ['actionDefinitionId', 'trackId', 'kind'];

function validState(state) {
  if (!keysAre(state, STATE_KEYS) || state.version !== PRACTICE_VERSION ||
      !id(state.worldId) || !id(state.epochId) || !id(state.actorId) ||
      !safe(state.actorRevision) || !safe(state.progressionRevision) ||
      state.totalsMsByTrack === null || typeof state.totalsMsByTrack !== 'object' ||
      Array.isArray(state.totalsMsByTrack) ||
      Object.getPrototypeOf(state.totalsMsByTrack) !== Object.prototype ||
      !Array.isArray(state.acceptedFacts)) return false;
  if (!Object.entries(state.totalsMsByTrack).every(([track, total]) => id(track) && safe(total))) return false;
  const seen = new Set();
  for (const entry of state.acceptedFacts) {
    if (!keysAre(entry, ['causalFactId', 'trackId', 'startMs', 'endMs', 'signature', 'proposal']) ||
        !id(entry.causalFactId) || !id(entry.trackId) || !safe(entry.startMs) ||
        !safe(entry.endMs) || entry.startMs >= entry.endMs || entry.endMs > EXCLUSIVE_END_MS ||
        typeof entry.signature !== 'string' || entry.signature.length === 0 ||
        entry.proposal === null || typeof entry.proposal !== 'object' || seen.has(entry.causalFactId)) return false;
    seen.add(entry.causalFactId);
  }
  return true;
}

function validFact(fact) {
  return keysAre(fact, FACT_KEYS) && fact.calendarVersion === CALENDAR_VERSION &&
    ['worldId', 'epochId', 'actorId', 'causalFactId', 'actionDefinitionId', 'trackId'].every(key => id(fact[key])) &&
    safe(fact.intervalStartTickMs) && safe(fact.intervalEndTickMs) &&
    fact.intervalStartTickMs < fact.intervalEndTickMs &&
    fact.intervalEndTickMs <= EXCLUSIVE_END_MS &&
    safe(fact.qualifyingElapsedMs) &&
    fact.qualifyingElapsedMs === fact.intervalEndTickMs - fact.intervalStartTickMs &&
    safe(fact.actorRevision) && safe(fact.expectedProgressionRevision) &&
    ids(fact.eligibilityProofRefs) && ids(fact.evidenceRefs);
}

function validVerdict(verdict, fact) {
  return keysAre(verdict, VERDICT_KEYS) && verdict.eligible === true &&
    verdict.actorId === fact.actorId && verdict.causalFactId === fact.causalFactId &&
    verdict.intervalStartTickMs === fact.intervalStartTickMs &&
    verdict.intervalEndTickMs === fact.intervalEndTickMs &&
    Array.isArray(verdict.eligibilityProofRefs) &&
    JSON.stringify(verdict.eligibilityProofRefs) === JSON.stringify(fact.eligibilityProofRefs);
}

// This function does not authenticate the trusted caller or verify the 02
// evidence history. 01/02 must do that before invoking it and before CAS.
export function stageOrdinaryPracticeEvidence(state, fact, verdict, definitions) {
  if (!validState(state)) return rejection('INVALID_STATE');
  if (!validFact(fact)) return rejection('INVALID_FACT');
  if (fact.worldId !== state.worldId || fact.epochId !== state.epochId ||
      fact.actorId !== state.actorId) return rejection('FOREIGN_TIMELINE_OR_ACTOR');

  const signature = JSON.stringify(FACT_KEYS.map(key => fact[key]));
  const prior = state.acceptedFacts.find(entry => entry.causalFactId === fact.causalFactId);
  if (prior) return prior.signature === signature
    ? { status: 'already_committed', proposal: { ...prior.proposal }, state }
    : rejection('FACT_ID_CONFLICT');

  if (fact.actorRevision !== state.actorRevision ||
      fact.expectedProgressionRevision !== state.progressionRevision) return rejection('STALE_REVISION');
  if (!Array.isArray(definitions) || !definitions.every(def =>
      keysAre(def, DEFINITION_KEYS) && id(def.actionDefinitionId) &&
      id(def.trackId) && def.kind === 'ordinary_practice') ||
      new Set(definitions.map(def => def.actionDefinitionId)).size !== definitions.length ||
      !definitions.some(def => def.actionDefinitionId === fact.actionDefinitionId &&
        def.trackId === fact.trackId)) return rejection('UNREVIEWED_DEFINITION');
  if (!validVerdict(verdict, fact)) return rejection('INELIGIBLE_INTERVAL');
  if (state.acceptedFacts.some(entry => entry.trackId === fact.trackId &&
      fact.intervalStartTickMs < entry.endMs && entry.startMs < fact.intervalEndTickMs)) {
    return rejection('OVERLAPPING_INTERVAL');
  }

  const total = Object.hasOwn(state.totalsMsByTrack, fact.trackId)
    ? state.totalsMsByTrack[fact.trackId] : 0;
  if (!safe(total) || !Number.isSafeInteger(total + fact.qualifyingElapsedMs) ||
      !Number.isSafeInteger(state.progressionRevision + 1)) return rejection('OVERFLOW');
  const proposal = {
    contractVersion: PRACTICE_VERSION,
    actorId: fact.actorId,
    causalFactId: fact.causalFactId,
    trackId: fact.trackId,
    acceptedMs: fact.qualifyingElapsedMs,
    proposedTotalMs: total + fact.qualifyingElapsedMs,
    expectedProgressionRevision: state.progressionRevision,
  };
  const nextState = {
    ...state,
    progressionRevision: state.progressionRevision + 1,
    totalsMsByTrack: { ...state.totalsMsByTrack, [fact.trackId]: proposal.proposedTotalMs },
    acceptedFacts: [...state.acceptedFacts, {
      causalFactId: fact.causalFactId, trackId: fact.trackId,
      startMs: fact.intervalStartTickMs, endMs: fact.intervalEndTickMs,
      signature, proposal: { ...proposal },
    }],
  };
  return { status: 'proposed', proposal, state: nextState };
}
