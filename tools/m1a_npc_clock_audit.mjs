// Deterministic fixture-clock audit. A cache is an optimization of replay, not authority.
// Retain only locally derived expected state, never a persisted or caller-owned cursor.
import {stageNpcClockWindows} from './m1a_npc_clock_windows.mjs';
import {canonicalWorldJson} from './world_persistence_reference.mjs';
import {MAX_TICK} from './world_calendar.mjs';
const copy=x=>JSON.parse(JSON.stringify(x));
const CHUNK_MS=1800000;
export function createNpcClockAudit(initial){
 const opening=copy(initial);
 let verified=opening;
 return function audit(world){
  const target=world?.now_ms;
  if(!Number.isSafeInteger(target)||target<opening.cursor.observed_ms||target>MAX_TICK)
    throw Error('fixture NPC clock causal mismatch');
  let expected=target>=verified.cursor.observed_ms?verified:opening;
  while(expected.cursor.observed_ms<target){
   const start=expected.cursor.observed_ms;
   expected=stageNpcClockWindows(expected,{start_ms:start,end_ms:Math.min(target,start+CHUNK_MS)});
  }
  if(canonicalWorldJson(expected.cursor)!==canonicalWorldJson(world.npc_clock)||
     canonicalWorldJson(expected.npc)!==canonicalWorldJson(world.npc))
    throw Error('fixture NPC clock causal mismatch');
  // A verified deterministic state is safe even if a subsequently attempted CAS loses.
  // An older branch or checkpoint uses the admitted opening rather than a future state.
  verified=expected;
 };
}
