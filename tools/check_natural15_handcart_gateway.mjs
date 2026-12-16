import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {createB2AwakeningReview} from './b2_awakening_review.mjs';
import {createCoreAcquisitionReview} from '../docs/qa/core_acquisition_review.mjs';
import {freshNaturalValues} from './natural_attributes_v10.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const fixture=load('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog=load('../data/world/local_route_design.json');
const awakeningReview=createB2AwakeningReview({definition:load('../data/abilities/meteorite_encounter_v01.review.json'),catalog:load('../data/abilities/contact_bias_playtest_catalog_v01.review.json'),policy:load('../data/abilities/contact_bias_playtest_mastery_v01.review.json'),createAcquisition:createCoreAcquisitionReview,masteryReview:true});
const healthReview={policy:load('../data/health/h1_synthetic_policy.review.json'),subjects:[{actor_id:'FIX-P',current_hp:24,max_hp:24,initialization_id:'INIT-P'},{actor_id:'FIX-W',current_hp:24,max_hp:24,initialization_id:'INIT-W'}],eligible:[{actor_id:'FIX-P',allowed:true},{actor_id:'FIX-W',allowed:true}]};
test('V10 ordinary hero opportunity: Strength changes an actual handcart outcome without job or growth',async()=>{
 const times=[];
 for(const strength of [8,10]){
  const store=createAtomicMemoryStore(),initial_values={...freshNaturalValues(),strength,balance:7};
  const naturalBalanceReview={version:10,policy_id:'NATURAL-15-REVIEW',initial_values,npc_values:freshNaturalValues(),controlled_strike_min:{quick_agility:4,heavy_balance:4},hp_recovery_periods_ms:[0,...Array(20).fill(60000)]};
  const opts={store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'E-CART-N15',economyReview:true,awakeningReview,healthReview,naturalBalanceReview,clinicApproachReview:true,clinicBatchedWalkingReview:true,handcartReview:true};
  let g=createM1aDemoGateway(opts),seq=0;
  const state=()=>JSON.parse(store.read()).world;
  const act=async row=>{const c=(await g.readView()).choices.find(x=>x.row_id===row);assert.ok(c,row);const out=await g.submit({choice_id:c.choice_id,command_id:'N15-CART-'+(++seq)});assert.equal(out.status,'committed');assert.deepEqual((await g.readView()).own_status.natural_balance.values,initial_values);return out.receipt;};
  const go=async(target,direction)=>{for(let i=0;i<40&&(await g.readView()).location.anchor_id!==target;i++)await act((await g.readView()).location.route_id?'RESUME':direction);assert.equal((await g.readView()).location.anchor_id,target);};
  const opening=state().now_ms,economy=state().economy;
  for(const target of ['LOC-0002','LOC-0003','LOC-0004','LOC-0005','LOC-0006'])await go(target,'TRAVEL');
  times.push(state().now_ms-opening);assert.ok((await g.readView()).choices.some(c=>c.row_id==='INCIDENT_CLEAR'));
  const c=(await g.readView()).choices.find(x=>x.row_id==='INCIDENT_CLEAR'),cmd={choice_id:c.choice_id,command_id:'N15-CART-'+(++seq)},before=store.read();
  const fault=createM1aDemoGateway({...opts,store:{read:()=>store.read(),compareAndSwap:()=>false}});
  assert.equal((await fault.submit(cmd)).status,'pending');assert.equal(store.read(),before);
  const result=await g.submit(cmd);assert.equal(result.status,'committed');assert.equal(result.receipt.own_effects[0].result,strength===10?'completed':'failed_actual');assert.equal(state().handcart.passage,strength===10?'clear':'partly_obstructed');
  assert.deepEqual(state().economy,economy);assert.deepEqual((await g.readView()).own_status.natural_balance.values,initial_values);assert.equal(state().awakening.acquisition.actors['FIX-P'].core,null);assert.equal(result.receipt.own_effects[0].mastery_delta,0);
  const bytes=store.read(),frame=await g.readFrame();assert.deepEqual((await g.submit(cmd)).receipt,result.receipt);assert.equal(store.read(),bytes);
  g=createM1aDemoGateway(opts);assert.deepEqual(await g.readFrame(),frame);assert.equal(store.read(),bytes);
 }
 assert.equal(times[0],times[1]);
});

test('V10 Creativity: authored rolling alternative resolves a real obstacle without brute force or supernatural mastery',async()=>{
 for(const creativity of [1,5,20]){
  const store=createAtomicMemoryStore(),initial_values={...freshNaturalValues(),creativity};
  const naturalBalanceReview={version:10,policy_id:'NATURAL-15-REVIEW',initial_values,npc_values:freshNaturalValues(),controlled_strike_min:{quick_agility:4,heavy_balance:4},hp_recovery_periods_ms:[0,...Array(20).fill(60000)]};
  const opts={store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'E-CREATIVITY-N15',economyReview:true,awakeningReview,healthReview,naturalBalanceReview,clinicApproachReview:true,clinicBatchedWalkingReview:true,handcartReview:true};
  let g=createM1aDemoGateway(opts),seq=0;
  const state=()=>JSON.parse(store.read()).world,choices=async()=>(await g.readView()).choices;
  const act=async row=>{const c=(await choices()).find(x=>x.row_id===row);assert.ok(c,row);const out=await g.submit({choice_id:c.choice_id,command_id:'N15-CREATE-'+(++seq)});assert.equal(out.status,'committed');assert.deepEqual((await g.readView()).own_status.natural_balance.values,initial_values);return out.receipt;};
  const go=async(target,direction)=>{for(let i=0;i<40&&(await g.readView()).location.anchor_id!==target;i++)await act((await g.readView()).location.route_id?'RESUME':direction);assert.equal((await g.readView()).location.anchor_id,target);};
  assert.ok(!(await choices()).some(c=>c.row_id==='INCIDENT_PIVOT_CLEAR'));
  const economy=state().economy;
  for(const target of ['LOC-0002','LOC-0003','LOC-0004','LOC-0005','LOC-0006'])await go(target,'TRAVEL');
  assert.ok((await choices()).some(c=>c.row_id==='INCIDENT_CLEAR'));assert.ok((await choices()).some(c=>c.row_id==='INCIDENT_DECLINE'));
  assert.equal((await choices()).some(c=>c.row_id==='INCIDENT_PIVOT_CLEAR'),creativity>=5);
  const row=creativity>=5?'INCIDENT_PIVOT_CLEAR':'INCIDENT_CLEAR',c=(await choices()).find(x=>x.row_id===row),cmd={choice_id:c.choice_id,command_id:'N15-CREATE-'+(++seq)},before=store.read();
  assert.equal((await createM1aDemoGateway({...opts,store:{read:()=>store.read(),compareAndSwap:()=>false}}).submit(cmd)).status,'pending');assert.equal(store.read(),before);
  const result=await g.submit(cmd);assert.equal(result.status,'committed');assert.equal(result.receipt.own_effects[0].result,creativity>=5?'completed':'failed_actual');assert.equal(state().handcart.passage,creativity>=5?'clear':'partly_obstructed');
  assert.equal(result.receipt.content_version,creativity>=5?'rpg-handcart-creativity-v1':'rpg-handcart-receipt-v1');assert.equal(result.receipt.own_effects[0].mastery_delta,0);
  assert.deepEqual(state().economy,economy);assert.equal(state().awakening.acquisition.actors['FIX-P'].core,null);assert.deepEqual((await g.readView()).own_status.natural_balance.values,initial_values);
  assert.ok(!(await choices()).some(c=>c.row_id==='INCIDENT_PIVOT_CLEAR'));
  const saved=store.read(),frame=await g.readFrame();assert.deepEqual((await g.submit(cmd)).receipt,result.receipt);assert.equal(store.read(),saved);
  g=createM1aDemoGateway(opts);assert.deepEqual(await g.readFrame(),frame);assert.equal(store.read(),saved);
 }
});
