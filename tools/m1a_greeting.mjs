// Review-only short greeting response, compatible with the fixture's work window.
// No conversation occupancy, relationship, identity revelation or long-term memory.
import {decideNpcReference} from './npc_cognition_reference.mjs';
const dims=()=>({safety:0,resources:0,growth:0,connection:0,duty:0,rest:0});
export function resolveM1aGreeting(npc,start,end,prior=null){
 if(npc?.actor_id!=='FIX-W'||npc.condition?.life_status!=='living'||npc.location_id!=='LOC-0003'||
    !Number.isSafeInteger(start)||!Number.isSafeInteger(end)||end-start!==5000||start<npc.opening_ms)
   throw Error('invalid greeting context');
 // Exactly one completed 5-second window lies in (start,end]. Use only
 // its own resolved allocation; never use subsequent activity for a reply.
 const boundary=npc.opening_ms+Math.floor((end-npc.opening_ms)/5000)*5000;
 if(prior&&(prior.world_id!==npc.world_id||prior.epoch_id!==npc.epoch_id||
    prior.recipient_id!==npc.actor_id||prior.visitor!=='LOBBY-VISITOR'||prior.heard_action!=='greeting'||
    !Number.isSafeInteger(prior.acquired_ms)||prior.acquired_ms<npc.opening_ms||prior.acquired_ms>start))
   throw Error('invalid prior encounter memory');
 const worked=npc.allocations.some(a=>a.start_ms===boundary-5000&&a.end_ms===boundary);
 const privacy=npc.goals.includes('preserve_privacy')?5:0;
 const profile={world_id:npc.world_id,actor_id:npc.actor_id,actor_revision:0,now:boundary,
   life_status:'active',risk_aversion:0,stress:0,needs:{...dims(),duty:worked?8:0},
   values:{...dims(),connection:4,rest:privacy},goals:[]};
 // This direct claim is the current audible greeting only, not retained memory.
 const claim={key:'heard-greeting',value:'present',channels:['direct']};
 const knowledge={schema_version:'0.1-proposal',world_id:npc.world_id,actor_id:npc.actor_id,
   as_of_tick:boundary,revision:0,observations:[{id:'greeting',acquired_tick:boundary,
     channel:'direct',claims:[{key:claim.key,value:claim.value}]}]};
 const requirements=[claim];
 if(prior){
   const remembered={key:'prior-greeting',value:'LOBBY-VISITOR',channels:['direct']};
   knowledge.observations.push({id:'prior-greeting',acquired_tick:prior.acquired_ms,channel:'direct',
     claims:[{key:remembered.key,value:remembered.value}]});
   knowledge.revision=1;requirements.push(remembered);
 }
 const common={world_id:npc.world_id,actor_id:npc.actor_id,goal_ids:[],risk:0,effort:0,
   requirements,perceived_feasible:true,valid_until:boundary};
 const result=decideNpcReference(profile,knowledge,[
   {...common,id:'acknowledge',kind:'action',action_id:'acknowledge',effects:{...dims(),connection:3,duty:worked?-2:0,rest:-1}},
   {...common,id:'decline',kind:'refusal',action_id:'decline',effects:{...dims(),duty:1,rest:1}}]);
 // Public alias denotes the observed person, not the private actor identity.
 if(result.kind!=='intent')return {outcome:'failed_actual',response:null};
 if(result.action_id==='acknowledge')return {outcome:'completed',response:{source_id:'LOBBY-PERSON',text:prior?'Hello again.':'Hello.'}};
 return {outcome:'refused',response:{source_id:'LOBBY-PERSON',text:prior?'Hello again. Not right now, please.':'Not right now, please.'}};
}
