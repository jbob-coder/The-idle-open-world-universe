// Fictional fixture NPC-0001, docs/POPULATION_AND_EMPLOYMENT.md.
// Only an admitted, observed request can disclose the authored first name.
// No contact access, legal identity, or permission for future conversations.
import {conversationWindow} from './m1a_conversation.mjs';
import {decideNpcReference} from './npc_cognition_reference.mjs';
const dims=()=>({safety:0,resources:0,growth:0,connection:0,duty:0,rest:0});
export function resolveB2Name(npc,start,end,relationship,workReserved){
 const w=conversationWindow(npc?.opening_ms,start);
 if(end!==w.end||npc.actor_id!=='FIX-W'||npc.location_id!=='LOC-0003'||npc.condition?.life_status!=='living'||
    typeof workReserved!=='boolean'||relationship?.policy!=='b2-relationship-review-v1'||
    relationship.world_id!==npc.world_id||relationship.epoch_id!==npc.epoch_id||relationship.recipient_id!==npc.actor_id||
    relationship.visitor!=='LOBBY-VISITOR'||!Number.isSafeInteger(relationship.rapport)||relationship.rapport<1||
    typeof relationship.last_rapport_evidence!=='string'||!Number.isSafeInteger(relationship.last_rapport_ms)||relationship.last_rapport_ms<npc.opening_ms||relationship.last_rapport_ms>start||!Number.isSafeInteger(relationship.last_end_ms)||relationship.last_end_ms>start)
   throw Error('invalid name disclosure authority');
 const profile={world_id:npc.world_id,actor_id:npc.actor_id,actor_revision:0,now:w.begin,life_status:'active',
   risk_aversion:0,stress:0,needs:dims(),values:{...dims(),connection:4,rest:npc.goals.includes('preserve_privacy')?5:0},goals:[]};
 const claim={key:'prior-consented-talk',value:'LOBBY-VISITOR',channels:['direct']};
 const knowledge={schema_version:'0.1-proposal',world_id:npc.world_id,actor_id:npc.actor_id,as_of_tick:w.begin,
   revision:1,observations:[{id:'prior-consented-talk',acquired_tick:relationship.last_rapport_ms,channel:'direct',claims:[{key:claim.key,value:claim.value}]}]};
 const common={world_id:npc.world_id,actor_id:npc.actor_id,goal_ids:[],risk:0,effort:0,requirements:[claim],valid_until:w.begin};
 const intent=decideNpcReference(profile,knowledge,[
  {...common,id:'share-name',kind:'action',action_id:'share-name',effects:{...dims(),connection:3,rest:-1},perceived_feasible:!workReserved},
  {...common,id:'decline',kind:'refusal',action_id:'decline',effects:{...dims(),rest:1},perceived_feasible:true}]);
 if(intent.kind==='intent'&&intent.action_id==='share-name')return {outcome:'completed',response:{source_id:'LOBBY-PERSON',text:'My name is Mara.'},occupied:{start_ms:w.begin,end_ms:w.end}};
 if(workReserved||intent.kind==='intent')return {outcome:'refused',response:{source_id:'LOBBY-PERSON',text:'I would rather not share my name right now.'},occupied:null};
 return {outcome:'failed_actual',response:null,occupied:null};
}
export function replayB2Name(npc,start,end,relationship){
 const {begin}=conversationWindow(npc.opening_ms,start);
 return resolveB2Name(npc,start,end,relationship,npc.allocations.some(a=>a.start_ms<end&&begin<a.end_ms));
}
