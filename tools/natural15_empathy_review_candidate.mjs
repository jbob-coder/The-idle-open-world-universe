// Review only: consume host-authenticated, current player-visible cue evidence.
// No private motive projection, forced consent, new memory writer or Clock mutation.
import {MAX_TICK} from './world_calendar.mjs';
import {empathyObservationVersion,validEmpathyObservationReceipt} from './natural15_empathy_observation.mjs';
export {empathyObservationVersion};
import {evaluateNaturalRequirement} from './natural_attributes_v10.mjs';
import {resolveM1aConversation,conversationWindow} from './m1a_conversation.mjs';
import {decideNpcReference} from './npc_cognition_reference.mjs';
const exact=(x,k)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(x);
const dims=(v={})=>({safety:0,resources:0,growth:0,connection:0,duty:0,rest:0,...v});
export const empathyRow='ASK_IF_NEEDS_SPACE';
export const empathyReviewVersion='natural15-empathy-cue-review-v1';
export function reviewEmpathy(values,npc,knowledge,ctx){
 if(!exact(ctx,['world_id','epoch_id','encounter_id','actor_id','subject_id','revision','now','location_id','present','can_communicate'])||![ctx.world_id,ctx.epoch_id,ctx.encounter_id,ctx.actor_id,ctx.subject_id].every(id)||ctx.epoch_id==='E1'||ctx.actor_id!=='FIX-P'||ctx.subject_id!=='FIX-W'||ctx.world_id!==npc?.world_id||ctx.epoch_id!==npc.epoch_id||ctx.subject_id!==npc.actor_id||!Number.isSafeInteger(ctx.revision)||ctx.revision<0||!Number.isSafeInteger(ctx.now)||ctx.now<npc.opening_ms||typeof ctx.present!=='boolean'||typeof ctx.can_communicate!=='boolean')throw Error('invalid empathy context');
 const trained=evaluateNaturalRequirement(values,{kind:'minimum',attribute_id:'empathy',minimum:5});
 if(!ctx.present||!ctx.can_communicate||ctx.location_id!=='LOC-0003'||npc.location_id!==ctx.location_id||npc.condition?.life_status!=='living')return null;
 if(knowledge?.schema_version!=='0.1-proposal'||knowledge.world_id!==ctx.world_id||knowledge.actor_id!==ctx.actor_id||knowledge.as_of_tick!==ctx.now||!Array.isArray(knowledge.observations))throw Error('invalid cue projection');
 // The encounter key is scoped to an authenticated epoch and subject. The
 // host must also bind ctx.revision and current observation to the same Clock.
 const key='cue:'+ctx.epoch_id+':'+ctx.encounter_id+':'+ctx.subject_id;
 const facts=[];
 for(const o of knowledge.observations){
  if(!Array.isArray(o?.claims)||!Number.isSafeInteger(o.acquired_tick)||o.acquired_tick<0||o.acquired_tick>ctx.now)throw Error('invalid cue observation');
  if(o.channel==='direct'&&o.acquired_tick===ctx.now)for(const c of o.claims)if(c.key===key)facts.push(c.value);
 }
 if(!facts.length||facts.some(v=>v!=='steps-back-and-pauses'))return null;
 return Object.freeze({observation:'They step back and pause.',interpretation:trained?'They may want a little space.':null,choice:trained?empathyRow:null});
}
export function resolveEmpathy(values,npc,knowledge,ctx,prior,workReserved,end){
 const view=reviewEmpathy(values,npc,knowledge,ctx);
 if(view?.choice!==empathyRow)throw Error('empathy response unavailable');
 const base=resolveM1aConversation(npc,ctx.now,end,prior,workReserved);
 if(base.outcome!=='completed')return base;
 const {begin}=conversationWindow(npc.opening_ms,ctx.now);
 // NPC responds independently. No private goal, diagnosis or motive is published.
 const profile={world_id:npc.world_id,actor_id:npc.actor_id,actor_revision:0,now:begin,life_status:'active',risk_aversion:0,stress:0,needs:dims(),values:dims({connection:4,rest:npc.goals.includes('preserve_privacy')?5:0}),goals:[]};
 const request={key:'request-space',value:'offered',channels:['direct']};
 const k={schema_version:'0.1-proposal',world_id:npc.world_id,actor_id:npc.actor_id,as_of_tick:begin,revision:1,observations:[{id:'space-offer',acquired_tick:begin,channel:'direct',claims:[{key:request.key,value:request.value}]}]};
 const common={world_id:npc.world_id,actor_id:npc.actor_id,kind:'action',goal_ids:[],risk:0,effort:0,requirements:[request],perceived_feasible:true,valid_until:begin};
 const intent=decideNpcReference(profile,k,[{...common,id:'accept-space',action_id:'accept-space',effects:dims({rest:1})},{...common,id:'continue-talk',action_id:'continue-talk',effects:dims({connection:1})}]);
 if(intent.kind!=='intent')return {outcome:'failed_actual',response:null,occupied:null};
 return {...base,response:{source_id:'LOBBY-PERSON',text:intent.action_id==='accept-space'?'A moment, please.':'No, we can talk.'}};
}
export function replayEmpathy(values,npc,knowledge,ctx,prior,end){
 const {begin}=conversationWindow(npc.opening_ms,ctx.now);
 return resolveEmpathy(values,npc,knowledge,ctx,prior,npc.allocations.some(a=>a.start_ms<end&&begin<a.end_ms),end);
}

// Proposed versioned LOOK evidence adapter. This does NOT authorize or create a
// behavior event. Only call with the last causally audited Clock receipt.
export function projectEmpathyCueFromReceipt(receipt,ctx){
 if(!ctx||ctx.world_id!=='M1A-FIX'||ctx.actor_id!=='FIX-P'||ctx.subject_id!=='FIX-W'||ctx.location_id!=='LOC-0003'||ctx.present!==true||ctx.can_communicate!==true||!id(ctx.epoch_id)||ctx.epoch_id==='E1'||!Number.isSafeInteger(ctx.revision)||ctx.revision<1||!Number.isSafeInteger(ctx.now)||ctx.now<5000||ctx.now>MAX_TICK)return null;
 const encounter='FIX-LOOK-'+ctx.revision;
 if(ctx.encounter_id!==encounter||!validEmpathyObservationReceipt(receipt,ctx.epoch_id)||receipt.resulting_public_head.actor_visible_revision!==ctx.revision||receipt.end_ms!==ctx.now||receipt.observed_facts.length!==2)return null;
 const key='cue:'+ctx.epoch_id+':'+encounter+':'+ctx.subject_id;
 return Object.freeze({schema_version:'0.1-proposal',world_id:ctx.world_id,actor_id:ctx.actor_id,as_of_tick:ctx.now,revision:ctx.revision,observations:Object.freeze([Object.freeze({id:encounter+'-CUE',acquired_tick:ctx.now,channel:'direct',claims:Object.freeze([Object.freeze({key,value:'steps-back-and-pauses'})])})])});
}
