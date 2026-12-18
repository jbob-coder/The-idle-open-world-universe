import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NATURAL_ATTRIBUTE_IDS} from './b2_training.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const fixture=read('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog=read('../data/world/local_route_design.json');
const subjects=[{actor_id:'FIX-P',current_hp:5,max_hp:10,initialization_id:'INIT-P'},{actor_id:'FIX-W',current_hp:5,max_hp:10,initialization_id:'INIT-W'}];
const healthReview={policy:read('../data/health/h1_synthetic_policy.review.json'),subjects,eligible:subjects.map(x=>({actor_id:x.actor_id,allowed:true}))};
const initial=Object.fromEntries(NATURAL_ATTRIBUTE_IDS.map(id=>[id,8]));
const policy=recovery=>({version:5,policy_id:'NATURAL-RECOVERY-REVIEW',initial_value:8,sessions_per_point:2,initial_values:{...initial,recovery},walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:600+i*50),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500))});
test('actual gateway recovery rate, carry, exact retry and historical replay',async()=>{
 for(const [recovery,expected] of [[0,[5,5]],[4,[5,6]],[8,[6,7]],[16,[9,10]]]){
  const store=createAtomicMemoryStore(),p=policy(recovery),opts={fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'E-RECOVERY-'+recovery,healthReview,naturalBalanceReview:p};let reject=false;
  const port={read:()=>store.read(),compareAndSwap:(a,b)=>reject?false:store.compareAndSwap(a,b)};
  const open=(o={})=>createM1aDemoGateway({...opts,store:port,...o});let g=open();
  for(let i=0;i<2;i++){
   const v=await g.readView(),c=v.choices.find(x=>x.row_id==='WAIT_MINUTE');assert.ok(c);
   const cmd={choice_id:c.choice_id,command_id:'REC-'+i},before=store.read();
   if(i===0){reject=true;assert.equal((await g.submit(cmd)).status,'pending');assert.equal(store.read(),before);reject=false;}
   assert.equal((await g.submit(cmd)).status,'committed');const bytes=store.read();assert.equal((await g.submit(cmd)).status,'committed');assert.equal(store.read(),bytes);
   const frame=await g.readFrame();assert.equal(frame.view.own_status.health.current,expected[i]);assert.equal(frame.view.own_status.natural_balance.values.recovery,recovery);
   g=open();assert.deepEqual(await g.readFrame(),frame);
   assert.equal(JSON.parse(bytes).world.health.actors.find(a=>a.actor_id==='FIX-W').current_hp,6+i);
  }
  const bytes=store.read();assert.throws(()=>open({naturalBalanceReview:policy(recovery===16?4:16)}));assert.equal(store.read(),bytes);
  const bad=JSON.parse(bytes);bad.world.health.actors.find(a=>a.actor_id==='FIX-P').carry_ms=1+bad.world.health.actors.find(a=>a.actor_id==='FIX-P').carry_ms;
  assert.throws(()=>open({store:{read:()=>canonicalWorldJson(bad),compareAndSwap:()=>{throw Error('must not write');}}}));
 }
});
