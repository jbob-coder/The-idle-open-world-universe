import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NATURAL_ATTRIBUTE_IDS} from './b2_training.mjs';
import {projectB2Exploration} from './b2_chronicle.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const fixture=read('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog=read('../data/world/local_route_design.json');
test('actual Clock clinic approach opt-in, authority, time, retry and reopen',async()=>{
 for(const enabled of [false,true]){
  const store=createAtomicMemoryStore(),opts={fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'E-CLINIC-ROUTE',clinicApproachReview:enabled},open=(extra={})=>createM1aDemoGateway({...opts,store,...extra});
  let g=open(),seq=0;
  const project=async()=>{const frame=await g.readFrame();return projectB2Exploration(frame.view,frame.receipts.map(r=>({receipt_bytes:JSON.stringify(r)})),opts.expectedEpoch);};
  assert.deepEqual((await project()).map.locations.map(p=>p.id),['LOC-0001']);
  const act=async(row)=>{const v=await g.readView(),c=v.choices.find(x=>x.row_id===row);assert.ok(c,row);const cmd={choice_id:c.choice_id,command_id:'CLINIC-'+(++seq)};const out=await g.submit(cmd);assert.equal(out.status,'committed');const bytes=store.read();assert.equal((await g.submit(cmd)).status,'committed');assert.equal(store.read(),bytes);return out.receipt;};
  const leg=async(row,to)=>{await act(row);for(let i=0;i<100;i++){const v=await g.readView();if(v.location.anchor_id===to)return;assert.equal(v.location.anchor_id,undefined);await act('RESUME');}throw Error('leg did not arrive');};
  await leg('TRAVEL','LOC-0002');await leg('TRAVEL','LOC-0003');await leg('TRAVEL','LOC-0004');
  const v=await g.readView(),before=store.read();assert.equal(v.choices.some(c=>c.row_id==='TRAVEL'),enabled);
  assert.equal((await project()).map.locations.length,4);assert.equal((await project()).map.routes.length,3);
  if(!enabled){assert.throws(()=>open({clinicApproachReview:true}));assert.equal(store.read(),before);continue;}
  const denied=open({canTraverse:({route_id})=>route_id!=='RTE-0004'});assert.equal((await denied.readView()).choices.some(c=>c.row_id==='TRAVEL'),false);
  const first=v.choices.find(c=>c.row_id==='TRAVEL'),fault=open({store:{read:()=>store.read(),compareAndSwap:()=>false}});
  assert.equal((await fault.submit({choice_id:first.choice_id,command_id:'CLINIC-FAULT'})).status,'pending');assert.equal(store.read(),before);
  await act('TRAVEL');const partial=await project();assert.ok(partial);assert.equal(partial.map.current,'In transit');assert.equal(partial.map.locations.length,4);assert.equal(partial.map.routes.length,3);assert.equal(partial.map.remaining_mm,70000);
  for(let i=0;i<100&&(await g.readView()).location.anchor_id!=='LOC-0005';i++)await act('RESUME');
  assert.equal((await g.readView()).location.anchor_id,'LOC-0005');
  assert.equal((await project()).map.locations.length,5);assert.equal((await project()).map.routes.length,4);
  for(const to of ['LOC-0006','LOC-0009'])await leg('TRAVEL',to);
  const arrived=await g.readView();assert.equal(arrived.now_ms-v.now_ms,380000);assert.equal(arrived.choices.some(c=>c.row_id==='TRAVEL'),false);assert.equal(arrived.choices.some(c=>/TREAT|BUY_SUPPLY|WORK_SHIFT/.test(c.row_id)),false);
  const frame=await g.readFrame(),explored=await project();assert.ok(explored);
  assert.deepEqual(explored.map.locations.map(p=>p.id),['LOC-0001','LOC-0002','LOC-0003','LOC-0004','LOC-0005','LOC-0006','LOC-0009']);
  assert.equal(explored.map.current,'Community clinic');assert.equal(explored.map.routes.length,6);assert.equal(explored.journal.entries.length,6);assert.equal(explored.activity.walked_mm,403000);
  const seg=frame.receipts.map(r=>({receipt_bytes:JSON.stringify(r)}));const idx=frame.receipts.findIndex(r=>r.own_effects[0]?.remaining_mm===70000);const forged=JSON.parse(seg[idx].receipt_bytes);forged.own_effects[0].remaining_mm++;seg[idx].receipt_bytes=JSON.stringify(forged);
  assert.equal(projectB2Exploration(frame.view,seg,opts.expectedEpoch),null);
  const sessionBytes=store.read(),session=createM1aPlayerSession({gateway:g,newCommandId:()=> 'CLINIC-SESSION',expectedEpoch:opts.expectedEpoch});const state=await session.refresh();assert.deepEqual(state.map,explored.map);assert.equal(state.view.activity.walked_mm,403000);assert.equal(state.journal.entries.length,6);
  assert.equal(store.read(),sessionBytes);
  g=open();assert.deepEqual(await g.readFrame(),frame);assert.deepEqual(await project(),explored);
  for(const to of ['LOC-0006','LOC-0005','LOC-0004'])await leg('RETURN',to);
  assert.equal((await g.readView()).now_ms-v.now_ms,760000);
  const returned=await project();assert.equal(returned.map.current,'Building entrance');assert.equal(returned.map.locations.length,7);assert.equal(returned.journal.entries.length,6);assert.equal(returned.activity.walked_mm,783000);
  const final=store.read();assert.throws(()=>open({clinicApproachReview:false}));assert.equal(store.read(),final);
  const bad=JSON.parse(final);delete bad.world.clinic_approach_review;assert.throws(()=>open({store:{read:()=>canonicalWorldJson(bad),compareAndSwap:()=>{throw Error('must not write');}}}));
 }
});

test('actual V8 Clock reaches clinic with conditioning and returns without granting treatment',async()=>{
 const initial_values=Object.fromEntries(NATURAL_ATTRIBUTE_IDS.map(id=>[id,8]));initial_values.endurance=7;initial_values.strength=7;
 const naturalBalanceReview={version:8,policy_id:'NATURAL-STRENGTH-PRACTICE-REVIEW',initial_value:8,sessions_per_point:2,initial_values,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:3000),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500)),endurance_conditioning_ms_per_point:120000,strength_sessions_per_point:2};
 const store=createAtomicMemoryStore(),opts={fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'E-V8-CLINIC',clinicApproachReview:true,naturalBalanceReview,economyReview:true,maintenanceQualificationReview:{version:1,policy_id:'MAINTENANCE-QUALIFICATION-REVIEW',minimum_strength:8,minimum_endurance:8}};
 const open=(extra={})=>createM1aDemoGateway({...opts,store,...extra});let g=open(),seq=0,elapsed=0;
 const start=await g.readView();
 async function move(target,direction){
  for(let i=0;i<100;i++){
   const v=await g.readView();if(v.location.anchor_id===target)return;
   const c=v.choices.find(x=>x.row_id===(v.location.route_id?'RESUME':direction));assert.ok(c,target);
   const cmd={choice_id:c.choice_id,command_id:'V8CLINIC-'+(++seq)},out=await g.submit(cmd);
   assert.equal(out.status,'committed');const dt=out.receipt.end_ms-out.receipt.start_ms;assert.ok(dt>0&&dt<=3000);elapsed+=dt;
  }
  assert.fail('route not completed: '+target);
 }
 for(const target of ['LOC-0002','LOC-0003','LOC-0004','LOC-0005','LOC-0006','LOC-0009'])await move(target,'TRAVEL');
 const clinic=await g.readView();assert.equal(clinic.location.anchor_id,'LOC-0009');assert.equal(clinic.own_status.natural_balance.values.endurance,8);assert.equal(clinic.own_status.natural_balance.values.strength,7);
 assert.equal(clinic.choices.some(c=>/TREAT|WORK_SHIFT|BUY_SUPPLY/.test(c.row_id)),false);
 const bytes=store.read(),frame=await g.readFrame();g=open();assert.deepEqual(await g.readFrame(),frame);assert.equal(store.read(),bytes);
 for(const target of ['LOC-0006','LOC-0005','LOC-0004','LOC-0003','LOC-0002','LOC-0001'])await move(target,'RETURN');
 const end=await g.readView();assert.equal(end.location.anchor_id,'LOC-0001');assert.equal(end.now_ms-start.now_ms,elapsed);
 assert.equal(elapsed,2*[6,9,8,100,200,80].reduce((sum,m)=>sum+Math.ceil(m*1000000/3000),0));
 assert.deepEqual(end.own_status.natural_balance.values,{...initial_values,endurance:9});
 const final=store.read(),last=await g.readFrame();g=open();assert.deepEqual(await g.readFrame(),last);assert.equal(store.read(),final);
 assert.throws(()=>open({clinicApproachReview:false}));assert.equal(store.read(),final);
 console.log('V8_CLINIC_RESULT',JSON.stringify({actions:seq,roundTripMm:806000,elapsedMs:elapsed,endurance:9,strength:7,coldReopens:2}));
});
