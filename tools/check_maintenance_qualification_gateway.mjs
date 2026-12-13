import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NATURAL_ATTRIBUTE_IDS} from './b2_training.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const fixture=read('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog=read('../data/world/local_route_design.json');
const values=Object.fromEntries(NATURAL_ATTRIBUTE_IDS.map(id=>[id,8]));
const policy={version:1,policy_id:'MAINTENANCE-QUALIFICATION-REVIEW',minimum_strength:8,minimum_endurance:8};
test('actual Clock: separate Strength and Endurance qualifications affect jobs, not purchase or wage rate',async()=>{
 for(const [strength,endurance,eligible] of [[7,8,false],[8,7,false],[8,8,true]]){
  const store=createAtomicMemoryStore(),opts={fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'E-MAINTENANCE',economyReview:true,employmentReapplicationReview:true,openingFinanceReview:{version:1,policy_id:'TEST-QUALIFICATION',amount_minor:50},naturalBalanceReview:{version:2,policy_id:'NATURAL-SHEET-REVIEW',initial_value:8,sessions_per_point:2,initial_values:{...values,strength,endurance}},maintenanceQualificationReview:policy};
  let n=0,reject=false;const port={read:()=>store.read(),compareAndSwap:(a,b)=>reject?false:store.compareAndSwap(a,b)};
  const open=(o={})=>createM1aDemoGateway({...opts,store:port,...o});let g=open();
  const has=async row=>(await g.readView()).choices.some(c=>c.row_id===row);
  const act=async(row,fault=false)=>{const v=await g.readView(),c=v.choices.find(x=>x.row_id===row);assert.ok(c,row);const cmd={choice_id:c.choice_id,command_id:'MAINT-'+(++n)},before=store.read();
   if(fault){reject=true;assert.equal((await g.submit(cmd)).status,'pending');assert.equal(store.read(),before);reject=false;}
   const result=await g.submit(cmd);assert.equal(result.status,'committed');const bytes=store.read();assert.equal((await g.submit(cmd)).status,'committed');assert.equal(store.read(),bytes);const frame=await g.readFrame();g=open();assert.deepEqual(await g.readFrame(),frame);return result.receipt;};
  for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])await act(row);
  assert.equal(await has('APPLY_JOB'),eligible);assert.equal(await has('BUY_SUPPLY'),true);await act('BUY_SUPPLY');
  if(eligible){
   await act('APPLY_JOB');
   for(const row of ['RETURN','RESUME','RESUME','RETURN','RESUME','REST_HOME','TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])await act(row);
   assert.equal(await has('ACCEPT_JOB'),false);assert.equal(await has('APPLY_JOB'),true);await act('APPLY_JOB');await act('ACCEPT_JOB');
   const work=await act('WORK_SHIFT',true);assert.equal(work.own_effects[0].paid_minor,30);
   assert.equal((await g.readView()).own_status.credits.clean_minor,60);
  }else{
   const v=await g.readView(),before=store.read();assert.equal((await g.submit({choice_id:'APPLY_JOB-'+v.actor_visible_revision,command_id:'DENY'})).status,'rejected');assert.equal(store.read(),before);
   assert.equal(v.own_status.credits.clean_minor,30);
  }
  const bytes=store.read();assert.throws(()=>open({maintenanceQualificationReview:null}));assert.throws(()=>open({maintenanceQualificationReview:{...policy,minimum_strength:7}}));assert.equal(store.read(),bytes);
  const bad=JSON.parse(bytes);bad.world.maintenance_qualification_review.minimum_strength=0;assert.throws(()=>open({store:{read:()=>canonicalWorldJson(bad),compareAndSwap:()=>{throw Error('must not write');}}}));
 }
});
