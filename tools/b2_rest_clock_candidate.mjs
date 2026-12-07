// Review-only rest interval staging on the admitted M1-A Clock fixture.
// The caller must validate availability, occupancy, access, and interruption
// evidence; choose the resolved end via the existing world coordinator.
// Does not admit a gameplay row, publish a state, apply recovery, or persist.
import {stageNpcClockWindows} from './m1a_npc_clock_windows.mjs';
import {MAX_TICK} from './world_calendar.mjs';
const CHUNK_MS=1800000; // matches the existing deterministic NPC audit chunk
const STAGING_BUDGET_MS=2*CHUNK_MS; // technical candidate budget, not sleep length
const tick=v=>Number.isSafeInteger(v)&&v>=0&&v<=MAX_TICK;
const requireThat=(v,m)=>{if(!v)throw Error(m);};
const copy=v=>JSON.parse(JSON.stringify(v));
const exact=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
export function stageB2RestClockCandidate(world,intent){
 requireThat(world?.version==='m1a-clock-review-v1'&&world.calendar_version==='gregorian-ms-v1'&&world.world_id==='M1A-FIX'&&world.epoch_id==='E1'&&
  world.player?.actor_id==='FIX-P'&&world.player.location_id==='LOC-0001'&&world.player.transit===null&&tick(world.now_ms)&&
  Number.isSafeInteger(world.revision)&&world.revision>=0&&world.revision<Number.MAX_SAFE_INTEGER,'requires stationary B2 Clock fixture');
 requireThat(exact(intent,['world_id','epoch_id','actor_id','expected_revision','start_ms','planned_end_ms','resolved_end_ms'])&&
  intent.world_id===world.world_id&&intent.epoch_id===world.epoch_id&&intent.actor_id===world.player.actor_id&&
  intent.expected_revision===world.revision&&intent.start_ms===world.now_ms&&tick(intent.planned_end_ms)&&tick(intent.resolved_end_ms)&&
  intent.start_ms<intent.resolved_end_ms&&intent.resolved_end_ms<=intent.planned_end_ms,'invalid scoped rest interval');
 requireThat(intent.resolved_end_ms-intent.start_ms<=STAGING_BUDGET_MS,'rest staging budget');
 requireThat(world.npc?.world_id===world.world_id&&world.npc.epoch_id===world.epoch_id&&world.npc_clock?.observed_ms===world.now_ms,'inconsistent NPC clock scope');
 let snapshot={npc:copy(world.npc),cursor:copy(world.npc_clock)};
 for(let t=intent.start_ms;t<intent.resolved_end_ms;){
  const end=Math.min(t+CHUNK_MS,intent.resolved_end_ms);
  snapshot=stageNpcClockWindows(snapshot,{start_ms:t,end_ms:end});t=end;
 }
 // The outer transaction must bind this interval to its own durable receipt,
 // revalidate any material interruption, and atomically commit all effects.
 return {npc:snapshot.npc,npc_clock:snapshot.cursor,interval:{start_ms:intent.start_ms,end_ms:intent.resolved_end_ms,
  outcome:intent.resolved_end_ms===intent.planned_end_ms?'completed':'interrupted',
  remaining_ms:intent.planned_end_ms-intent.resolved_end_ms}};
}
