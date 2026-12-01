// Fixture-only consent and one short mutually occupied conversation window.
// The coordinator must validate the actual clock and co-location, and commit
// the player receipt and NPC clock together. No ongoing conversation session.
import {decideNpcReference} from './npc_cognition_reference.mjs';
const dims=()=>({safety:0,resources:0,growth:0,connection:0,duty:0,rest:0});
const STEP=5000;
export function conversationWindow(opening,start){
 if(!Number.isSafeInteger(opening)||opening<0||!Number.isSafeInteger(start)||start<opening)
   throw Error('invalid conversation time');
 const begin=start+(STEP-(start-opening)%STEP)%STEP;
 const end=begin+STEP;
 if(!Number.isSafeInteger(end))throw Error('invalid conversation time');
 return {begin,end};
}
export function resolveM1aConversation(npc,start,end,prior,workReserved){
 const w=conversationWindow(npc?.opening_ms,start);
 if(end!==w.end||npc.actor_id!=='FIX-W'||npc.location_id!=='LOC-0003'||
    npc.condition?.life_status!=='living'||typeof workReserved!=='boolean'||
    prior?.world_id!==npc.world_id||prior.epoch_id!==npc.epoch_id||
    prior.recipient_id!==npc.actor_id||prior.visitor!=='LOBBY-VISITOR'||prior.heard_action!=='greeting'||
    !Number.isSafeInteger(prior.acquired_ms)||prior.acquired_ms<npc.opening_ms||prior.acquired_ms>start)
   throw Error('invalid conversation authority');
 const profile={world_id:npc.world_id,actor_id:npc.actor_id,actor_revision:0,now:w.begin,
   life_status:'active',risk_aversion:0,stress:0,needs:dims(),
   values:{...dims(),connection:4,rest:npc.goals.includes('preserve_privacy')?5:0},goals:[]};
 const claim={key:'request-conversation',value:'LOBBY-VISITOR',channels:['direct']};
 const memory={key:'prior-greeting',value:prior.visitor,channels:['direct']};
 const knowledge={schema_version:'0.1-proposal',world_id:npc.world_id,actor_id:npc.actor_id,
   as_of_tick:w.begin,revision:1,observations:[
    {id:'prior-greeting',acquired_tick:prior.acquired_ms,channel:'direct',claims:[{key:memory.key,value:memory.value}]},
    {id:'current-request',acquired_tick:w.begin,channel:'direct',claims:[{key:claim.key,value:claim.value}]}]};
 const common={world_id:npc.world_id,actor_id:npc.actor_id,goal_ids:[],risk:0,effort:0,
   requirements:[claim,memory],valid_until:w.begin};
 const intent=decideNpcReference(profile,knowledge,[
   {...common,id:'talk',kind:'action',action_id:'talk',effects:{...dims(),connection:4,rest:-1},perceived_feasible:!workReserved},
   {...common,id:'decline',kind:'refusal',action_id:'decline',effects:{...dims(),rest:1,duty:0},perceived_feasible:true}]);
 if(intent.kind==='intent'&&intent.action_id==='talk')
   return {outcome:'completed',response:{source_id:'LOBBY-PERSON',text:'I have a moment. Good to see you.'},occupied:{start_ms:w.begin,end_ms:w.end}};
 if(workReserved||intent.kind==='intent')
   return {outcome:'refused',response:{source_id:'LOBBY-PERSON',text:'I cannot talk right now.'},occupied:null};
 return {outcome:'failed_actual',response:null,occupied:null};
}
// Replay uses only the actual audited allocation in the requested window.
export function replayM1aConversation(npc,start,end,prior){
 const {begin}=conversationWindow(npc.opening_ms,start);
 return resolveM1aConversation(npc,start,end,prior,npc.allocations.some(a=>a.start_ms<end&&begin<a.end_ms));
}
