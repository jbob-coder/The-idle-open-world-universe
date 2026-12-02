// Private diagnostic only. Caller must first validate the complete fixture root
// through the causal gateway and NPC clock audit. Never pass this projection to
// an admission/appointment reducer as authority or expose it in ActorView.
import {projectActorOccupancy} from './actor_occupancy_reference.mjs';
import {conversationWindow} from './m1a_conversation.mjs';
import {isMinuteWait,validMinuteWaitReceipt} from './b2_wait.mjs';
const ok=(v,m)=>{if(!v)throw Error(m)};
export function auditB2Occupancy(root){
 const w=root?.world,n=w?.npc,c=w?.npc_clock;
 ok(root?.format==='m1a-demo-gateway-v1'&&root.seed==='M1A-FIXTURE-clock-v1'&&
    w?.version==='m1a-clock-review-v1'&&w.world_id==='M1A-FIX'&&w.epoch_id==='E1'&&
    root.world_id===w.world_id&&w.player?.actor_id==='FIX-P'&&n?.actor_id==='FIX-W'&&
    n.world_id===w.world_id&&n.epoch_id===w.epoch_id&&c?.actor_id===n.actor_id&&
    c.observed_ms===w.now_ms&&Array.isArray(n.allocations)&&Array.isArray(root.receipts)&&
    root.revision===w.revision&&root.receipts.length===w.revision,'invalid clock occupancy input');
 const scope={world_id:w.world_id,epoch_id:w.epoch_id},rows=[],sources=new Map();
 const add=(kind,key,start_ms,end_ms,ids,source)=>{
   // Labels are deterministic diagnostic references to existing causal evidence.
   // They are NOT independently recorded participant consent events.
   const activity_id=kind+'-'+key;
   rows.push({...scope,activity_id,event_id:'AUDIT-'+activity_id,kind,start_ms,end_ms,
     participants:ids.map(actor_id=>({actor_id,authority_evidence_id:kind+'-'+actor_id+'-'+key}))});
   ok(!sources.has(activity_id),'duplicate diagnostic interval');
   sources.set(activity_id,source);
 };
 for(const a of n.allocations){
   ok(a.agreement_id===n.agreement?.id&&a.eligible_elapsed_ms===a.end_ms-a.start_ms&&
      typeof a.causal_event_id==='string'&&a.start_ms>=n.opening_ms&&a.end_ms<=c.closed_ms,'invalid work allocation diagnostic');
   add('work',a.causal_event_id,a.start_ms,a.end_ms,[n.actor_id],a.causal_event_id);
 }
 let end=n.opening_ms;
 for(const [i,item] of root.receipts.entries()){
   const r=item?.receipt,revision=i+1;
   ok(r?.world_id===w.world_id&&r.epoch_id===w.epoch_id&&r.actor_id===w.player.actor_id&&
     r.resulting_public_head?.actor_visible_revision===revision&&r.start_ms===end&&
     Number.isSafeInteger(r.end_ms)&&r.end_ms>r.start_ms&&r.end_ms<=w.now_ms&&
     typeof r.receipt_id==='string'&&r.receipt_id==='RCPT-'+item.command_id,'invalid receipt diagnostic');
   end=r.end_ms;
   // Each movement interval occupies the player even if the route remains paused.
   if(['TRAVEL','RETURN','RESUME'].includes(r.source_row_id)){
     ok(['completed','interrupted'].includes(r.outcome)&&r.end_ms-r.start_ms===3000,'invalid movement diagnostic');
     add('travel',String(revision),r.start_ms,r.end_ms,[r.actor_id],r.receipt_id);
   }else if(r.source_row_id==='TALK'){
     const interval=conversationWindow(n.opening_ms,r.start_ms);
     ok(interval.end===r.end_ms&&['completed','refused','failed_actual'].includes(r.outcome),'invalid conversation diagnostic');
     if(r.outcome==='completed')add('conversation',String(revision),interval.begin,interval.end,[r.actor_id,n.actor_id],r.receipt_id);
   }else if(isMinuteWait(r.source_row_id)){
     // Same passive interval as short WAIT; NPC allocations above still apply.
     ok(validMinuteWaitReceipt(r),'invalid minute wait diagnostic');
   }else ok(['WAIT','LOOK','GREET','GREET_AGAIN'].includes(r.source_row_id),'unsupported diagnostic receipt row');
 }
 ok(end===w.now_ms,'invalid occupancy head');
 const result=projectActorOccupancy(scope,rows,w.now_ms);
 // Return evidence-linked interval summaries, deliberately not the authority-shaped
 // participant references used for the internal overlap check.
 return Object.freeze({kind:'private-b2-occupancy-diagnostic-v1',intervals:Object.freeze(result.activities.map(a=>Object.freeze({
   kind:a.kind,start_ms:a.start_ms,end_ms:a.end_ms,actors:Object.freeze(a.participants.map(p=>p.actor_id)),
   source_id:sources.get(a.activity_id)
 })))});
}
