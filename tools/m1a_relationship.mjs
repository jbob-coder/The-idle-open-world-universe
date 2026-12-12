// Review-only directed relationship evidence. The trusted gateway supplies
// causally validated receipts. Never serialize or expose this private projection
// to another actor. The journal remains the durable evidence and rewind source.
import {MAX_TICK} from './world_calendar.mjs';
const SOCIAL=new Set(['GREET','GREET_AGAIN','TALK']);
const DAY=86400000;
const tick=x=>Number.isSafeInteger(x)&&x>=0&&x<=MAX_TICK;
export function openB2Relationship(npc,expectedEpoch='E1'){
 if(typeof expectedEpoch!=='string'||!/^[A-Za-z0-9_-]{1,40}$/.test(expectedEpoch)||npc?.world_id!=='M1A-FIX'||npc.epoch_id!==expectedEpoch||npc.actor_id!=='FIX-W'||!tick(npc.opening_ms))throw Error('invalid relationship scope');
 return Object.freeze({policy:'b2-relationship-review-v1',world_id:npc.world_id,epoch_id:npc.epoch_id,recipient_id:npc.actor_id,
   visitor:'LOBBY-VISITOR',familiarity:0,rapport:0,familiarity_evidence:null,last_rapport_evidence:null,last_rapport_day:null,last_rapport_ms:null,
   last_end_ms:npc.opening_ms,last_receipt_id:null});
}
export function advanceB2Relationship(prior,r){
 if(prior?.policy!=='b2-relationship-review-v1'||!SOCIAL.has(r?.source_row_id)||r.world_id!==prior.world_id||
    r.epoch_id!==prior.epoch_id||r.actor_id!=='FIX-P'||prior.recipient_id!=='FIX-W'||prior.visitor!=='LOBBY-VISITOR'||
    !tick(r.start_ms)||!tick(r.end_ms)||r.start_ms<prior.last_end_ms||r.end_ms<=r.start_ms||
    typeof r.receipt_id!=='string'||!/^RCPT-[A-Za-z0-9_-]{1,40}$/.test(r.receipt_id)||r.receipt_id===prior.last_receipt_id||
    !['completed','refused','failed_actual'].includes(r.outcome)||
    (r.outcome==='failed_actual'?r.visible_counterparty_response!==null:
     r.visible_counterparty_response?.source_id!=='LOBBY-PERSON'||typeof r.visible_counterparty_response?.text!=='string'))
   throw Error('invalid relationship evidence');
 const next={...prior,last_end_ms:r.end_ms,last_receipt_id:r.receipt_id};
 // An audible greeting reply establishes recognition, not approval or trust.
 if(r.source_row_id!=='TALK'&&r.visible_counterparty_response!==null&&prior.familiarity===0){
   next.familiarity=1;next.familiarity_evidence=r.receipt_id;
 }
 // One accepted conversation per fictional civil day yields rapport evidence.
 // Refusal never penalizes either dimension. Earlier evidence remains in receipts.
 const day=Math.floor(r.end_ms/DAY);
 if(r.source_row_id==='TALK'&&r.outcome==='completed'&&day!==prior.last_rapport_day){
   next.rapport++;next.last_rapport_day=day;next.last_rapport_ms=r.end_ms;next.last_rapport_evidence=r.receipt_id;
 }
 return Object.freeze(next);
}
export function b2RelationshipPreview(state,row,end){
 if(!SOCIAL.has(row))return null;
 if(state?.policy!=='b2-relationship-review-v1'||!tick(end)||end<state.last_end_ms)throw Error('invalid relationship preview');
 if(row==='TALK')return state.last_rapport_day===Math.floor(end/DAY)?
   'Rapport +0 (today’s conversation evidence already counted). The person may refuse.':
   'Rapport +1 if the conversation is accepted; +0 if refused or unsuccessful.';
 return state.familiarity===1?'Familiarity +0 (already recognized). A reply is not guaranteed.':
   'Familiarity +1 if the person replies; +0 if no reply. This is recognition, not friendship.';
}

// Read-only outcome feedback from the same relationship reducer used by Clock.
// Input is the controller's validated actor-scoped history, never private NPC state.
// No totals, private identity, new reward, or saved receipt mutation.
export function projectB2RelationshipFeedback(view,segments,expectedEpoch='E1'){
 if(view?.world_id!=='M1A-FIX'||view.epoch_id!==expectedEpoch||view.actor_id!=='FIX-P'||!tick(view.now_ms)||!Number.isSafeInteger(view.actor_visible_revision)||view.actor_visible_revision<0||!Array.isArray(segments)||segments.length!==view.actor_visible_revision)return null;
 try{
  const feedback=new Map(),seen=new Set(),keys=new Set();let state=null,through=null;
  for(let i=0;i<segments.length;i++){
   const segment=segments[i],r=JSON.parse(segment.receipt_bytes);
   if(typeof segment.key!=='string'||keys.has(segment.key)||typeof r.receipt_id!=='string'||seen.has(r.receipt_id)||r.world_id!==view.world_id||r.epoch_id!==view.epoch_id||r.actor_id!==view.actor_id||r.resulting_public_head?.actor_visible_revision!==i+1||r.source_choice_id!==r.source_row_id+'-'+i||!tick(r.start_ms)||!tick(r.end_ms)||r.end_ms<=r.start_ms||r.end_ms>view.now_ms||(through!==null&&r.start_ms!==through))return null;
   keys.add(segment.key);seen.add(r.receipt_id);through=r.end_ms;
   if(state===null)state=openB2Relationship({world_id:view.world_id,epoch_id:view.epoch_id,actor_id:'FIX-W',opening_ms:r.start_ms},expectedEpoch);
   if(!SOCIAL.has(r.source_row_id))continue;
   if(r.content_version!=='m1a-demo-v1')return null;
   const next=advanceB2Relationship(state,r);
   const delta=r.source_row_id==='TALK'?next.rapport-state.rapport:next.familiarity-state.familiarity;
   const label=r.source_row_id==='TALK'?'Rapport':'Familiarity';
   feedback.set(segment.key,label+' +'+delta+(label==='Familiarity'&&delta===1?' (recognition, not friendship).':'.'));
   state=next;
  }
  if(through!==null&&through!==view.now_ms)return null;
  return feedback;
 }catch{return null;}
}
