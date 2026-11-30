// Integration QA using the existing V1 historical study fixture (check_world_journal_segments.mjs, exact source blob 6f988faed70d168a49c8e8b6f2f918e0311365d4). Not active gameplay.
import { canonicalWorldJson, createAtomicMemoryStore, createWorldPersistenceReference } from './world_persistence_reference.mjs';
import { createWorldTransactionReference } from './world_transaction_reference.mjs';
import { createExecutionReference } from './npc_execution_reference.mjs';
import { createWorldSchedulerReference } from './world_scheduler_reference.mjs';
import { createPerceptionReference } from './npc_perception_reference.mjs';
import { createPlanningReference } from './npc_planning_reference.mjs';
import { generateNpcOpportunities } from './npc_opportunity_reference.mjs';
import { decideNpcReference } from './npc_cognition_reference.mjs';
import { previewAuthoredStudyObservations } from './authored_observation_reference.mjs';

const identity = {world_id:'fixture',seed:'fixed-fixture-seed'};
const deps = {canonical:canonicalWorldJson,persistence:createWorldPersistenceReference,executor:createExecutionReference,scheduler:createWorldSchedulerReference,perception:createPerceptionReference,planner:createPlanningReference,generate:generateNpcOpportunities,decide:decideNpcReference};
const dims = v => ({safety:v,resources:v,growth:v,connection:v,duty:v,rest:v});
const actor = actor_id => ({actor_id,revision:4,knowledge_revision:0,resources:100,life_status:'active'});
const initial = {world_id:'fixture',now:10,actors:['P','A','B'].map(actor),npc_configs:['A','B'].map(actor_id=>({actor_id,capabilities:['study'],motivation:{risk_aversion:0,stress:0,needs:dims(0),values:dims(1),goals:[{id:'learn',dimension:'growth',status:'active',urgency:5}]},plan:{world_id:'fixture',actor_id,plan_id:'plan_'+actor_id,goal_id:'learn',steps:[{id:'lesson',units:3,requires:[],options:[{opportunity_id:'study__lesson',action_id:'study'}]}]}}))};
const offer = (a,t,r,kr,action,opp,duration) => ({world_id:'fixture',actor_id:a,actor_revision:r,knowledge_revision:kr,action_id:action,opportunity_id:opp,kind:'action',valid_until:t,feasible:true,exclusive_target:null,credit_cap:10,phases:[{kind:'execution',duration,cost:1,interruptible:true,credit_per_tick:1}]});
const context = (actor_id,present=true)=>({actor_id,world_id:'fixture',can_acquire:true,present,in_range:true,detected:true,path_clear:true});
const frame = (id,tick,actors,claims)=>({world_id:'fixture',tick,actors,event:{id,world_id:'fixture',tick,committed:true,channel:'direct',observable_claims:claims,private_claims:[{key:'hidden',value:'PRIVATE_FIXTURE_CANARY'}]}});
const adapters = {resolveOffer:(c,d)=>offer(c.actor_id,c.now,c.actor_revision,c.knowledge_revision,d.action_id,d.opportunity_id,2),projectOutcome:r=>r.actor_id==='A'?frame(r.event_id,r.tick,[context('A',false),context('B')],[{key:'study_outcome',value:r.outcome}]):null};
const world = (store,ad=adapters)=>createWorldTransactionReference(store,deps,ad,'disk-fixture-v1',identity);
const schedule = event=>({kind:'schedule',event:{world_id:'fixture',...event}});
const commands = [
 {kind:'observe',frame:frame('lesson_event',10,[context('A'),context('B',false)],[{key:'opp:lesson:lesson',value:'open'}])},
 schedule({id:'review_A',tick:10,kind:'review',actor_id:'A',interval:2}),
 schedule({id:'review_B',tick:10,kind:'review',actor_id:'B',interval:2}),
 schedule({id:'interrupt_A',tick:11,kind:'interrupt',actor_id:'A',attempt_id:'npc_1_5_10',outcome:'interrupted',player_observed:false,requires_decision:false}),
 schedule({id:'player_pause',tick:11,kind:'world',player_observed:true,requires_decision:true}),
 {kind:'publish',offer:offer('P',10,4,0,'work','work',10)},
 {kind:'submit',submission:{kind:'start',submission_id:'s1',horizon:20,attempt_id:'p1',intent:{world_id:'fixture',actor_id:'P',actor_revision:4,knowledge_revision:0,decision_tick:10,kind:'intent',opportunity_id:'work',action_id:'work',disposition:'action'}}},
 {kind:'run',budget:1},
 {kind:'run',budget:100},
 {kind:'submit',submission:{kind:'resume',submission_id:'s2',horizon:20,attempt_id:'p1'}},
 {kind:'run',budget:100}
];
const apply = (w,i)=>w.commit('tx'+(i+1),i,commands[i]);

const equal=(a,b)=>{if(canonicalWorldJson(a)!==canonicalWorldJson(b))throw Error("values differ")};
const ok=(x)=>{if(!x)throw Error("assertion failed")};
const rejects=fn=>{let failed=false;try{fn()}catch(e){if(!(e instanceof TypeError))throw e;failed=true}ok(failed)};
const clone=x=>JSON.parse(JSON.stringify(x));
const store=createAtomicMemoryStore(), w=world(store);
w.initialize(initial,'P',identity.seed);
const view=a=>w.bindActor(a).forNarrative();
const preview=a=>previewAuthoredStudyObservations(view(a));
const tests=[
 ["unobserved events do not produce text",()=>{for(const a of ['P','A','B'])equal(preview(a),[]);}],
 ["actual interrupted NPC action produces only observer text",()=>{for(let i=0;i<=8;i++)apply(w,i);const b=preview('B');equal(b.map(x=>x.text),["You observe that the study activity is interrupted."]);equal(b.map(x=>x.acquired_tick),[11]);equal(preview('P'),[]);equal(preview('A'),[]);}],
 ["actual resumed completion extends stable prefix",()=>{const first=preview('B');apply(w,9);apply(w,10);const b=preview('B');equal(b.slice(0,1),first);equal(b.map(x=>x.acquired_tick),[11,14]);equal(b.map(x=>x.text),["You observe that the study activity is interrupted.","You observe that the study activity is completed."]);ok(new Set(b.map(x=>x.segment_id)).size===2);equal(preview('P'),[]);ok(!JSON.stringify(b).includes('PRIVATE_FIXTURE_CANARY'));}],
 ["same store reopen and exact transaction retry preserve text",()=>{const before=preview('B'),state=w.recover();const reopened=world(store);equal(previewAuthoredStudyObservations(reopened.bindActor('B').forNarrative()),before);ok(reopened.commit('tx11',10,commands[10]).replayed);equal(previewAuthoredStudyObservations(reopened.bindActor('B').forNarrative()),before);equal(reopened.recover(),state);}],
 ["projection is detached, immutable and does not advance time",()=>{const state=w.recover(),v=view('B'),b=previewAuthoredStudyObservations(v);v.observations[0].claims[0].value='completed';equal(preview('B'),b);ok(Object.isFrozen(b)&&b.every(Object.isFrozen));equal(w.recover(),state);}],
 ["unrecognized facts and non-direct channels never assert text",()=>{const v=clone(view('B'));v.observations[0].claims[0].value='PRIVATE_FIXTURE_CANARY';v.observations[1].channel='report';equal(previewAuthoredStudyObservations(v),[]);}],
 ["foreign receipts, unknown keys and invalid observation order reject",()=>{for(const change of [v=>{v.actor_id='P'},v=>{v.private='secret'},v=>{v.observations.reverse()},v=>{v.observations[1].acquired_tick=v.as_of_tick+1},v=>{v.revision++}]){const v=clone(view('B'));change(v);rejects(()=>previewAuthoredStudyObservations(v));}}],
 ["accessors and sparse observation arrays reject without reading",()=>{let reads=0;const v=clone(view('B'));Object.defineProperty(v.observations[0].claims[0],'value',{enumerable:true,get(){reads++;return 'completed'}});rejects(()=>previewAuthoredStudyObservations(v));equal(reads,0);const s=clone(view('B'));delete s.observations[0];rejects(()=>previewAuthoredStudyObservations(s));}]
];
for(const [name,fn] of tests){fn();console.log("PASS "+name)}
console.log(tests.length+"/"+tests.length+" passed");
