// Native Node + SQLite: fresh clock-mode fixture, no production save migration.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openDurableWorldStore} from './durable_world_store.mjs';
import {openSegmentedWorldStore} from './world_journal_segments.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
import {createNarrativePlayerFlow} from './narrative_player_flow.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const identity={world_id:'M1A-FIX',seed:NPC_CLOCK_FIXTURE_SEED};
const opts={identity,recordFormat:'m1a-demo-gateway-v1',segmentSize:2};
const bind=store=>createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:identity.seed});
const submit=(gateway,row,revision,id)=>gateway.submit({choice_id:row+'-'+revision,command_id:id});
for(const [name,open] of [['durable',openDurableWorldStore],['segmented',openSegmentedWorldStore]]){
 test(name+' clock mode persists partial windows and exact recovery through close/reopen',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'godseed-clock-native-')),path=join(dir,'clock.sqlite');let a,b;
  try{
   a=open(path,{...opts,mode:'create'});let g=bind(a);
   const reference=createAtomicMemoryStore(),rg=bind(reference);
   const initial=a.read();assert.equal(initial,reference.read());
   assert.deepEqual(await submit(g,'TRAVEL',0,'SQL-0'),await submit(rg,'TRAVEL',0,'SQL-0'));
   const partial=a.read(),p=JSON.parse(partial).world;
   assert.equal(partial,reference.read());assert.equal(p.npc.allocations.length,0);
   assert.equal(p.npc_clock.observed_ms-p.npc_clock.closed_ms,3000);
   a.close();a=open(path,opts);g=bind(a);assert.equal(a.read(),partial);
   b=open(path,opts);const competing=bind(b);
   const flow=createNarrativePlayerFlow({gateway:{...g,submit:async c=>{await g.submit(c);throw Error('lost acknowledgement');}},newCommandId:()=> 'SQL-1'});
   await flow.refresh();flow.select('RESUME-1');assert.equal((await flow.continueSelection()).status,'uncertain');
   assert.equal((await submit(rg,'RESUME',1,'SQL-1')).status,'committed');
   const recovered=await flow.refresh(),committed=a.read();
   assert.equal(recovered.pending,null);assert.equal(recovered.segments.length,2);
   assert.equal(committed,reference.read());
   assert.equal(b.compareAndSwap(partial,committed),false);
   assert.equal((await submit(competing,'RESUME',1,'SQL-1')).status,'committed');
   assert.equal(a.read(),committed);
   assert.deepEqual(await submit(competing,'WAIT',2,'SQL-2'),await submit(rg,'WAIT',2,'SQL-2'));
   const final=b.read();assert.equal(final,reference.read());
   a.close();b.close();a=open(path,opts);g=bind(a);assert.equal(a.read(),final);
   const world=JSON.parse(final).world;assert.equal(world.npc.agreement.earned_minor,5);
   assert.equal(world.npc_clock.npc_revision,2);assert.equal(world.npc_clock.observed_ms-world.npc_clock.closed_ms,1000);
   if(a.describe){assert.equal(a.describe().segments.filter(s=>s.sealed).length,1);assert.equal(a.describe().active_commands,1);}
   const view=await g.readFrame();assert.equal(view.receipts.length,3);assert.equal(a.read(),final);
   assert.doesNotMatch(JSON.stringify(view),/npc_clock|earned_minor|FIX-CLOCK-/);
  }finally{a?.close();b?.close();rmSync(dir,{recursive:true,force:true});}
 });
 test(name+' clock identity and causal state mismatch fail without changing saved bytes',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'godseed-clock-native-')),path=join(dir,'clock.sqlite');let a;
  try{
   a=open(path,{...opts,mode:'create'});const g=bind(a);const initial=a.read();
   a.close();assert.throws(()=>open(path,{...opts,identity:{...identity,seed:'M1A-FIXTURE-v1'}}),/manifest mismatch/);
   assert.throws(()=>open(path,{...opts,recordFormat:'world-reference-v1'}),/incompatible/);
   a=open(path,opts);assert.equal(a.read(),initial);
   assert.throws(()=>createM1aDemoGateway({store:a,fixture,routeCatalog,seed:identity.seed}),/incompatible NPC clock/);
   assert.equal(a.read(),initial);
   const memory=createAtomicMemoryStore(),rg=bind(memory);
   assert.equal((await submit(rg,'WAIT',0,'SQL-CORRUPT')).status,'committed');
   const fake=JSON.parse(memory.read());fake.world.npc_clock.npc_revision=0;
   const bad=canonicalWorldJson(fake);
   // Deliberately altered test fixture has a valid storage digest, not valid world causality.
   assert.equal(a.compareAndSwap(initial,bad),true);a.close();a=open(path,opts);
   assert.equal(a.read(),bad);assert.throws(()=>bind(a),/NPC clock causal mismatch/);
   assert.equal(a.read(),bad);
  }finally{a?.close();rmSync(dir,{recursive:true,force:true});}
 });
}

for(const [name,open] of [['durable',openDurableWorldStore],['segmented',openSegmentedWorldStore]]){
 test(name+' relationship evidence survives close and reopen without counting refused conversation as rapport',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'godseed-relationship-native-')),path=join(dir,'world.sqlite');let a;
  try{
   a=open(path,{...opts,mode:'create'});let g=bind(a);
   for(const [i,row] of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','LOOK'].entries())assert.equal((await submit(g,row,i,'REL-'+i)).status,'committed');
   assert.match((await g.readView()).choices.find(c=>c.row_id==='GREET').preview.warning_text,/Familiarity \+1 if/);
   assert.equal((await submit(g,'GREET',6,'REL-6')).receipt.outcome,'refused');
   const talk=await submit(g,'TALK',7,'REL-7');assert.equal(talk.receipt.outcome,'refused');
   const bytes=a.read();a.close();a=open(path,opts);g=bind(a);
   const view=await g.readView();assert.match(view.choices.find(c=>c.row_id==='GREET_AGAIN').preview.warning_text,/Familiarity \+0/);
   assert.match(view.choices.find(c=>c.row_id==='TALK').preview.warning_text,/Rapport \+1 if/);
   assert.deepEqual(await submit(g,'TALK',7,'REL-7'),talk);assert.equal(a.read(),bytes);
   assert.doesNotMatch(JSON.stringify(await g.readFrame()),/recipient_id|last_rapport_evidence|FIX-W/);
  }finally{a?.close();rmSync(dir,{recursive:true,force:true});}
 });
}

for(const [name,open] of [['durable',openDurableWorldStore],['segmented',openSegmentedWorldStore]])test(name+' balance practice survives SQLite close and reopen',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'godseed-practice-native-')),path=join(dir,'clock.sqlite');let a;
 try{
  a=open(path,{...opts,mode:'create'});let g=bind(a);const initial=await g.readView();
  const result=await submit(g,'TRAIN_BALANCE',0,'SQL-TRAIN');assert.equal(result.status,'committed');assert.equal(result.receipt.end_ms-initial.now_ms,60000);
  const bytes=a.read();a.close();a=open(path,opts);g=bind(a);
  assert.deepEqual(await submit(g,'TRAIN_BALANCE',0,'SQL-TRAIN'),result);assert.equal(a.read(),bytes);
  const frame=await g.readFrame();assert.equal(frame.receipts.length,1);assert.equal(frame.receipts[0].source_row_id,'TRAIN_BALANCE');assert.equal(frame.view.now_ms,initial.now_ms+60000);
 }finally{a?.close();rmSync(dir,{recursive:true,force:true});}
});

for(const [name,open] of [['durable',openDurableWorldStore],['segmented',openSegmentedWorldStore]])test(name+' foundation unlock and control practice survive close/reopen',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'godseed-control-native-')),path=join(dir,'clock.sqlite');let a;
 try{
  a=open(path,{...opts,mode:'create'});let g=bind(a);
  for(let i=0;i<3;i++)assert.equal((await submit(g,'TRAIN_BALANCE',i,'FOUND-'+i)).status,'committed');
  const bytes=a.read();a.close();a=open(path,opts);g=bind(a);assert.equal(a.read(),bytes);
  assert.ok((await g.readView()).choices.some(c=>c.row_id==='TRAIN_CONTROL'));
  const result=await submit(g,'TRAIN_CONTROL',3,'SQL-CONTROL');assert.equal(result.status,'committed');
  const after=a.read();a.close();a=open(path,opts);g=bind(a);assert.deepEqual(await submit(g,'TRAIN_CONTROL',3,'SQL-CONTROL'),result);assert.equal(a.read(),after);
  assert.ok(!(await g.readView()).choices.some(c=>c.row_id==='TRAIN_CONTROL'));
  assert.equal((await submit(g,'WAIT_MINUTE',4,'RECOVER')).status,'committed');assert.ok((await g.readView()).choices.some(c=>c.row_id==='TRAIN_CONTROL'));
 }finally{a?.close();rmSync(dir,{recursive:true,force:true});}
});
