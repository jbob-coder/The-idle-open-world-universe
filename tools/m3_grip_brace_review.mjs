// Authored disposable combat contact; only the admitted Clock encounter may call stage.
// Reuse the existing coefficient and shared mastery accounting, never a new writer.
import {createContactBiasReview} from './contact_bias_review.mjs';
import {createPilotMasteryReview} from './pilot_mastery_review.mjs';
import {nextMasteryDaySlice} from '../docs/qa/m2_mastery_day_slice_review.mjs';
import {CALENDAR_VERSION,fromTick,toTick,MAX_TICK} from './world_calendar.mjs';
const check=(x,m='invalid Grip Bias brace')=>{if(!x)throw Error(m);};
const technique='AB-00001-N01';
export function createM3GripBraceReview(catalog,policy){
 const mastery=createPilotMasteryReview(policy),modifier=createContactBiasReview(catalog,policy);
 function prior(w){
  if(w?.world_id!=='M1A-FIX'||w.player?.actor_id!=='FIX-P'||w.player.location_id!=='LOC-0003'||w.player.transit!==null||!Number.isSafeInteger(w.now_ms)||w.now_ms<0||w.now_ms>MAX_TICK-5000)return null;
  const s=w.awakening,a=s?.acquisition,own=a?.actors?.['FIX-P'];
  if(!own||own.core!=='AB-00001')return null;
  check(a.world===w.world_id&&a.epoch===w.epoch_id&&a.revision===w.revision&&own.basicUnderstanding===true&&Number.isSafeInteger(s.awakenedAtMs)&&Array.isArray(s.masteryHistory),'foreign brace acquisition');
  const actor={actorId:'FIX-P',coreId:own.core,rank:own.potential,awakenedAtMs:s.awakenedAtMs};
  const bounds={awakenedAtMs:s.awakenedAtMs,asOfMs:w.now_ms},p=mastery.replay(own.core,own.potential,s.masteryHistory,bounds);
  check(p.core===s.progression?.core&&JSON.stringify(p.available)===JSON.stringify(s.progression.available)&&Object.keys(p.totals).length===Object.keys(s.progression.totals??{}).length&&Object.entries(p.totals).every(([k,v])=>s.progression.totals[k]===v),'brace mastery mismatch');
  return p.available.includes(technique)?{actor,bounds,history:s.masteryHistory,progress:p}:null;
 }
 function stage(w,commandId,end){
  const a=prior(w);check(a&&typeof commandId==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(commandId)&&end===w.now_ms+5000);
  // Fixture explicitly resolves sustained conscious palm contact on the solid lobby floor.
  // This is not a player-provided observation or a general physics formula.
  const contact={actorId:'FIX-P',contactId:commandId+'-C',surfaceId:'FIX-LOBBY-FLOOR',directionId:'FIX-BRACE-D',solid:true,controllable:true,maintained:true,normalLoadPresent:true,areaMm2:1000,baseCoefficientPermille:500,heldMs:5000,startMs:w.now_ms,endMs:end};
  const effect=modifier.reference(a.actor,technique,contact,a.history);check(effect.coefficientPermille===700&&effect.patchMm2===1000);
  const history=a.history.map(x=>({...x}));let cursor=contact.startMs,part=0;
  while(cursor!==null){const d=nextMasteryDaySlice({CALENDAR_VERSION,fromTick,toTick},cursor,end);history.push({id:commandId+':brace:'+part++,technique,dayStart:d.day_start_ms,start:d.start_ms,end:d.end_ms});cursor=d.next_start_ms;}
  const progression=mastery.replay(a.actor.coreId,a.actor.rank,history,{...a.bounds,asOfMs:end});
  return {masteryHistory:history,progression,mastery_delta:progression.core-a.progress.core,unlocked:progression.available.filter(x=>!a.progress.available.includes(x))};
 }
 return Object.freeze({available:w=>prior(w)!==null,stage});
}
