import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NATURAL_ATTRIBUTE_IDS} from './b2_training.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const fixture=read('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog=read('../data/world/local_route_design.json');
const initial=Object.fromEntries(NATURAL_ATTRIBUTE_IDS.map(id=>[id,8]));
const rates=Array.from({length:21},(_,i)=>i===0?0:600+i*50);
const policy=speed=>({version:3,policy_id:'NATURAL-MOVEMENT-REVIEW',initial_value:8,sessions_per_point:2,initial_values:{...initial,movement_speed:speed},walking_rates_mm_per_s:[...rates]});
const opts={fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'E-WALK-REVIEW'};
test('actual gateway movement speed consumes sheet value and replays through CAS',async()=>{
 for(const speed of [0,4,8,16]){
  const store=createAtomicMemoryStore(),p=policy(speed);let reject=false;
  const port={read:()=>store.read(),compareAndSwap:(a,b)=>reject?false:store.compareAndSwap(a,b)};
  const open=(config=p)=>createM1aDemoGateway({...opts,store:port,naturalBalanceReview:config});
  let g=open(),v=await g.readView();assert.equal(v.own_status.natural_balance.values.movement_speed,speed);
  if(speed===0){assert.ok(!v.choices.some(c=>['TRAVEL','RETURN','RESUME'].includes(c.row_id)));assert.equal((await g.submit({choice_id:'TRAVEL-0',command_id:'DENIED'})).status,'rejected');assert.equal(JSON.parse(store.read()).revision,0);continue;}
  const start=v.now_ms,rate=rates[speed],distance=routeCatalog.routes.find(x=>x.id==='RTE-0001').distance_m*1000;
  let i=0;
  while(v.location.anchor_id!=='LOC-0002'){
   const c=v.choices.find(c=>c.row_id===(i?'RESUME':'TRAVEL'));assert.ok(c);const cmd={choice_id:c.choice_id,command_id:'WALK-'+i};
   const before=store.read();if(i===0){reject=true;assert.equal((await g.submit(cmd)).status,'pending');assert.equal(store.read(),before);reject=false;}
   const result=await g.submit(cmd);assert.equal(result.status,'committed');const after=store.read();assert.equal((await g.submit(cmd)).status,'committed');assert.equal(store.read(),after);
   if(i===0&&distance>rate*3)assert.equal(result.receipt.own_effects[0].traversed_mm,rate*3);
   const frame=await g.readFrame();g=open();assert.deepEqual(await g.readFrame(),frame);v=frame.view;
   assert.equal(v.own_status.natural_balance.values.movement_speed,speed);i++;assert.ok(i<40);
  }
  assert.equal(v.now_ms-start,Math.ceil(distance*1000/rate));const bytes=store.read();
  assert.throws(()=>open(policy(speed===16?4:16)));assert.equal(store.read(),bytes);
  const root=JSON.parse(bytes);root.receipts[0].receipt.end_ms++;assert.throws(()=>createM1aDemoGateway({...opts,naturalBalanceReview:p,store:{read:()=>canonicalWorldJson(root),compareAndSwap:()=>{throw Error('must not write');}}}));
 }
});
