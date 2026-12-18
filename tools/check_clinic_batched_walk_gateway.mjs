import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NATURAL_ATTRIBUTE_IDS,openNaturalBalance,advanceNaturalBalance} from './b2_training.mjs';
import {clinicApproachSliceMs} from './clinic_approach_review.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
import {normalizeClockFeatureReview} from '../mobile/clock_feature_review_options.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const fixture=read('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog=read('../data/world/local_route_design.json');
const initial_values=Object.fromEntries(NATURAL_ATTRIBUTE_IDS.map(id=>[id,8]));initial_values.endurance=7;initial_values.strength=7;
const naturalBalanceReview={version:8,policy_id:'NATURAL-STRENGTH-PRACTICE-REVIEW',initial_value:8,sessions_per_point:2,initial_values,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:1000),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500)),endurance_conditioning_ms_per_point:120000,strength_sessions_per_point:2};
test('explicit route-context only: default reducer retains 3s, batches stop at arrival',()=>{
 assert.equal(clinicApproachSliceMs(100000,0,1000,8),3000);
 assert.equal(clinicApproachSliceMs(100000,0,1000,8,true),30000);
 assert.equal(clinicApproachSliceMs(8000,0,1000,8,true),8000);
 assert.throws(()=>clinicApproachSliceMs(100000,0,1000,6,true));
 const s=openNaturalBalance({world_id:'M1A-FIX',epoch_id:'E-BATCH',player:{actor_id:'FIX-P'},revision:0,now_ms:1000},naturalBalanceReview);
 const r={world_id:s.world_id,epoch_id:s.epoch_id,actor_id:s.actor_id,source_row_id:'TRAVEL',source_choice_id:'TRAVEL-0',start_ms:1000,end_ms:31000,outcome:'interrupted',own_effects:[{kind:'travel_progress',traversed_mm:30000,remaining_mm:70000}],visible_counterparty_response:null,observed_facts:[],activity_view:{remaining_mm:70000},resulting_public_head:{actor_visible_revision:1}};
 assert.throws(()=>advanceNaturalBalance(s,r));assert.throws(()=>advanceNaturalBalance(s,r,{route_id:'RTE-0001',duration_ms:30000}));assert.throws(()=>advanceNaturalBalance(s,r,{route_id:'RTE-0004',duration_ms:29000}));assert.throws(()=>advanceNaturalBalance(s,r,{route_id:'RTE-0004',duration_ms:30000,forged:true}));
 const next=advanceNaturalBalance(s,r,{route_id:'RTE-0004',duration_ms:30000});assert.equal(next.endurance_toward_next_ms,30000);assert.equal(s.endurance_toward_next_ms,0);
 const config={economyReview:true,awakeningReview:Object.fromEntries(['open','choices','advance','capabilities','status'].map(k=>[k,()=>{}])),healthReview:{policy:{},subjects:[],eligible:[]},encounterReview:{status:'review_only'},naturalBalanceReview,clinicApproachReview:true,clinicBatchedWalkingReview:true};
 assert.equal(normalizeClockFeatureReview(config).clinicBatchedWalkingReview,true);assert.throws(()=>normalizeClockFeatureReview({...config,clinicBatchedWalkingReview:false}));const {clinicApproachReview:drop,...missing}=config;assert.throws(()=>normalizeClockFeatureReview(missing));
});
test('actual Clock batched clinic walk at ordinary speed preserves time, endurance, route access and exact retries',async()=>{
 const store=createAtomicMemoryStore(),opts={fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'E-BATCH-CLINIC',clinicApproachReview:true,clinicBatchedWalkingReview:true,naturalBalanceReview,economyReview:true};
 let reject=false,seq=0,elapsed=0,walked=0,rollback=0;
 const port={read:()=>store.read(),compareAndSwap:(a,b)=>reject?false:store.compareAndSwap(a,b)};
 const open=(extra={})=>createM1aDemoGateway({...opts,store:port,...extra});let g=open();
 const start=await g.readView();
 async function move(target,direction,route,mm){
  let remaining=mm;
  for(let i=0;i<12;i++){
   const v=await g.readView();if(v.location.anchor_id===target){assert.equal(remaining,0);return;}
   const c=v.choices.find(x=>x.row_id===(v.location.route_id?'RESUME':direction));assert.ok(c,target);
   const expected=Math.min(['RTE-0004','RTE-0005','RTE-0008'].includes(route)?30000:3000,remaining);
   const cmd={choice_id:c.choice_id,command_id:'BATCH-'+(++seq)},before=store.read();
   if(expected===30000&&rollback===0){reject=true;assert.equal((await g.submit(cmd)).status,'pending');assert.equal(store.read(),before);reject=false;rollback++;}
   const out=await g.submit(cmd);assert.equal(out.status,'committed');const dt=out.receipt.end_ms-out.receipt.start_ms;assert.equal(dt,expected);remaining-=dt;elapsed+=dt;walked+=dt;
   const effect=out.receipt.own_effects[0];assert.equal(effect.kind,remaining===0?'arrival':'travel_progress');if(remaining>0){assert.equal(effect.traversed_mm,dt);assert.equal(effect.remaining_mm,remaining);}
   const bytes=store.read();assert.equal((await g.submit(cmd)).status,'committed');assert.equal(store.read(),bytes);
  }
  throw Error('route not completed '+target);
 }
 const legs=[['LOC-0002','RTE-0001',6000],['LOC-0003','RTE-0002',9000],['LOC-0004','RTE-0003',8000],['LOC-0005','RTE-0004',100000],['LOC-0006','RTE-0005',200000],['LOC-0009','RTE-0008',80000]];
 for(const [target,route,mm] of legs){if(route==='RTE-0004'){const denied=open({canTraverse:({route_id})=>route_id!=='RTE-0004'});assert.equal((await denied.readView()).choices.some(c=>c.row_id==='TRAVEL'),false);}await move(target,'TRAVEL',route,mm);}
 const clinic=await g.readView();assert.equal(seq,22);assert.equal(elapsed,403000);assert.equal(clinic.location.anchor_id,'LOC-0009');assert.equal(clinic.choices.some(c=>/TREAT|WORK_SHIFT|BUY_SUPPLY/.test(c.row_id)),false);assert.equal(clinic.own_status.natural_balance.values.endurance,10);
 const before=store.read(),frame=await g.readFrame();g=open();assert.deepEqual(await g.readFrame(),frame);assert.equal(store.read(),before);
 const targets=['LOC-0006','LOC-0005','LOC-0004','LOC-0003','LOC-0002','LOC-0001'];
 for(const [i,leg] of [...legs].reverse().entries())await move(targets[i],'RETURN',leg[1],leg[2]);
 const end=await g.readView();assert.equal(seq,44);assert.equal(elapsed,806000);assert.equal(walked,806000);assert.equal(end.now_ms-start.now_ms,elapsed);assert.deepEqual(end.own_status.natural_balance.values,{...initial_values,endurance:13});
 const final=store.read(),last=await g.readFrame();g=open();assert.deepEqual(await g.readFrame(),last);assert.equal(store.read(),final);assert.equal(JSON.parse(final).world.natural_balance.endurance_toward_next_ms,86000);assert.equal(rollback,1);
 assert.throws(()=>open({clinicBatchedWalkingReview:false}));assert.throws(()=>open({clinicApproachReview:false}));assert.equal(store.read(),final);
 const tampered=JSON.parse(final);delete tampered.world.clinic_batched_walking_review;assert.throws(()=>open({store:{read:()=>canonicalWorldJson(tampered),compareAndSwap:()=>{throw Error('must not write');}}}));
 console.log('CLINIC_BATCH_RESULT '+JSON.stringify({actions:seq,previousExpectedActions:272,roundTripMm:walked,elapsedMs:elapsed,endurance:13,carryMs:86000,coldReopens:2,rollbackRecovered:true}));
});
