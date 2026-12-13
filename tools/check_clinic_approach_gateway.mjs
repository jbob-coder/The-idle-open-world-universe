import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const fixture=read('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog=read('../data/world/local_route_design.json');
test('actual Clock clinic approach opt-in, authority, time, retry and reopen',async()=>{
 for(const enabled of [false,true]){
  const store=createAtomicMemoryStore(),opts={fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'E-CLINIC-ROUTE',clinicApproachReview:enabled},open=(extra={})=>createM1aDemoGateway({...opts,store,...extra});
  let g=open(),seq=0;
  const act=async(row)=>{const v=await g.readView(),c=v.choices.find(x=>x.row_id===row);assert.ok(c,row);const cmd={choice_id:c.choice_id,command_id:'CLINIC-'+(++seq)};const out=await g.submit(cmd);assert.equal(out.status,'committed');const bytes=store.read();assert.equal((await g.submit(cmd)).status,'committed');assert.equal(store.read(),bytes);return out.receipt;};
  const leg=async(row,to)=>{await act(row);for(let i=0;i<100;i++){const v=await g.readView();if(v.location.anchor_id===to)return;assert.equal(v.location.anchor_id,undefined);await act('RESUME');}throw Error('leg did not arrive');};
  await leg('TRAVEL','LOC-0002');await leg('TRAVEL','LOC-0003');await leg('TRAVEL','LOC-0004');
  const v=await g.readView(),before=store.read();assert.equal(v.choices.some(c=>c.row_id==='TRAVEL'),enabled);
  if(!enabled){assert.throws(()=>open({clinicApproachReview:true}));assert.equal(store.read(),before);continue;}
  const denied=open({canTraverse:({route_id})=>route_id!=='RTE-0004'});assert.equal((await denied.readView()).choices.some(c=>c.row_id==='TRAVEL'),false);
  const first=v.choices.find(c=>c.row_id==='TRAVEL'),fault=open({store:{read:()=>store.read(),compareAndSwap:()=>false}});
  assert.equal((await fault.submit({choice_id:first.choice_id,command_id:'CLINIC-FAULT'})).status,'pending');assert.equal(store.read(),before);
  for(const to of ['LOC-0005','LOC-0006','LOC-0009'])await leg('TRAVEL',to);
  const arrived=await g.readView();assert.equal(arrived.now_ms-v.now_ms,380000);assert.equal(arrived.choices.some(c=>c.row_id==='TRAVEL'),false);assert.equal(arrived.choices.some(c=>/TREAT|BUY_SUPPLY|WORK_SHIFT/.test(c.row_id)),false);
  const frame=await g.readFrame();g=open();assert.deepEqual(await g.readFrame(),frame);
  for(const to of ['LOC-0006','LOC-0005','LOC-0004'])await leg('RETURN',to);
  assert.equal((await g.readView()).now_ms-v.now_ms,760000);
  const final=store.read();assert.throws(()=>open({clinicApproachReview:false}));assert.equal(store.read(),final);
  const bad=JSON.parse(final);delete bad.world.clinic_approach_review;assert.throws(()=>open({store:{read:()=>canonicalWorldJson(bad),compareAndSwap:()=>{throw Error('must not write');}}}));
 }
});
