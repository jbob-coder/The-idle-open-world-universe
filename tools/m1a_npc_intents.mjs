// M1-A review-only actor projection into the existing programmed cognition engine.
// No runtime AI, hidden world facts, biological fatigue or approved balance claims.
// The synthetic fixture disables optional needs. Personal time is a preference,
// not a physiological meter. Only actual own work history contributes to it.
import {decideNpcReference} from './npc_cognition_reference.mjs';
const HOUR=3_600_000, WORK_TARGET=1_800_000;
const dimensions=()=>({safety:0,resources:0,growth:0,connection:0,duty:0,rest:0});
const validTime=x=>Number.isSafeInteger(x)&&x>=0;
const ensure=(x,m)=>{if(!x)throw Error(m)};

export function decideM1aNpcIntent(npc,{start_ms,end_ms}){
 ensure(npc?.version==='npc-m1a-state-v1'&&validTime(start_ms)&&validTime(end_ms)&&
   end_ms>start_ms&&start_ms>=npc.opening_ms,'invalid NPC review interval');
 if(npc.condition.life_status!=='living')return 'idle';
 const a=npc.agreement;
 // Only the actor's authored self-record and its matching historical basis.
 const self=npc.knowledge.find(k=>k.recipient_id===npc.actor_id&&k.scope==='self_record'&&
   k.basis_event_id===a.accepted_event_id&&k.claim===`own accepted agreement ${a.id} at ${a.worksite_id}`);
 const basis=self&&npc.history.find(h=>h.id===self.basis_event_id&&
   h.kind==='work_agreement_accepted'&&h.agreement_id===a.id);
 if(!basis)return 'idle'; // Do not manufacture a refusal of an unknown opportunity.
 // Work in the rolling previous fictional hour. This is a task/personal-time
 // preference, not a mandatory shift, scripted break or optional fatigue need.
 let worked=0,lastEnd=0;
 for(const row of npc.allocations){
   ensure(validTime(row.start_ms)&&validTime(row.end_ms)&&row.end_ms>row.start_ms&&
     row.start_ms>=lastEnd&&row.end_ms<=start_ms,'invalid own work history');
   worked+=Math.max(0,Math.min(row.end_ms,start_ms)-Math.max(row.start_ms,start_ms-HOUR));
   lastEnd=row.end_ms;
 }
 const pressure=Math.min(10,Math.floor(worked*10/WORK_TARGET));
 const goals=[];
 if(npc.goals.includes('maintain_building'))goals.push({id:'maintain_building',dimension:'duty',status:'active',urgency:5});
 if(npc.goals.includes('rest_when_chosen'))goals.push({id:'rest_when_chosen',dimension:'rest',status:'active',urgency:4});
 const profile={world_id:npc.world_id,actor_id:npc.actor_id,actor_revision:npc.revision,
   now:start_ms,life_status:'active',risk_aversion:0,stress:0,
   needs:{...dimensions(),duty:10-pressure,resources:2,rest:pressure},
   values:{...dimensions(),resources:3,duty:6,rest:2},goals};
 const claim={key:'own-agreement',value:a.id,channels:['record']};
 const knowledge={schema_version:'0.1-proposal',world_id:npc.world_id,actor_id:npc.actor_id,
   as_of_tick:start_ms,revision:1,observations:[{id:self.id,acquired_tick:npc.opening_ms,
     channel:'record',claims:[{key:claim.key,value:claim.value}]}]};
 const common={world_id:npc.world_id,actor_id:npc.actor_id,risk:0,effort:0,
   requirements:[claim],valid_until:start_ms};
 const options=[
   {...common,id:'work',kind:'action',action_id:'work',goal_ids:goals.filter(g=>g.dimension==='duty').map(g=>g.id),
     effects:{...dimensions(),duty:5,resources:2,rest:-2},effort:1,
     perceived_feasible:npc.location_id===a.worksite_id&&a.status==='accepted_active'&&
       npc.condition.basic_maintenance_eligible===true},
   {...common,id:'personal_time',kind:'refusal',action_id:'refuse',goal_ids:goals.map(g=>g.id),
     effects:{...dimensions(),rest:5,duty:-2},perceived_feasible:a.status==='accepted_active'}
 ];
 const intent=decideNpcReference(profile,knowledge,options);
 return intent.kind==='intent'?(intent.disposition==='refusal'?'refuse':'work'):'idle';
}
