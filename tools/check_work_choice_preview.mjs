// V1 historical work acceptance, using the existing synthetic world fixture. Source blob 587f3b904ec24cd30935b4235be37bc0e930b80f.
import { canonicalWorldJson, createAtomicMemoryStore, createWorldPersistenceReference } from './world_persistence_reference.mjs';
import { createWorldTransactionReference } from './world_transaction_reference.mjs';
import { createExecutionReference } from './npc_execution_reference.mjs';
import { createWorldSchedulerReference } from './world_scheduler_reference.mjs';
import { createPerceptionReference } from './npc_perception_reference.mjs';
import { createPlanningReference } from './npc_planning_reference.mjs';
import { generateNpcOpportunities } from './npc_opportunity_reference.mjs';
import { decideNpcReference } from './npc_cognition_reference.mjs';
import { createWorkChoicePreview } from './work_choice_preview.mjs';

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


// Test-only trusted driver: private checkpoint inspection stays inside this harness.
// No production choice gateway, canonical NPC, wages, XP or calendar conversion.
const equal=(a,b)=>{if(canonicalWorldJson(a)!==canonicalWorldJson(b))throw Error("values differ: "+JSON.stringify([a,b]))};
const ok=x=>{if(!x)throw Error("assertion failed")};
const rejects=fn=>{let failed=false;try{fn()}catch{failed=true}ok(failed)};
function makePendingStore(){
 let value=null;
 return {read:()=>value,compareAndSwap:(expected,next)=>{if(value!==expected)return false;value=next;return true}};
}
function setup(){
 const store=createAtomicMemoryStore();
 const w=world(store,{...adapters,projectOutcome:r=>r.actor_id==='P'?{
   world_id:'fixture',tick:r.tick,actors:[context('P'),context('B')],
   event:{id:r.event_id,world_id:'fixture',tick:r.tick,committed:true,channel:'internal',subject_id:'P',perceived_claims:[{key:'self_work_outcome',value:r.outcome}]}
 }:adapters.projectOutcome(r)});
 w.initialize(initial,'P',identity.seed);
 for(let i=0;i<6;i++)apply(w,i);
 const phase=()=>{
   const s=w.recover().checkpoint.scheduler.view;
   const own=w.bindActor('P').forNarrative().observations.flatMap(o=>o.claims);
   if(s.status==='player_action_ended'&&own.some(c=>c.key==='self_work_outcome'&&c.value==='completed'))return 'complete';
   if(s.status==='player_decision'&&s.player_activity==='p1')return 'paused';
   if(s.status==='ready'&&!s.player_activity)return 'ready';
   throw Error('unavailable fixture phase');
 };
 const pendingStore=makePendingStore();
 let lose=false,calls=0;
 const submit=choice=>{
   calls++;
   const batch=choice==='start_work'?[6,7,8]:choice==='resume_work'?[9,10]:null;
   if(!batch)throw Error('unknown fixture choice');
   // Exact historical journal command IDs and bytes; no additional action on retry.
   for(const i of batch){apply(w,i);if(i===7&&w.recover().revision===8)equal(w.recover().checkpoint.scheduler.view.status,'budget');}
   if(lose){lose=false;throw Error('PRIVATE_ACK_CANARY');}
   return true;
 };
 return {w,store,phase,submit,pendingStore,ui:createWorkChoicePreview(phase,submit,pendingStore),lose:()=>{lose=true},calls:()=>calls};
}
const tests=[
 ["reading, selection and cancellation do not commit or advance time",()=>{const s=setup(),before=s.store.read();equal(s.ui.view().phase,'ready');s.ui.select('start_work');s.ui.view();s.ui.select(null);equal(s.ui.confirm(),'no_selection');equal(s.store.read(),before);equal(s.calls(),0);}],
 ["unavailable and arbitrary choices reject",()=>{const s=setup(),before=s.store.read();for(const c of ['resume_work','invent_reward',{},undefined])rejects(()=>s.ui.select(c));equal(s.store.read(),before);equal(s.calls(),0);}],
 ["Continue runs real scheduler and pauses with active player activity",()=>{const s=setup();s.ui.select('start_work');equal(s.ui.confirm(),'acknowledged');equal(s.ui.view().phase,'paused');const v=s.w.recover();equal(v.revision,9);equal(v.checkpoint.executor.now,11);ok(v.checkpoint.executor.active.some(a=>a.actor_id==='P'));ok(v.checkpoint.executor.outcomes.some(a=>a.actor_id==='A'&&a.outcome==='interrupted'));equal(s.ui.confirm(),'no_selection');equal(s.calls(),1);}],
 ["resume completes real player and independent NPC without fake effects",()=>{const s=setup();s.ui.select('start_work');s.ui.confirm();s.ui.select('resume_work');equal(s.ui.confirm(),'acknowledged');equal(s.ui.view().phase,'complete');equal(s.ui.view().choices,[]);const v=s.w.recover();equal(v.revision,11);equal(v.checkpoint.executor.now,20);equal(v.checkpoint.executor.outcomes.filter(x=>x.actor_id==='P').map(x=>[x.outcome,x.credited_units]),[['completed',10]]);ok(v.checkpoint.executor.outcomes.some(x=>x.actor_id==='A'&&x.outcome==='completed'));equal(s.w.bindActor('P').forNarrative().observations.flatMap(o=>o.claims),[{key:'self_work_outcome',value:'completed'}]);ok(!s.w.bindActor('B').forNarrative().observations.flatMap(o=>o.claims).some(c=>c.key==='self_work_outcome'));}],
 ["lost acknowledgement retains choice and replays exact start",()=>{const s=setup();s.ui.select('start_work');s.lose();equal(s.ui.confirm(),'unknown');const before=s.store.read();equal(s.ui.view().phase,'reconcile');equal(s.ui.view().choices,[]);rejects(()=>s.ui.select('resume_work'));rejects(()=>s.ui.select(null));ok(!JSON.stringify(s.ui.view()).includes('PRIVATE_ACK_CANARY'));equal(s.ui.confirm(),'acknowledged');equal(s.store.read(),before);equal(s.ui.view().phase,'paused');}],
 ["lost final acknowledgement and replay do not duplicate outcome",()=>{const s=setup();s.ui.select('start_work');s.ui.confirm();s.ui.select('resume_work');s.lose();equal(s.ui.confirm(),'unknown');const before=s.store.read();equal(s.ui.confirm(),'acknowledged');equal(s.store.read(),before);equal(s.ui.view().phase,'complete');equal(s.ui.confirm(),'no_selection');}],
 ["new preview reconstructs current phase from same trusted host",()=>{const s=setup();s.ui.select('start_work');s.ui.confirm();const fresh=createWorkChoicePreview(s.phase,s.submit,s.pendingStore);equal(fresh.view().phase,'paused');equal(fresh.view().selected,null);}],
 ["stale local selection clears without submission",()=>{let p='ready',calls=0;const ui=createWorkChoicePreview(()=>p,()=>{calls++;return true},makePendingStore());ui.select('start_work');p='paused';equal(ui.confirm(),'no_selection');equal(calls,0);equal(ui.view().selected,null);}],
 ["invalid host phase rejects without leaking private data",()=>{const ui=createWorkChoicePreview(()=>({private:'SECRET'}),()=>true,makePendingStore());rejects(()=>ui.view());}],
 ["lost start acknowledgement survives controller recreation",()=>{const s=setup();s.ui.select('start_work');s.lose();equal(s.ui.confirm(),'unknown');const before=s.store.read();const fresh=createWorkChoicePreview(s.phase,s.submit,s.pendingStore);equal(fresh.view().phase,'reconcile');equal(fresh.view().selected,'start_work');rejects(()=>fresh.select('resume_work'));equal(fresh.confirm(),'acknowledged');equal(s.store.read(),before);equal(fresh.view().phase,'paused');equal(s.pendingStore.read(),null);}],
 ["lost final acknowledgement survives controller recreation",()=>{const s=setup();s.ui.select('start_work');s.ui.confirm();s.ui.select('resume_work');s.lose();equal(s.ui.confirm(),'unknown');const before=s.store.read();const fresh=createWorkChoicePreview(s.phase,s.submit,s.pendingStore);equal(fresh.view().selected,'resume_work');equal(fresh.confirm(),'acknowledged');equal(fresh.view().phase,'complete');equal(s.store.read(),before);}],
 ["pending binding recorded before world write",()=>{const s=setup();const ui=createWorkChoicePreview(s.phase,p=>{equal(s.pendingStore.read(),p);return s.submit(p)},s.pendingStore);ui.select('start_work');equal(ui.confirm(),'acknowledged');}],
 ["failed pending write does not submit",()=>{const s=setup(),before=s.store.read();const ui=createWorkChoicePreview(s.phase,s.submit,{read:()=>null,compareAndSwap:()=>false});ui.select('start_work');equal(ui.confirm(),'unknown');equal(s.calls(),0);equal(s.store.read(),before);}],
 ["failed acknowledgement clear retains original binding",()=>{const s=setup();let fail=true;const p={read:s.pendingStore.read,compareAndSwap:(a,b)=>b===null&&fail?(fail=false,false):s.pendingStore.compareAndSwap(a,b)};const ui=createWorkChoicePreview(s.phase,s.submit,p);ui.select('start_work');equal(ui.confirm(),'unknown');const before=s.store.read();const fresh=createWorkChoicePreview(s.phase,s.submit,p);equal(fresh.view().selected,'start_work');equal(fresh.confirm(),'acknowledged');equal(s.store.read(),before);}],
 ["reentrant Continue never starts another submission",()=>{const s=setup();let ui;ui=createWorkChoicePreview(s.phase,p=>{equal(ui.confirm(),'unknown');return s.submit(p)},s.pendingStore);ui.select('start_work');equal(ui.confirm(),'acknowledged');equal(s.calls(),1);}],
 ["invalid pending state and read failures fail closed",()=>{const s=setup(),before=s.store.read();for(const read of [()=>({secret:'PRIVATE'}),()=>{throw Error('PRIVATE')}]){const ui=createWorkChoicePreview(s.phase,s.submit,{read,compareAndSwap:()=>true});rejects(()=>ui.view());equal(ui.confirm(),'unknown');}equal(s.calls(),0);equal(s.store.read(),before);}]

];
for(const [name,fn] of tests){fn();console.log("PASS "+name)}
console.log(tests.length+"/"+tests.length+" passed");
