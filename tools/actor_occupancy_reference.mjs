// Review-only validation of admitted exclusive actor activities.
// No scheduling authority, consent inference, persistence, or automatic reservation.
import {MAX_TICK} from './world_calendar.mjs';
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const tick=x=>Number.isSafeInteger(x)&&x>=0&&x<=MAX_TICK;
const exact=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const ok=(v,m)=>{if(!v)throw Error(m)};
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const kinds={work:1,travel:1,conversation:2};
const fields=['world_id','epoch_id','activity_id','event_id','kind','start_ms','end_ms','participants'];
export function projectActorOccupancy(scope,activities,now_ms){
 ok(exact(scope,['world_id','epoch_id'])&&id(scope.world_id)&&id(scope.epoch_id)&&tick(now_ms)&&Array.isArray(activities),'invalid occupancy scope or clock');
 const events=new Map(),byActivity=new Map(),actors=new Map();
 for(const input of activities){
   ok(exact(input,fields)&&input.world_id===scope.world_id&&input.epoch_id===scope.epoch_id&&
     id(input.activity_id)&&id(input.event_id)&&Object.hasOwn(kinds,input.kind)&&
     tick(input.start_ms)&&tick(input.end_ms)&&input.start_ms<input.end_ms&&input.end_ms<=now_ms&&
     Array.isArray(input.participants)&&input.participants.length===kinds[input.kind],'invalid admitted activity');
   const participants=input.participants.map(p=>{
     ok(exact(p,['actor_id','authority_evidence_id'])&&id(p.actor_id)&&id(p.authority_evidence_id),'invalid participant authority');
     return Object.freeze({actor_id:p.actor_id,authority_evidence_id:p.authority_evidence_id});
   }).sort((a,b)=>cmp(a.actor_id,b.actor_id));
   ok(new Set(participants.map(p=>p.actor_id)).size===participants.length,'duplicate activity participant');
   // Conversation requires separate participant-bound evidence references.
   // Actual evidence ownership/consent must be verified by the coordinator.
   ok(new Set(participants.map(p=>p.authority_evidence_id)).size===participants.length,'shared participant authority');
   const value=Object.freeze({...Object.fromEntries(fields.filter(k=>k!=='participants').map(k=>[k,input[k]])),participants:Object.freeze(participants)});
   const bytes=JSON.stringify(value);
   if(events.has(value.event_id)){ok(events.get(value.event_id)===bytes,'divergent occupancy event');continue;}
   ok(!byActivity.has(value.activity_id),'duplicate activity identity');
   events.set(value.event_id,bytes);byActivity.set(value.activity_id,value);
   for(const p of participants){
     if(!actors.has(p.actor_id))actors.set(p.actor_id,[]);
     actors.get(p.actor_id).push(value);
   }
 }
 const byTime=(a,b)=>a.start_ms-b.start_ms||a.end_ms-b.end_ms||cmp(a.activity_id,b.activity_id);
 for(const intervals of actors.values()){
   intervals.sort(byTime);
   for(let i=1;i<intervals.length;i++)ok(intervals[i-1].end_ms<=intervals[i].start_ms,'overlapping exclusive actor activity');
 }
 return Object.freeze({activities:Object.freeze([...byActivity.values()].sort(byTime)),actor_count:actors.size});
}
