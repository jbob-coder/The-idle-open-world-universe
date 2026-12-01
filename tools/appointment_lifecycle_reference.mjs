// Review-only appointment lifecycle from coordinator-admitted facts.
// An agreement does not reserve time or prove future NPC cooperation.
import {MAX_TICK} from './world_calendar.mjs';
import {projectActorOccupancy} from './actor_occupancy_reference.mjs';
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const tick=x=>Number.isSafeInteger(x)&&x>=0&&x<=MAX_TICK;
const exact=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const ok=(v,m)=>{if(!v)throw Error(m)};
const fields=['world_id','epoch_id','appointment_id','agreement_event_id','agreed_ms','start_ms','end_ms','location_id','participants'];
const common=['world_id','epoch_id','appointment_id','event_id','kind','at_ms'];
const extras={attend:['activity_id','location_id'],cancel:['actor_id','authority_evidence_id']};
export function projectAppointmentLifecycle(agreement,facts,activities,now_ms){
 ok(exact(agreement,fields)&&['world_id','epoch_id','appointment_id','agreement_event_id','location_id'].every(k=>id(agreement[k]))&&
   tick(agreement.agreed_ms)&&tick(agreement.start_ms)&&tick(agreement.end_ms)&&tick(now_ms)&&
   agreement.agreed_ms<=now_ms&&agreement.agreed_ms<agreement.start_ms&&agreement.start_ms<agreement.end_ms&&
   Array.isArray(agreement.participants)&&agreement.participants.length===2&&Array.isArray(facts),'invalid appointment agreement');
 const people=agreement.participants.map(p=>{
   ok(exact(p,['actor_id','consent_evidence_id'])&&id(p.actor_id)&&id(p.consent_evidence_id),'invalid appointment consent');
   return Object.freeze({actor_id:p.actor_id,consent_evidence_id:p.consent_evidence_id});
 }).sort((a,b)=>a.actor_id<b.actor_id?-1:a.actor_id>b.actor_id?1:0);
 ok(people[0].actor_id!==people[1].actor_id&&people[0].consent_evidence_id!==people[1].consent_evidence_id,'distinct participant consent required');
 const scope={world_id:agreement.world_id,epoch_id:agreement.epoch_id};
 const occupancy=projectActorOccupancy(scope,activities,now_ms);
 const byActivity=new Map(occupancy.activities.map(a=>[a.activity_id,a]));
 const activityEvents=new Set(occupancy.activities.map(a=>a.event_id));
 ok(!activityEvents.has(agreement.agreement_event_id),'agreement event aliases activity');
 const seen=new Map(),early=[];
 let last=agreement.agreed_ms,terminal=null,fulfillment=null;
 for(const f of facts){
   ok(f&&Object.hasOwn(extras,f.kind),'invalid appointment fact kind');
   const keys=[...common,...extras[f.kind]];
   ok(exact(f,keys)&&['world_id','epoch_id','appointment_id'].every(k=>f[k]===agreement[k])&&
     id(f.event_id)&&f.event_id!==agreement.agreement_event_id&&tick(f.at_ms)&&
     f.at_ms>=agreement.agreed_ms&&f.at_ms<=now_ms,'invalid appointment fact scope or time');
   const mark=JSON.stringify(keys.map(k=>f[k]));
   if(seen.has(f.event_id)){ok(seen.get(f.event_id)===mark,'divergent appointment event');continue;}
   ok(f.at_ms>=last&&!terminal,'appointment fact after terminal or out of order');
   if(f.kind==='attend'){
     const a=byActivity.get(f.activity_id);
     ok(id(f.activity_id)&&a&&a.kind==='conversation'&&a.event_id===f.event_id&&a.end_ms===f.at_ms&&
       f.location_id===agreement.location_id&&a.start_ms>=agreement.agreed_ms&&
       a.participants.every((p,i)=>p.actor_id===people[i].actor_id),'attendance lacks admitted matching conversation');
     // An early meeting is useful evidence but never consumes the scheduled one.
     if(a.end_ms<=agreement.start_ms)early.push(a.activity_id);
     else{
       ok(a.start_ms>=agreement.start_ms&&a.end_ms<=agreement.end_ms,'conversation outside appointment window');
       fulfillment=a.activity_id;terminal={status:'completed',at_ms:f.at_ms,event_id:f.event_id};
     }
   }else{
     ok(!activityEvents.has(f.event_id)&&f.at_ms<agreement.end_ms&&
       people.some(p=>p.actor_id===f.actor_id)&&id(f.authority_evidence_id),'invalid appointment cancellation');
     terminal={status:'cancelled',at_ms:f.at_ms,event_id:f.event_id};
   }
   last=f.at_ms;seen.set(f.event_id,mark);
 }
 const status=terminal?.status??(now_ms>=agreement.end_ms?'missed':now_ms>=agreement.start_ms?'due':'scheduled');
 return Object.freeze({appointment_id:agreement.appointment_id,world_id:scope.world_id,epoch_id:scope.epoch_id,
   location_id:agreement.location_id,agreed_ms:agreement.agreed_ms,start_ms:agreement.start_ms,end_ms:agreement.end_ms,
   participants:Object.freeze(people),status,early_activity_ids:Object.freeze(early),fulfillment_activity_id:fulfillment,
   terminal_ms:terminal?.at_ms??(status==='missed'?agreement.end_ms:null),terminal_event_id:terminal?.event_id??null});
}
