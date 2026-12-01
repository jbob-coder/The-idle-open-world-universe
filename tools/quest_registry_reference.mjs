// Review-only collection of coordinator-admitted, actor-visible opportunities.
// Not an admission, recurrence scheduler, save authority or reward mechanism.
import {projectQuestLifecycle} from './quest_lifecycle_reference.mjs';
import {MAX_TICK} from './world_calendar.mjs';
const fields=['world_id','epoch_id','actor_id'];
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const exact=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const ok=(v,m)=>{if(!v)throw Error(m)};
const compare=(a,b)=>a<b?-1:a>b?1:0;
export function projectQuestRegistry(scope,instances,now_ms){
 ok(exact(scope,fields)&&fields.every(k=>id(scope[k]))&&Array.isArray(instances)&&
   Number.isSafeInteger(now_ms)&&now_ms>=0&&now_ms<=MAX_TICK,'invalid quest registry scope or clock');
 const byId=new Map(), eventOwners=new Map(), successors=new Set();
 for(const entry of instances){
   ok(exact(entry,['offer','facts'])&&fields.every(k=>entry.offer?.[k]===scope[k]),'foreign quest registry instance');
   const state=projectQuestLifecycle(entry.offer,entry.facts,now_ms);
   ok(!byId.has(state.instance_id),'duplicate quest instance');
   byId.set(state.instance_id,state);
   // Duplicate exact event replay inside one instance is already validated by
   // the lifecycle reducer. Reusing its event ID in another instance is invalid.
   for(const event of [state.offer_event_id,...entry.facts.map(f=>f.event_id)]){
     ok(!eventOwners.has(event)||eventOwners.get(event)===state.instance_id,'cross-instance quest event identity');
     eventOwners.set(event,state.instance_id);
   }
 }
 for(const state of byId.values()){
   if(state.prior_instance_id===null)continue;
   const previous=byId.get(state.prior_instance_id);
   // This first reference supports recurring missed/closed opportunities only.
   // A new offer must still be independently admitted by the world authority.
   ok(previous&&previous.definition_id===state.definition_id&&
      ['expired','closed'].includes(previous.status)&&previous.terminal_ms<=state.offered_ms&&
      previous.offered_ms<=state.offered_ms,'invalid quest recurrence lineage');
   ok(!successors.has(previous.instance_id),'multiple successors for one quest instance');
   successors.add(previous.instance_id);
 }
 // Equal-time cancellation and re-offer are allowed by the lifecycle contract.
 // Detect lineage cycles independently of chronology, including equal-time cycles.
 const settled=new Set();
 for(const state of byId.values()){
   const chain=new Set();let current=state;
   while(current&&!settled.has(current.instance_id)){
     ok(!chain.has(current.instance_id),'cyclic quest recurrence lineage');
     chain.add(current.instance_id);
     current=current.prior_instance_id===null?null:byId.get(current.prior_instance_id);
   }
   for(const key of chain)settled.add(key);
 }
 const ordered=[...byId.values()].sort((a,b)=>a.offered_ms-b.offered_ms||compare(a.instance_id,b.instance_id));
 const active=ordered.filter(s=>s.status==='available'||s.status==='accepted');
 const history=ordered.filter(s=>s.status!=='available'&&s.status!=='accepted');
 const deadlines=active.filter(s=>s.active_deadline_ms!==null).map(s=>Object.freeze({
   instance_id:s.instance_id,definition_id:s.definition_id,phase:s.status==='available'?'acceptance':'completion',
   deadline_ms:s.active_deadline_ms,remaining_ms:s.active_deadline_ms-now_ms
 })).sort((a,b)=>a.deadline_ms-b.deadline_ms||compare(a.instance_id,b.instance_id));
 return Object.freeze({active:Object.freeze(active),history:Object.freeze(history),deadlines:Object.freeze(deadlines)});
}
