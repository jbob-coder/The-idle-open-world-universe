import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {freshNaturalValues} from './natural_attributes_v10.mjs';
import {validCraftReceipt,craftNarration} from './natural15_craft_fixture.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const fixture=load('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog=load('../data/world/local_route_design.json');
const healthReview={policy:load('../data/health/h1_synthetic_policy.review.json'),subjects:[{actor_id:'FIX-P',current_hp:24,max_hp:24,initialization_id:'INIT-P'},{actor_id:'FIX-W',current_hp:24,max_hp:24,initialization_id:'INIT-W'}],eligible:[{actor_id:'FIX-P',allowed:true},{actor_id:'FIX-W',allowed:true}]};
test('V10 Clock: discover, gather and assemble with Dexterity, finite materials, atomic retry and exact reopen',async()=>{
 for(const dexterity of [4,5,20]){
  const store=createAtomicMemoryStore(),initial_values={...freshNaturalValues(),dexterity};
  const naturalBalanceReview={version:10,policy_id:'NATURAL-15-REVIEW',initial_values,npc_values:freshNaturalValues(),controlled_strike_min:{quick_agility:4,heavy_balance:4},hp_recovery_periods_ms:[0,...Array(20).fill(60000)]};
  const opts={store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'E-CRAFT-N15',economyReview:true,healthReview,naturalBalanceReview,craftReview:true};
  let g=createM1aDemoGateway(opts),seq=0;
  const rows=async()=>(await g.readView()).choices.map(c=>c.row_id);
  const act=async row=>{const c=(await g.readView()).choices.find(x=>x.row_id===row);assert.ok(c,row);const cmd={choice_id:c.choice_id,command_id:'CRAFT-QA-'+(++seq)};const out=await g.submit(cmd);assert.equal(out.status,'committed');return out.receipt;};
  assert.ok(!(await rows()).includes('CRAFT_DISCOVER'));
  for(const target of ['LOC-0002','LOC-0003']){for(let i=0;i<20&&(await g.readView()).location.anchor_id!==target;i++)await act((await g.readView()).location.route_id?'RESUME':'TRAVEL');assert.equal((await g.readView()).location.anchor_id,target);}
  assert.ok((await rows()).includes('CRAFT_DISCOVER'));assert.ok(!(await rows()).includes('CRAFT_ASSEMBLE'));
  assert.ok(validCraftReceipt(await act('CRAFT_DISCOVER'),'E-CRAFT-N15'));
  assert.ok(!(await rows()).includes('CRAFT_DISCOVER'));
  assert.ok(validCraftReceipt(await act('CRAFT_GATHER'),'E-CRAFT-N15'));
  assert.ok(!(await rows()).includes('CRAFT_GATHER'));
  assert.equal((await rows()).includes('CRAFT_ASSEMBLE'),dexterity>=5);
  const before=JSON.parse(store.read()).world;
  assert.deepEqual((await g.readView()).own_status.inventory,[{item_id:'REVIEW-METAL',quantity:2},{item_id:'REVIEW-CONNECTOR',quantity:1}]);
  if(dexterity>=5){
   const c=(await g.readView()).choices.find(x=>x.row_id==='CRAFT_ASSEMBLE'),cmd={choice_id:c.choice_id,command_id:'CRAFT-QA-'+(++seq)},bytes=store.read();
   const fault=createM1aDemoGateway({...opts,store:{read:()=>store.read(),compareAndSwap:()=>false}});
   assert.equal((await fault.submit(cmd)).status,'pending');assert.equal(store.read(),bytes);
   const result=await g.submit(cmd);assert.equal(result.status,'committed');assert.ok(validCraftReceipt(result.receipt,'E-CRAFT-N15'));assert.match(craftNarration(result.receipt),/signal gadget is ready/);assert.equal(result.receipt.end_ms-result.receipt.start_ms,60000);
   assert.deepEqual((await g.readView()).own_status.inventory,[{item_id:'REVIEW-SIGNAL-GADGET',quantity:1}]);assert.ok(!(await rows()).includes('CRAFT_ASSEMBLE'));
   const saved=store.read();assert.deepEqual((await g.submit(cmd)).receipt,result.receipt);assert.equal(store.read(),saved);
  }
  const world=JSON.parse(store.read()).world;assert.deepEqual(world.economy.worker,before.economy.worker);assert.deepEqual((await g.readView()).own_status.natural_balance.values,initial_values);
  const saved=store.read(),frame=await g.readFrame();g=createM1aDemoGateway(opts);assert.deepEqual(await g.readFrame(),frame);assert.equal(store.read(),saved);
  await assert.rejects(async()=>await createM1aDemoGateway({...opts,craftReview:false}).readView());assert.equal(store.read(),saved);
 }
});
