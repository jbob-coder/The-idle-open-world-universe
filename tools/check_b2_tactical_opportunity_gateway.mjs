import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {NATURAL_ATTRIBUTE_IDS} from './b2_training.mjs';
import {stageChronicleAction,chronicleAction} from '../mobile/chronicle_actions.mjs';
import {tacticalOpportunityAction} from '../mobile/journal_record_actions.mjs';
import {projectB2TacticalOpportunity} from './b2_tactical_opportunity.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const fixture=read('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog=read('../data/world/local_route_design.json'),encounterReview=read('../data/combat/m3_tactical_fixture.review.json');
const subjects=[{actor_id:'FIX-P',current_hp:10,max_hp:10,initialization_id:'INIT-P'},{actor_id:'FIX-W',current_hp:10,max_hp:10,initialization_id:'INIT-W'}];
const healthReview={policy:read('../data/health/h1_synthetic_policy.review.json'),subjects,eligible:subjects.map(x=>({actor_id:x.actor_id,allowed:true}))};
test('actual unemployed tactical opportunity: low, threshold and high capabilities, no invented reward',async()=>{
 for(const value of [7,8,12]){
  const values=Object.fromEntries(NATURAL_ATTRIBUTE_IDS.map(id=>[id,8]));values.balance=value;values.agility=value;values.strength=value===7?20:8;
  const naturalBalanceReview={version:8,policy_id:'NATURAL-STRENGTH-PRACTICE-REVIEW',initial_value:value,sessions_per_point:2,initial_values:values,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:600+i*50),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500)),endurance_conditioning_ms_per_point:120000,strength_sessions_per_point:2};
  const store=createAtomicMemoryStore(),opts={fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'M3-TACTICAL-A',healthReview,encounterReview,naturalBalanceReview,economyReview:true};
  let seq=0,reject=false;const port={read:()=>store.read(),compareAndSwap:(a,b)=>reject?false:store.compareAndSwap(a,b)};
  const open=()=>createM1aDemoGateway({...opts,store:port});let g=open(),session=createM1aPlayerSession({gateway:g,newCommandId:()=> 'RPG-'+(++seq),expectedEpoch:opts.expectedEpoch}),state=await session.refresh();
  assert.equal(state.journal?.tacticalOpportunity,undefined);
  const has=row=>state.view.choices.some(c=>c.id===row+'-'+state.view.revision);
  const act=async(row,fault=false)=>{
   assert.ok(has(row),row);const before=store.read(),rev=state.view.revision;
   session.select(row+'-'+rev);assert.equal(store.read(),before);
   if(fault)reject=true;state=await session.continue();
   if(fault){assert.equal(state.pending,true);assert.equal(store.read(),before);assert.equal(tacticalOpportunityAction(state),null);reject=false;state=await session.refresh();}
   assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);
  };
  for(let i=0;i<6;i++)await act('REST_HOME');
  for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])await act(row);
  for(let i=0;i<360&&!has('M3_TACTICAL_ENTER');i++)await act('WAIT');
  const available=state.journal.tacticalOpportunity;assert.equal(available.status,'available');
  assert.equal(available.choice_id,'M3_TACTICAL_ENTER-'+state.view.revision);const a=tacticalOpportunityAction(state);assert.equal(a.id,available.choice_id);
  for(const key of ['busy','pending','recoveryRequired','actionBlocked'])assert.equal(tacticalOpportunityAction({...state,[key]:true}),null);
  assert.equal(chronicleAction({...state,view:{...state.view,choices:[...state.view.choices,state.view.choices.find(c=>c.id===a.id)]}},'tactical'),null);
  const before=store.read();assert.equal(stageChronicleAction(session,'tactical','M3_TACTICAL_ENTER-0'),null);assert.equal(store.read(),before);
  assert.equal(stageChronicleAction(session,'tactical',a.id).selected,a.id);assert.equal(store.read(),before);
  state=await session.continue();assert.equal(state.journal.tacticalOpportunity.status,'active');assert.equal(tacticalOpportunityAction(state),null);
  assert.equal(has('M3_TACTICAL_STRIKE'),value>=8);
  await act(value>=8?'M3_TACTICAL_STRIKE':'M3_TACTICAL_GUARD');
  assert.equal(has('M3_TACTICAL_STRIKE'),value>=8);
  await act(value>=8?'M3_TACTICAL_STRIKE':'M3_TACTICAL_GUARD',true);
  await act('M3_TACTICAL_STRIKE'); // opening is not gated by Agility/Balance
  const result=state.journal.tacticalOpportunity,root=JSON.parse(store.read());
  assert.equal(result.status,'completed');assert.equal(result.exchanges,3);assert.equal(result.landed_strikes,value>=8?3:1);assert.equal(result.hp_lost,value>=8?4:0);
  assert.equal(root.world.health.actors.find(a=>a.actor_id==='FIX-P').current_hp,value>=8?6:10);
  assert.equal(root.world.economy.worker.agreement,null);assert.equal(root.world.economy.worker.accounts.worker.lots.length,0);
  assert.ok(!root.receipts.some(x=>/APPLY_JOB|ACCEPT_JOB|WORK_SHIFT|BUY_SUPPLY/.test(x.receipt.source_row_id)));
  const bytes=store.read();g=open();session=createM1aPlayerSession({gateway:g,newCommandId:()=> 'RPG-'+(++seq),expectedEpoch:opts.expectedEpoch});state=await session.refresh();assert.deepEqual(state.journal.tacticalOpportunity,result);assert.equal(store.read(),bytes);
  console.log('RPG_TACTICAL_MATRIX '+JSON.stringify({value,unemployed:true,exchanges:3,strikes:result.landed_strikes,hpLost:result.hp_lost,actions:root.revision,credits:0,reopened:true}));
 }
});
test('opportunity projection never invents an unavailable offer and rejects foreign receipts',()=>{
 const view={world_id:'M1A-FIX',epoch_id:'M3-TACTICAL-A',actor_id:'FIX-P',actor_visible_revision:0,location:{anchor_id:'LOC-0003'},choices:[]};
 assert.equal(projectB2TacticalOpportunity(view,[],{},view.epoch_id),null);
 const c={row_id:'M3_TACTICAL_ENTER',choice_id:'M3_TACTICAL_ENTER-0',actor_visible_revision:0,label:'Accept a three-exchange practice bout'};
 assert.equal(projectB2TacticalOpportunity({...view,choices:[c]},[],{},view.epoch_id).status,'available');
 assert.equal(projectB2TacticalOpportunity({...view,choices:[c,c]},[],{},view.epoch_id),null);
 assert.equal(projectB2TacticalOpportunity({...view,choices:[c]},[],{},'OTHER'),null);
 assert.equal(projectB2TacticalOpportunity({...view,actor_visible_revision:1},[{receipt_bytes:JSON.stringify({source_row_id:c.row_id,content_version:'m3-tactical-review-v1',epoch_id:'OTHER'})}],{},view.epoch_id),null);
});
