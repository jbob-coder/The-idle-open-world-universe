// Review-only GS-QUEST-001 projection. Inputs are coordinator-admitted facts,
// NOT player commands or proof of eligibility. No wall clock, rewards, or mutation.
import {MAX_TICK} from './world_calendar.mjs';
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const tick=x=>Number.isSafeInteger(x)&&x>=0&&x<=MAX_TICK;
const ok=(v,m)=>{if(!v)throw Error(m)};
const exact=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const scope=['world_id','epoch_id','actor_id','instance_id'];
const base=[...scope,'event_id','kind','at_ms','evidence_id'];
const extra={accept:['complete_by_ms'],resolve:['outcome'],close:['reason']};
const fingerprint=(x,keys)=>JSON.stringify(keys.map(k=>x[k]));
export function projectQuestLifecycle(offer,facts,now_ms){
 const fields=[...scope,'definition_id','offer_event_id','offered_ms','accept_by_ms','prior_instance_id'];
 ok(exact(offer,fields)&&[...scope,'definition_id','offer_event_id'].every(k=>id(offer[k]))&&
   tick(offer.offered_ms)&&tick(now_ms)&&now_ms>=offer.offered_ms&&
   (offer.accept_by_ms===null||(tick(offer.accept_by_ms)&&offer.accept_by_ms>offer.offered_ms))&&
   (offer.prior_instance_id===null||(id(offer.prior_instance_id)&&offer.prior_instance_id!==offer.instance_id))&&Array.isArray(facts),
   'invalid quest offer or clock');
 let status='available',accepted_ms=null,complete_by_ms=null,terminal_ms=null,terminal_evidence_id=null,terminal_reason=null;
 let accepted_event_id=null,acceptance_evidence_id=null,terminal_event_id=null;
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
   if(kind==='accept'){
     ok(status==='available'&&(fact.complete_by_ms===null||
       (tick(fact.complete_by_ms)&&fact.complete_by_ms>fact.at_ms)),'invalid quest acceptance');
     status='accepted';accepted_ms=fact.at_ms;complete_by_ms=fact.complete_by_ms;
     accepted_event_id=fact.event_id;acceptance_evidence_id=fact.evidence_id;
   }else if(kind==='resolve'){
     ok(status==='accepted'&&['completed','refused','failed_actual'].includes(fact.outcome),'invalid quest resolution');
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
   active_deadline_ms:status==='available'?offer.accept_by_ms:status==='accepted'?complete_by_ms:null});
}
