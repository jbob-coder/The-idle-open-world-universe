import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {freshNaturalValues} from './natural_attributes_v10.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const fixture=read('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog=read('../data/world/local_route_design.json'),hpPolicy=read('../data/health/h1_synthetic_policy.review.json');
const fresh=freshNaturalValues(),npc={...fresh,endurance:5,recovery:5};
const policy=(agility,balance)=>({version:10,policy_id:'NATURAL-15-REVIEW',initial_values:{...fresh,agility,balance},npc_values:npc,controlled_strike_min:{quick_agility:4,heavy_balance:4},hp_recovery_periods_ms:[0,...Array.from({length:20},(_,i)=>20000-i*900)]});
test('actual V10 Clock: same travel, distinct tactical requirements, no growth, exact retry/reopen',async()=>{
 const intervals=[];
 for(const [agility,balance] of [[1,1],[4,1],[1,4]]){
  const store=createAtomicMemoryStore(),p=policy(agility,balance),subjects=[{actor_id:'FIX-P',current_hp:24,max_hp:24,initialization_id:'INIT-P'},{actor_id:'FIX-W',current_hp:40,max_hp:40,initialization_id:'INIT-W'}],healthReview={policy:hpPolicy,subjects,eligible:subjects.map(s=>({actor_id:s.actor_id,allowed:true}))};
  const opts={fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'M3-TACTICAL-A',healthReview,encounterReview:read('../data/combat/m3_tactical_fixture.review.json'),naturalBalanceReview:p};
  let reject=false,n=0;const port={read:()=>store.read(),compareAndSwap:(a,b)=>reject?false:store.compareAndSwap(a,b)};
  const open=(o={})=>createM1aDemoGateway({...opts,store:port,...o});let g=open();
  const has=async row=>(await g.readView()).choices.some(x=>x.row_id===row);
  const check=async()=>{const v=await g.readView();assert.equal(v.own_status.natural_balance.version,3);assert.deepEqual(v.own_status.natural_balance.values,p.initial_values);assert.equal(v.own_status.health.max,24);assert.equal(await has('TRAIN_STRENGTH'),false);assert.equal(await has('TRAIN_AGILITY'),false);};
  const act=async(row,fault=false)=>{const v=await g.readView(),c=v.choices.find(x=>x.row_id===row);assert.ok(c,row);const cmd={choice_id:c.choice_id,command_id:'N15-'+(++n)},before=store.read();if(fault){reject=true;assert.equal((await g.submit(cmd)).status,'pending');assert.equal(store.read(),before);reject=false;}
   const result=await g.submit(cmd);assert.equal(result.status,'committed');const bytes=store.read();assert.deepEqual((await g.submit(cmd)).receipt,result.receipt);assert.equal(store.read(),bytes);await check();return result.receipt;};
  await check();for(let i=0;i<6;i++)await act('REST_HOME');const start=(await g.readView()).now_ms;
  for(let i=0;i<40&&JSON.parse(store.read()).world.player.location_id!=='LOC-0003';i++)await act(JSON.parse(store.read()).world.player.transit?'RESUME':'TRAVEL');
  assert.equal(JSON.parse(store.read()).world.player.location_id,'LOC-0003');intervals.push((await g.readView()).now_ms-start);
  for(let i=0;i<360&&!await has('M3_TACTICAL_ENTER');i++)await act('WAIT');
  await act('M3_TACTICAL_ENTER');assert.equal(await has('M3_TACTICAL_STRIKE'),agility===4);
  await act('M3_TACTICAL_GUARD');assert.equal(await has('M3_TACTICAL_STRIKE'),balance===4);
  await act(balance===4?'M3_TACTICAL_STRIKE':'M3_TACTICAL_GUARD',true);await act('M3_TACTICAL_WITHDRAW');
  const frame=await g.readFrame(),bytes=store.read();g=open();assert.deepEqual(await g.readFrame(),frame);assert.equal(store.read(),bytes);assert.throws(()=>open({naturalBalanceReview:policy(5,5)}));const bad=JSON.parse(bytes);bad.world.natural_balance.policy.initial_values.strength=20;assert.throws(()=>open({store:{read:()=>canonicalWorldJson(bad),compareAndSwap:()=>{throw Error('must not write');}}}));
 }
 assert.equal(new Set(intervals).size,1);
});

test('V10 Durability actual tactical strike: baseline, mitigation, atomic retry and cold replay',async()=>{
 const results=[];
 for(const durability of [1,5,9,20]){
  const store=createAtomicMemoryStore(),base=policy(4,4),p={...base,initial_values:{...base.initial_values,durability}},subjects=[{actor_id:'FIX-P',current_hp:24,max_hp:24,initialization_id:'INIT-P'},{actor_id:'FIX-W',current_hp:40,max_hp:40,initialization_id:'INIT-W'}];
  const healthReview={policy:{...hpPolicy,version:'H1-natural15-physical-review-v1'},subjects,eligible:subjects.map(s=>({actor_id:s.actor_id,allowed:true}))};
  const encounterReview={...read('../data/combat/m3_tactical_fixture.review.json'),version:'m3-tactical-durability-fixture-v1'};
  const opts={fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'M3-TACTICAL-A',healthReview,encounterReview,naturalBalanceReview:p};
  let reject=false,n=0;const port={read:()=>store.read(),compareAndSwap:(a,b)=>reject?false:store.compareAndSwap(a,b)};
  const open=(o={})=>createM1aDemoGateway({...opts,store:port,...o});let g=open();
  const has=async row=>(await g.readView()).choices.some(x=>x.row_id===row);
  const act=async(row,fault=false)=>{const v=await g.readView(),c=v.choices.find(x=>x.row_id===row);assert.ok(c,row);const cmd={choice_id:c.choice_id,command_id:'DUR-'+(++n)},before=store.read();
   if(fault){reject=true;assert.equal((await g.submit(cmd)).status,'pending');assert.equal(store.read(),before);reject=false;}
   const result=await g.submit(cmd);assert.equal(result.status,'committed');const bytes=store.read();assert.deepEqual((await g.submit(cmd)).receipt,result.receipt);assert.equal(store.read(),bytes);return result.receipt;};
  for(let i=0;i<6;i++)await act('REST_HOME');
  for(let i=0;i<40&&JSON.parse(store.read()).world.player.location_id!=='LOC-0003';i++)await act(JSON.parse(store.read()).world.player.transit?'RESUME':'TRAVEL');
  assert.equal(JSON.parse(store.read()).world.player.location_id,'LOC-0003');
  for(let i=0;i<360&&!await has('M3_TACTICAL_ENTER');i++)await act('WAIT');
  await act('M3_TACTICAL_ENTER');
  const light=await act('M3_TACTICAL_STRIKE');assert.equal(light.content_version,'m3-tactical-durability-review-v1');assert.equal(light.own_effects[0].own_hp_lost,1);
  const before=(await g.readView()).own_status.health.current,heavy=await act('M3_TACTICAL_STRIKE',true),loss=Math.max(1,3-Math.floor((durability-1)/4));
  assert.equal(heavy.content_version,'m3-tactical-durability-review-v1');assert.equal(heavy.own_effects[0].own_durability,durability);assert.equal(heavy.own_effects[0].own_hp_lost,loss);assert.equal(heavy.own_effects[0].own_injury_added,true);assert.equal((await g.readView()).own_status.health.current,before-loss);
  assert.deepEqual((await g.readView()).own_status.natural_balance.values,p.initial_values);
  results.push(loss);
  const frame=await g.readFrame(),bytes=store.read();g=open();assert.deepEqual(await g.readFrame(),frame);assert.equal(store.read(),bytes);
  assert.throws(()=>open({encounterReview:{...encounterReview,version:'m3-tactical-fixture-v1'}}));assert.equal(store.read(),bytes);
  await act('M3_TACTICAL_WITHDRAW');
 }
 assert.deepEqual(results,[3,2,1,1]);
});
