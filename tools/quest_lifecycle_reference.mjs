// Review-only GS-QUEST-001 projection. Inputs are coordinator-admitted facts,
// NOT player commands or proof of eligibility. No wall clock, rewards, or mutation.
import {MAX_TICK} from './world_calendar.mjs';
import {conversationWindow,replayM1aConversation} from './m1a_conversation.mjs';
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const tick=x=>Number.isSafeInteger(x)&&x>=0&&x<=MAX_TICK;
const ok=(v,m)=>{if(!v)throw Error(m)};
const exact=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const scope=['world_id','epoch_id','actor_id','instance_id'];
const base=[...scope,'event_id','kind','at_ms','evidence_id'];
const extra={accept:['complete_by_ms'],appointment_accept:['version','counterparty_id','location_id','starts_ms','complete_by_ms'],resolve:['outcome'],appointment_resolve:['version','accept_event_id','counterparty_id','location_id','request_ms','occupied_start_ms','outcome'],close:['reason']};
const fingerprint=(x,keys)=>JSON.stringify(keys.map(k=>x[k]));
export function projectQuestLifecycle(offer,facts,now_ms){
 const fields=[...scope,'definition_id','offer_event_id','offered_ms','accept_by_ms','prior_instance_id'];
 ok(exact(offer,fields)&&[...scope,'definition_id','offer_event_id'].every(k=>id(offer[k]))&&
   tick(offer.offered_ms)&&tick(now_ms)&&now_ms>=offer.offered_ms&&
   (offer.accept_by_ms===null||(tick(offer.accept_by_ms)&&offer.accept_by_ms>offer.offered_ms))&&
   (offer.prior_instance_id===null||(id(offer.prior_instance_id)&&offer.prior_instance_id!==offer.instance_id))&&Array.isArray(facts),
   'invalid quest offer or clock');
 let status='available',accepted_ms=null,complete_by_ms=null,terminal_ms=null,terminal_evidence_id=null,terminal_reason=null;
 let accepted_event_id=null,acceptance_evidence_id=null,terminal_event_id=null,appointment=null;
 let last=offer.offered_ms;
 const seen=new Map();
 function expire(at){
   const deadline=status==='available'?offer.accept_by_ms:status==='accepted'?complete_by_ms:null;
   if(deadline!==null&&at>=deadline){status='expired';terminal_ms=deadline;terminal_reason='deadline';}
 }
 for(const fact of facts){
   const kind=fact?.kind;
   ok(Object.hasOwn(extra,kind),'invalid quest fact kind');
   const keys=[...base,...extra[kind]];
   ok(exact(fact,keys)&&scope.every(k=>fact[k]===offer[k])&&id(fact.event_id)&&
     fact.event_id!==offer.offer_event_id&&id(fact.evidence_id)&&tick(fact.at_ms)&&
     fact.at_ms>=offer.offered_ms&&fact.at_ms<=now_ms,'invalid quest fact or scope');
   const mark=fingerprint(fact,keys);
   if(seen.has(fact.event_id)){ok(seen.get(fact.event_id)===mark,'divergent quest event identity');continue;}
   ok(fact.at_ms>=last,'quest facts out of order');
   expire(fact.at_ms);
   ok(status==='available'||status==='accepted','quest already terminal');
   if(kind==='accept'||kind==='appointment_accept'){
     ok(status==='available'&&(fact.complete_by_ms===null||
       (tick(fact.complete_by_ms)&&fact.complete_by_ms>fact.at_ms)),'invalid quest acceptance');
     if(kind==='appointment_accept'){
       ok(fact.version==='appointment-review-v1'&&id(fact.counterparty_id)&&fact.counterparty_id!==offer.actor_id&&id(fact.location_id)&&
         tick(fact.starts_ms)&&fact.starts_ms>=fact.at_ms&&tick(fact.complete_by_ms)&&fact.starts_ms<fact.complete_by_ms,'invalid appointment acceptance');
       appointment=Object.freeze({...Object.fromEntries(scope.map(k=>[k,offer[k]])),version:fact.version,accept_event_id:fact.event_id,consent_evidence_id:fact.evidence_id,counterparty_id:fact.counterparty_id,location_id:fact.location_id,starts_ms:fact.starts_ms,ends_ms:fact.complete_by_ms});
     }
     status='accepted';accepted_ms=fact.at_ms;complete_by_ms=fact.complete_by_ms;
     accepted_event_id=fact.event_id;acceptance_evidence_id=fact.evidence_id;
   }else if(kind==='resolve'||kind==='appointment_resolve'){
     ok(status==='accepted'&&['completed','refused','failed_actual'].includes(fact.outcome),'invalid quest resolution');
     if(appointment){
       ok(kind==='appointment_resolve'&&fact.version===appointment.version&&fact.accept_event_id===appointment.accept_event_id&&
         fact.counterparty_id===appointment.counterparty_id&&fact.location_id===appointment.location_id&&
         tick(fact.request_ms)&&fact.request_ms>=appointment.starts_ms&&tick(fact.occupied_start_ms)&&
         fact.occupied_start_ms>=fact.request_ms&&fact.occupied_start_ms<fact.at_ms&&
         fact.at_ms<appointment.ends_ms&&fact.outcome==='completed','invalid appointment resolution');
     }else ok(kind==='resolve','appointment resolution requires appointment acceptance');
     status=fact.outcome==='completed'?'completed':'closed';
     terminal_ms=fact.at_ms;terminal_event_id=fact.event_id;terminal_evidence_id=fact.evidence_id;terminal_reason=fact.outcome;
   }else{
     ok(['cancelled','eligibility_lost','counterparty_unavailable'].includes(fact.reason),'invalid quest closure');
     status='closed';terminal_ms=fact.at_ms;terminal_event_id=fact.event_id;terminal_evidence_id=fact.evidence_id;terminal_reason=fact.reason;
   }
   last=fact.at_ms;seen.set(fact.event_id,mark);
 }
 expire(now_ms);
 return Object.freeze({...offer,status,accepted_ms,accepted_event_id,acceptance_evidence_id,complete_by_ms,terminal_ms,terminal_event_id,terminal_evidence_id,terminal_reason,
   active_deadline_ms:status==='available'?offer.accept_by_ms:status==='accepted'?complete_by_ms:null,...(appointment?{appointment}:{})});
}


// Review-only appointment completion admission for the existing B2 fixture.
// The caller supplies coordinator-admitted facts (including the full accepted schedule), actor location, command
// identity and audited NPC allocations. This is NOT a client endpoint, scheduler,
// persisted checkpoint, or authority to grant a quest from ordinary TALK.
// Existing projectQuestLifecycle remains the only lifecycle projection.
export function reviewAppointmentCompletion(offer,facts,schedule,attempt,npc,prior){
 const fields=[...scope,'version','accept_event_id','consent_evidence_id','counterparty_id','location_id','starts_ms','ends_ms'];
 ok(exact(schedule,fields)&&schedule.version==='appointment-review-v1'&&scope.every(k=>schedule[k]===offer[k])&&
   ['accept_event_id','consent_evidence_id','counterparty_id','location_id'].every(k=>id(schedule[k]))&&
   tick(schedule.starts_ms)&&tick(schedule.ends_ms)&&schedule.starts_ms<schedule.ends_ms,'invalid appointment schedule');
 const keys=[...scope,'kind','event_id','evidence_id','counterparty_id','location_id','request_ms','resolution_ms'];
 ok(exact(attempt,keys)&&attempt.kind==='appointment-attend'&&scope.every(k=>attempt[k]===schedule[k])&&
   id(attempt.event_id)&&id(attempt.evidence_id)&&attempt.counterparty_id===schedule.counterparty_id&&
   attempt.location_id===schedule.location_id&&tick(attempt.request_ms)&&tick(attempt.resolution_ms)&&
   attempt.resolution_ms>attempt.request_ms,'invalid appointment attempt');
 ok(npc?.world_id===schedule.world_id&&npc.epoch_id===schedule.epoch_id&&npc.actor_id===schedule.counterparty_id&&
   npc.location_id===schedule.location_id&&Array.isArray(npc.allocations),'invalid appointment NPC scope');
 const current=projectQuestLifecycle(offer,facts,attempt.request_ms);
 ok(current.status==='accepted'&&current.accepted_event_id===schedule.accept_event_id&&
   current.acceptance_evidence_id===schedule.consent_evidence_id&&current.appointment&&
   fields.every(k=>current.appointment[k]===schedule[k]),'appointment consent or lifecycle mismatch');
 ok(attempt.event_id!==offer.offer_event_id&&!facts.some(f=>f.event_id===attempt.event_id),'appointment event already used');
 const window=conversationWindow(npc.opening_ms,attempt.request_ms);
 ok(attempt.request_ms>=schedule.starts_ms&&window.begin>=schedule.starts_ms&&
   window.end===attempt.resolution_ms&&window.end<schedule.ends_ms,'appointment outside attendance window');
 const result=replayM1aConversation(npc,attempt.request_ms,attempt.resolution_ms,prior);
 if(result.outcome!=='completed')return {fact:null,projection:projectQuestLifecycle(offer,facts,attempt.resolution_ms),conversation:result};
 ok(result.occupied?.start_ms===window.begin&&result.occupied.end_ms===window.end,'invalid appointment occupancy');
 const fact={...Object.fromEntries(scope.map(k=>[k,schedule[k]])),event_id:attempt.event_id,kind:'appointment_resolve',at_ms:window.end,evidence_id:attempt.evidence_id,version:schedule.version,accept_event_id:schedule.accept_event_id,counterparty_id:schedule.counterparty_id,location_id:schedule.location_id,request_ms:attempt.request_ms,occupied_start_ms:window.begin,outcome:'completed'};
 return {fact,projection:projectQuestLifecycle(offer,[...facts,fact],window.end),conversation:result};
}
