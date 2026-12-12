// Inactive review adapter over existing B2 awakening and Echo stages.
// Trusted host ports only: no observation synthesis, writer or public receipt dispatch.
import {createEchoCensusReview,ECHO_ROWS} from './echo_census_review.mjs';
import {createPilotMasteryReview} from './pilot_mastery_review.mjs';
import {nextMasteryDaySlice} from '../docs/qa/m2_mastery_day_slice_review.mjs';
import {CALENDAR_VERSION,fromTick,toTick,MAX_TICK} from './world_calendar.mjs';
import {canonicalWorldJson} from './world_persistence_reference.mjs';
export const ECHO_PRACTICE_VERSION='m2-echo-practice-review-v1';
export const isEchoPracticeRow=row=>typeof row==='string'&&Object.hasOwn(ECHO_ROWS,row);
const CORE='AB-00002',DURATION=60000;
const copy=x=>JSON.parse(JSON.stringify(x));
const check=(v,m='invalid Echo practice review state')=>{if(!v)throw Error(m);};
export function createB2EchoPracticeReview({base,catalog,policy,available,observe}){
 check(base&&['open','choices','advance','capabilities','status'].every(k=>typeof base[k]==='function')&&typeof available==='function'&&typeof observe==='function');
 const core=copy(catalog.abilities.find(x=>x.id===CORE));
 const mastery=createPilotMasteryReview(policy),echo=createEchoCensusReview(catalog,policy,(a,b)=>nextMasteryDaySlice({CALENDAR_VERSION,fromTick,toTick},a,b));
 function context(w,s){
  const a=s.acquisition,actor=a.actors[w.player.actor_id];
  check(a.world===w.world_id&&a.epoch===w.epoch_id&&a.revision===w.revision&&actor);
  if(actor.core!==CORE)return null;
  check(actor.basicUnderstanding===true&&Array.isArray(s.masteryHistory)&&Number.isSafeInteger(s.awakenedAtMs)&&Number.isSafeInteger(w.now_ms));
  const prior=mastery.replay(CORE,actor.potential,s.masteryHistory,{awakenedAtMs:s.awakenedAtMs,asOfMs:w.now_ms});
  check(canonicalWorldJson(prior)===canonicalWorldJson(s.progression),'Echo progression mismatch');
  if(w.player.location_id!=='LOC-0001'||w.player.transit!==null||w.now_ms>MAX_TICK-DURATION||!Number.isSafeInteger(w.revision)||w.revision>=Number.MAX_SAFE_INTEGER)return null;
  return {worldId:w.world_id,epochId:w.epoch_id,actorId:w.player.actor_id,revision:w.revision,nowMs:w.now_ms,locationId:w.player.location_id,clock:true,inTransit:false,access:true,actor:{actorId:w.player.actor_id,coreId:CORE,rank:actor.potential,awakenedAtMs:s.awakenedAtMs}};
 }
 function choices(w,s){
  const rows=base.choices(w,s),f=context(w,s);
  if(!f||available(copy(f))!==true)return rows;
  return [...rows,...Object.entries(ECHO_ROWS).filter(([,id])=>s.progression.available.includes(id)).map(([rowId,id])=>{
   const node=core.nodes.find(n=>n.id===id);check(node);
   return {choiceId:rowId+'-'+w.revision,rowId,label:'Practise '+node.name+(node.level===2?' level 2':'')+' for one minute',durationMs:DURATION};
  })];
 }
 function advance(w,s,row,commandId,end){
  if(!isEchoPracticeRow(row))return base.advance(w,s,row,commandId,end);
  const f=context(w,s);
  check(f&&available(copy(f))===true&&s.progression.available.includes(ECHO_ROWS[row])&&end===w.now_ms+DURATION,'Echo practice unavailable');
  check(typeof commandId==='string'&&/^[A-Za-z0-9_-]{1,60}$/.test(commandId),'invalid Echo command identity');
  const {worldId,epochId,actorId,revision}=f;
  const action={worldId,epochId,actorId,revision,commandId,rowId:row,startMs:w.now_ms,endMs:end,techniqueId:ECHO_ROWS[row]};
  // Host authenticates and replays observation evidence; never a player argument.
  const observations=observe(copy(f),copy(action));check(Array.isArray(observations),'Echo observations unavailable');
  const result=echo.stage(f,action,observations,s.masteryHistory),n=copy(s);
  n.masteryHistory.push(...result.addedSlices);n.progression=result.mastery;n.acquisition.revision=w.revision+1;
  return {state:n,effects:[{kind:'echo_drill_review',technique_id:action.techniqueId,qualifying_ms:result.qualifyingMs,mastery_delta:result.masteryDelta,unlocked:result.newlyAvailable,measurements:result.effects.map(e=>({slot:e.slot,start_ms:e.startMs,end_ms:e.endMs,estimates:e.measurement.estimates,unresolved:e.measurement.unresolved}))}],facts:[]};
 }
 return Object.freeze({...base,choices,advance});
}
