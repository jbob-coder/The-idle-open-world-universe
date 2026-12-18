import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NATURAL_ATTRIBUTE_IDS} from './b2_training.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const subjects=[{actor_id:'FIX-P',current_hp:10,max_hp:10,initialization_id:'INIT-P'},{actor_id:'FIX-W',current_hp:10,max_hp:10,initialization_id:'INIT-W'}];
const healthReview={policy:read('../data/health/h1_synthetic_policy.review.json'),subjects,eligible:subjects.map(x=>({actor_id:x.actor_id,allowed:true}))};
const encounterReview=read('../data/combat/m3_tactical_fixture.review.json'),fixture=read('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog=read('../data/world/local_route_design.json');
const values=Object.fromEntries(NATURAL_ATTRIBUTE_IDS.map(id=>[id,8]));
const policy=agility=>({version:4,policy_id:'NATURAL-TACTICAL-REVIEW',initial_value:7,sessions_per_point:2,initial_values:{...values,balance:7,agility},walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:600+i*50),controlled_strike_min:{quick_agility:8,heavy_balance:8}});
test('actual gateway historical Balance and Agility determine controlled tactical actions',async()=>{
 for(const trained of [false,true]){
  const store=createAtomicMemoryStore(),p=policy(trained?8:7),opts={fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'M3-TACTICAL-A',healthReview,encounterReview,naturalBalanceReview:p};
  let reject=false,n=0;const port={read:()=>store.read(),compareAndSwap:(a,b)=>reject?false:store.compareAndSwap(a,b)};
  const open=(o={})=>createM1aDemoGateway({...opts,store:port,...o});let g=open();
  const has=async row=>(await g.readView()).choices.some(x=>x.row_id===row);
  const act=async(row,fault=false)=>{const v=await g.readView(),c=v.choices.find(x=>x.row_id===row);assert.ok(c,row);const cmd={choice_id:c.choice_id,command_id:'TACT-STAT-'+(++n)},before=store.read();
   if(fault){reject=true;assert.equal((await g.submit(cmd)).status,'pending');assert.equal(store.read(),before);reject=false;}
   const result=await g.submit(cmd);assert.equal(result.status,'committed');const bytes=store.read();assert.equal((await g.submit(cmd)).status,'committed');assert.equal(store.read(),bytes);const frame=await g.readFrame();g=open();assert.deepEqual(await g.readFrame(),frame);return result.receipt;};
  if(trained){for(const row of ['TRAIN_BALANCE','TRAIN_BALANCE','TRAIN_BALANCE','TRAIN_CONTROL','WAIT_MINUTE','TRAIN_CONTROL'])await act(row,row==='TRAIN_CONTROL');}
  assert.equal((await g.readView()).own_status.natural_balance.values.balance,trained?8:7);
  for(let i=0;i<6;i++)await act('REST_HOME');
  for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])await act(row);
  for(let i=0;i<360&&!await has('M3_TACTICAL_ENTER');i++)await act('WAIT');
  await act('M3_TACTICAL_ENTER');assert.equal(await has('M3_TACTICAL_STRIKE'),trained);
  if(!trained){const v=await g.readView(),bytes=store.read();assert.equal((await g.submit({choice_id:'M3_TACTICAL_STRIKE-'+v.actor_visible_revision,command_id:'DENY'})).status,'rejected');assert.equal(store.read(),bytes);}
  await act('M3_TACTICAL_GUARD');assert.equal(await has('M3_TACTICAL_STRIKE'),trained);
  const second=await act(trained?'M3_TACTICAL_STRIKE':'M3_TACTICAL_GUARD',true);assert.equal(second.own_effects[0].own_hp_lost,trained?3:0);
  await act('M3_TACTICAL_WITHDRAW');const bytes=store.read();
  assert.throws(()=>open({naturalBalanceReview:{...p,controlled_strike_min:{quick_agility:8,heavy_balance:7}}}));assert.equal(store.read(),bytes);
  const bad=JSON.parse(bytes);bad.world.natural_balance.value=9;assert.throws(()=>open({store:{read:()=>canonicalWorldJson(bad),compareAndSwap:()=>{throw Error('must not write');}}}));
 }
});
