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

test('V10 technical analysis: Intelligence discovers a missing design, Dexterity separately controls assembly',async()=>{
 for(const [intelligence,dexterity] of [[4,20],[5,4],[5,5],[20,5]]){
  const store=createAtomicMemoryStore(),initial_values={...freshNaturalValues(),intelligence,dexterity,creativity:20};
  const naturalBalanceReview={version:10,policy_id:'NATURAL-15-REVIEW',initial_values,npc_values:freshNaturalValues(),controlled_strike_min:{quick_agility:4,heavy_balance:4},hp_recovery_periods_ms:[0,...Array(20).fill(60000)]};
  const opts={store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'E-TECH-N15',economyReview:true,healthReview,naturalBalanceReview,craftReview:'technical-v1'};
  let g=createM1aDemoGateway(opts),seq=0;
  const rows=async()=>(await g.readView()).choices.map(c=>c.row_id);
  const act=async row=>{const c=(await g.readView()).choices.find(x=>x.row_id===row);assert.ok(c,row);const cmd={choice_id:c.choice_id,command_id:'TECH-QA-'+(++seq)};const out=await g.submit(cmd);assert.equal(out.status,'committed');return out.receipt;};
  assert.ok(!(await rows()).includes('CRAFT_ANALYZE'));
  for(const target of ['LOC-0002','LOC-0003']){for(let i=0;i<20&&(await g.readView()).location.anchor_id!==target;i++)await act((await g.readView()).location.route_id?'RESUME':'TRAVEL');assert.equal((await g.readView()).location.anchor_id,target);}
  assert.equal((await rows()).includes('CRAFT_ANALYZE'),intelligence>=5);
  assert.ok(!(await rows()).includes('CRAFT_DISCOVER'));assert.ok(!(await rows()).includes('CRAFT_GATHER'));assert.ok(!(await rows()).includes('CRAFT_ASSEMBLE'));
  const pre=JSON.parse(store.read()).world.economy;
  if(intelligence>=5){
   const c=(await g.readView()).choices.find(x=>x.row_id==='CRAFT_ANALYZE'),cmd={choice_id:c.choice_id,command_id:'TECH-QA-'+(++seq)},bytes=store.read();
   const fault=createM1aDemoGateway({...opts,store:{read:()=>store.read(),compareAndSwap:()=>false}});
   assert.equal((await fault.submit(cmd)).status,'pending');assert.equal(store.read(),bytes);
   const result=await g.submit(cmd);assert.equal(result.status,'committed');assert.ok(validCraftReceipt(result.receipt,'E-TECH-N15'));
   assert.equal(result.receipt.content_version,'natural15-craft-analysis-v1');assert.equal(result.receipt.end_ms-result.receipt.start_ms,30000);
   assert.deepEqual(result.receipt.own_effects,[{kind:'craft_analysis',recipe_id:'REVIEW-SIGNAL-GADGET',finding_id:'REVIEW-SIGNAL-CIRCUIT-UNDERSTOOD'}]);
   assert.match(craftNarration(result.receipt),/understand its existing design/);assert.deepEqual((await g.readView()).own_status.inventory,[]);
   const saved=store.read();assert.deepEqual((await g.submit(cmd)).receipt,result.receipt);assert.equal(store.read(),saved);
   assert.ok(!(await rows()).includes('CRAFT_ANALYZE'));assert.ok((await rows()).includes('CRAFT_GATHER'));
   await act('CRAFT_GATHER');assert.equal((await rows()).includes('CRAFT_ASSEMBLE'),dexterity>=5);
   if(dexterity>=5){await act('CRAFT_ASSEMBLE');assert.deepEqual((await g.readView()).own_status.inventory,[{item_id:'REVIEW-SIGNAL-GADGET',quantity:1}]);}
  }else assert.deepEqual((await g.readView()).own_status.inventory,[]);
  assert.deepEqual(JSON.parse(store.read()).world.economy.worker,pre.worker);assert.deepEqual((await g.readView()).own_status.natural_balance.values,initial_values);
  const saved=store.read(),frame=await g.readFrame();g=createM1aDemoGateway(opts);assert.deepEqual(await g.readFrame(),frame);assert.equal(store.read(),saved);
  await assert.rejects(async()=>await createM1aDemoGateway({...opts,craftReview:true}).readView());assert.equal(store.read(),saved);
 }
});

test('V10 perception: search detects an existing hidden object independently of technical knowledge and manual precision',async()=>{
 for(const [perception,intelligence,dexterity] of [[4,20,20],[5,4,20],[5,5,4],[20,5,5]]){
  const store=createAtomicMemoryStore(),initial_values={...freshNaturalValues(),perception,intelligence,dexterity};
  const naturalBalanceReview={version:10,policy_id:'NATURAL-15-REVIEW',initial_values,npc_values:freshNaturalValues(),controlled_strike_min:{quick_agility:4,heavy_balance:4},hp_recovery_periods_ms:[0,...Array(20).fill(60000)]};
  const opts={store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'E-PERCEPTION-N15',economyReview:true,healthReview,naturalBalanceReview,craftReview:'perception-v1'};
  let g=createM1aDemoGateway(opts),seq=0;
  const rows=async()=>(await g.readView()).choices.map(c=>c.row_id);
  const act=async row=>{const c=(await g.readView()).choices.find(x=>x.row_id===row);assert.ok(c,row);const cmd={choice_id:c.choice_id,command_id:'SENSE-QA-'+(++seq)};const out=await g.submit(cmd);assert.equal(out.status,'committed');return out.receipt;};
  assert.ok(!(await rows()).includes('CRAFT_SEARCH'));
  for(const target of ['LOC-0002','LOC-0003']){for(let i=0;i<20&&(await g.readView()).location.anchor_id!==target;i++)await act((await g.readView()).location.route_id?'RESUME':'TRAVEL');assert.equal((await g.readView()).location.anchor_id,target);}
  assert.ok((await rows()).includes('CRAFT_SEARCH'));assert.ok(!(await rows()).includes('CRAFT_ANALYZE'));assert.ok(!(await rows()).includes('CRAFT_GATHER'));
  const c=(await g.readView()).choices.find(x=>x.row_id==='CRAFT_SEARCH'),cmd={choice_id:c.choice_id,command_id:'SENSE-QA-'+(++seq)},bytes=store.read();
  assert.equal((await createM1aDemoGateway({...opts,store:{read:()=>store.read(),compareAndSwap:()=>false}}).submit(cmd)).status,'pending');assert.equal(store.read(),bytes);
  const result=await g.submit(cmd);assert.equal(result.status,'committed');assert.ok(validCraftReceipt(result.receipt,'E-PERCEPTION-N15'));assert.equal(result.receipt.content_version,'natural15-craft-search-v1');assert.equal(result.receipt.end_ms-result.receipt.start_ms,5000);assert.deepEqual(result.receipt.own_effects,[{kind:'craft_search',noticed:perception>=5}]);assert.deepEqual((await g.readView()).own_status.inventory,[]);
  const text=craftNarration(result.receipt);if(perception<5){assert.doesNotMatch(text,/gadget|connector/i);assert.ok((await rows()).includes('CRAFT_SEARCH'));const again=await act('CRAFT_SEARCH');assert.equal(again.own_effects[0].noticed,false);}else{assert.match(text,/notice a damaged signal gadget/);assert.ok(!(await rows()).includes('CRAFT_SEARCH'));}
  assert.equal((await rows()).includes('CRAFT_ANALYZE'),perception>=5&&intelligence>=5);
  if(perception>=5&&intelligence>=5){await act('CRAFT_ANALYZE');await act('CRAFT_GATHER');assert.equal((await rows()).includes('CRAFT_ASSEMBLE'),dexterity>=5);if(dexterity>=5){await act('CRAFT_ASSEMBLE');assert.deepEqual((await g.readView()).own_status.inventory,[{item_id:'REVIEW-SIGNAL-GADGET',quantity:1}]);}}
  const saved=store.read();assert.deepEqual((await g.submit(cmd)).receipt,result.receipt);assert.equal(store.read(),saved);assert.deepEqual((await g.readView()).own_status.natural_balance.values,initial_values);
  const frame=await g.readFrame();g=createM1aDemoGateway(opts);assert.deepEqual(await g.readFrame(),frame);assert.equal(store.read(),saved);await assert.rejects(async()=>await createM1aDemoGateway({...opts,craftReview:'technical-v1'}).readView());assert.equal(store.read(),saved);
 }
});

test('V10 accessible craft: all-one start, optional perception shortcut, independent intelligence and finite alternatives',async()=>{
 for(const [perception,intelligence,dexterity] of [[1,1,1],[5,1,5],[1,5,5],[5,5,1]]){
  const store=createAtomicMemoryStore(),initial_values={...freshNaturalValues(),perception,intelligence,dexterity};
  const naturalBalanceReview={version:10,policy_id:'NATURAL-15-REVIEW',initial_values,npc_values:freshNaturalValues(),controlled_strike_min:{quick_agility:4,heavy_balance:4},hp_recovery_periods_ms:[0,...Array(20).fill(60000)]};
  const opts={store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'E-ACCESS-N15',economyReview:true,healthReview,naturalBalanceReview,craftReview:'accessible-v1'};
  let g=createM1aDemoGateway(opts),seq=0;
  const rows=async()=>(await g.readView()).choices.map(c=>c.row_id);
  const act=async row=>{const c=(await g.readView()).choices.find(x=>x.row_id===row);assert.ok(c,row);const cmd={choice_id:c.choice_id,command_id:'ACCESS-QA-'+(++seq)};const out=await g.submit(cmd);assert.equal(out.status,'committed');return out.receipt;};
  assert.ok(!(await rows()).includes('CRAFT_SURVEY'));
  for(const target of ['LOC-0002','LOC-0003']){for(let i=0;i<20&&(await g.readView()).location.anchor_id!==target;i++)await act((await g.readView()).location.route_id?'RESUME':'TRAVEL');assert.equal((await g.readView()).location.anchor_id,target);}
  const survey=await act('CRAFT_SURVEY');assert.ok(validCraftReceipt(survey,'E-ACCESS-N15'));assert.deepEqual(survey.own_effects,[{kind:'craft_survey',extra_detail:perception>=5}]);
  assert.match(craftNarration(survey),/simple assembly card/);assert.equal(/faded assembly diagram/.test(craftNarration(survey)),perception>=5);assert.ok(!(await rows()).includes('CRAFT_SURVEY'));
  assert.ok((await rows()).includes('CRAFT_READ_BASIC'));assert.ok((await rows()).includes('CRAFT_GATHER'));assert.equal((await rows()).includes('CRAFT_DISCOVER'),perception>=5);assert.equal((await rows()).includes('CRAFT_ANALYZE'),intelligence>=5);
  await act('CRAFT_GATHER');await act('CRAFT_READ_BASIC');assert.ok((await rows()).includes('CRAFT_ASSEMBLE_BASIC'));
  if(perception>=5)await act('CRAFT_DISCOVER');else if(intelligence>=5)await act('CRAFT_ANALYZE');
  assert.equal((await rows()).includes('CRAFT_ASSEMBLE'),(perception>=5||intelligence>=5)&&dexterity>=5);
  const row=dexterity>=5?'CRAFT_ASSEMBLE':'CRAFT_ASSEMBLE_BASIC',id=dexterity>=5?'REVIEW-SIGNAL-GADGET':'REVIEW-BASIC-MARKER';
  const c=(await g.readView()).choices.find(x=>x.row_id===row),cmd={choice_id:c.choice_id,command_id:'ACCESS-QA-'+(++seq)},before=store.read();
  assert.equal((await createM1aDemoGateway({...opts,store:{read:()=>store.read(),compareAndSwap:()=>false}}).submit(cmd)).status,'pending');assert.equal(store.read(),before);
  const result=await g.submit(cmd);assert.equal(result.status,'committed');assert.ok(validCraftReceipt(result.receipt,'E-ACCESS-N15'));assert.deepEqual((await g.readView()).own_status.inventory,[{item_id:id,quantity:1}]);
  assert.ok(!(await rows()).includes('CRAFT_ASSEMBLE_BASIC'));assert.ok(!(await rows()).includes('CRAFT_ASSEMBLE'));assert.ok(!(await rows()).includes('CRAFT_GATHER'));assert.deepEqual((await g.readView()).own_status.natural_balance.values,initial_values);
  const saved=store.read();assert.deepEqual((await g.submit(cmd)).receipt,result.receipt);assert.equal(store.read(),saved);
  const frame=await g.readFrame();g=createM1aDemoGateway(opts);assert.deepEqual(await g.readFrame(),frame);assert.equal(store.read(),saved);await assert.rejects(async()=>await createM1aDemoGateway({...opts,craftReview:'perception-v1'}).readView());assert.equal(store.read(),saved);
 }
});
