// Read-only compatibility of the occupancy diagnostic with reviewed stationary waits.
// The diagnostic is not appointment/reservation authority.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {auditB2Occupancy} from './b2_occupancy_audit.mjs';

const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const setup=()=>{
 const store=createAtomicMemoryStore();
 return {store,gateway:createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED})};
};
const commit=async({gateway},row,command_id)=>{
 const {choices}=await gateway.readView();
 const choice=choices.find(c=>c.row_id===row);
 assert.ok(choice,row);
 const result=await gateway.submit({choice_id:choice.choice_id,command_id});
 assert.equal(result.status,'committed');
 return result;
};
const reading=async({gateway,store})=>{
 const bytes=store.read();
 await gateway.readFrame(); // Validate the full checkpoint before projecting.
 const result=auditB2Occupancy(JSON.parse(bytes));
 assert.equal(store.read(),bytes);
 return result;
};

test('a committed stationary minute wait has the same diagnostic NPC work as twelve short waits',async()=>{
 const long=setup(),short=setup();
 const result=await commit(long,'WAIT_MINUTE','OCC-MINUTE');
 for(let i=0;i<12;i++)await commit(short,'WAIT','OCC-SHORT-'+i);
 const actual=await reading(long);
 assert.deepEqual(actual,await reading(short));
 assert.ok(actual.intervals.length>0);
 assert.ok(actual.intervals.every(x=>x.kind==='work'));
 assert.doesNotMatch(JSON.stringify(await long.gateway.readFrame()),/private-b2-occupancy|authority_evidence_id/);
 const bytes=long.store.read();
 assert.deepEqual(await long.gateway.submit({choice_id:'WAIT_MINUTE-0',command_id:'OCC-MINUTE'}),result);
 assert.equal(long.store.read(),bytes);
});

test('a malformed minute wait or unclassified training receipt still fails closed',async()=>{
 const invalid=setup();
 await commit(invalid,'WAIT_MINUTE','OCC-INVALID');
 await invalid.gateway.readFrame();
 const prior=invalid.store.read(), bad=JSON.parse(prior);
 bad.receipts[0].receipt.own_effects.push({kind:'invented'});
 assert.throws(()=>auditB2Occupancy(bad),/invalid minute wait diagnostic/);
 assert.equal(invalid.store.read(),prior);

 const unknown=setup();
 await commit(unknown,'TRAIN_BALANCE','OCC-TRAIN');
 const bytes=unknown.store.read();
 await assert.rejects(reading(unknown),/unsupported diagnostic receipt row/);
 assert.equal(unknown.store.read(),bytes);
});

for(const adapter of ['durable','segmented'])test(adapter+' persists minute-wait occupancy through SQLite reopen and exact retry',async()=>{
 const {mkdtempSync,rmSync}=await import('node:fs');
 const {tmpdir}=await import('node:os');
 const {join}=await import('node:path');
 const {openDurableWorldStore}=await import('./durable_world_store.mjs');
 const {openSegmentedWorldStore}=await import('./world_journal_segments.mjs');
 const open=adapter==='durable'?openDurableWorldStore:openSegmentedWorldStore;
 const dir=mkdtempSync(join(tmpdir(),'godseed-occupancy-minute-'));
 const path=join(dir,'world.sqlite');
 const opts={identity:{world_id:'M1A-FIX',seed:NPC_CLOCK_FIXTURE_SEED},recordFormat:'m1a-demo-gateway-v1',segmentSize:1};
 let store;
 const bind=()=>({store,gateway:createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED})});
 try{
  store=open(path,{...opts,mode:'create'});
  const a=bind(), reference=setup();
  const command={choice_id:'WAIT_MINUTE-0',command_id:'OCC-SQL-MINUTE'};
  const committed=await commit(a,'WAIT_MINUTE',command.command_id);
  assert.equal(committed.receipt.source_choice_id,command.choice_id);
  for(let i=0;i<12;i++)await commit(reference,'WAIT','OCC-SQL-SHORT-'+i);
  const before=store.read(), occupancy=await reading(a);
  assert.deepEqual(occupancy,await reading(reference));
  assert.ok(occupancy.intervals.length>0);
  assert.ok(occupancy.intervals.every(x=>x.kind==='work'));
  store.close();
  store=open(path,opts);
  const reopened=bind();
  assert.equal(store.read(),before);
  assert.deepEqual(await reading(reopened),occupancy);
  assert.deepEqual(await reopened.gateway.submit(command),committed);
  assert.equal(store.read(),before);
  assert.deepEqual(await reading(reopened),occupancy);
  await commit(reopened,'WAIT','OCC-SQL-NEXT');
  await commit(reference,'WAIT','OCC-SQL-NEXT');
  assert.deepEqual(await reading(reopened),await reading(reference));
  if(adapter==='segmented')assert.equal(store.describe().segments.filter(s=>s.sealed).length,2);
 }finally{
  store?.close();
  rmSync(dir,{recursive:true,force:true});
 }
});

test('foundation and controlled training advance NPC work like equal passive time without assigning training occupancy',async()=>{
 const training=setup(), waiting=setup();
 const rows=['TRAIN_BALANCE','TRAIN_BALANCE','TRAIN_BALANCE','TRAIN_CONTROL'];
 for(const [i,row] of rows.entries()){
  const result=await commit(training,row,'OCC-TRAIN-WINDOW-'+i);
  assert.equal(result.receipt.source_row_id,row);
  assert.equal(result.receipt.end_ms-result.receipt.start_ms,60000);
  assert.equal(result.receipt.activity_view,null);
  for(let step=0;step<12;step++)await commit(waiting,'WAIT','OCC-TRAIN-CONTROL-'+i+'-'+step);
  const a=JSON.parse(training.store.read()).world,b=JSON.parse(waiting.store.read()).world;
  assert.equal(a.now_ms,b.now_ms);
  assert.deepEqual(a.npc,b.npc);
  assert.deepEqual(a.npc_clock,b.npc_clock);
 }
 const before=training.store.read();
 const frame=await training.gateway.readFrame();
 assert.deepEqual(frame.receipts.map(r=>r.source_row_id),rows);
 assert.ok((await reading(waiting)).intervals.length>0);
 await assert.rejects(reading(training),/unsupported diagnostic receipt row/);
 assert.equal(training.store.read(),before);
});

for(const adapter of ['durable','segmented'])test(adapter+' preserves NPC scheduling across a controlled-training close and exact retry',async()=>{
 const {mkdtempSync,rmSync}=await import('node:fs');
 const {tmpdir}=await import('node:os');
 const {join}=await import('node:path');
 const {openDurableWorldStore}=await import('./durable_world_store.mjs');
 const {openSegmentedWorldStore}=await import('./world_journal_segments.mjs');
 const open=adapter==='durable'?openDurableWorldStore:openSegmentedWorldStore;
 const dir=mkdtempSync(join(tmpdir(),'godseed-occupancy-training-'));
 const path=join(dir,'world.sqlite');
 const opts={identity:{world_id:'M1A-FIX',seed:NPC_CLOCK_FIXTURE_SEED},recordFormat:'m1a-demo-gateway-v1',segmentSize:2};
 let store;
 const bind=()=>({store,gateway:createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED})});
 const npcEpoch=({store})=>{const {now_ms,npc,npc_clock}=JSON.parse(store.read()).world;return {now_ms,npc,npc_clock};};
 try{
  store=open(path,{...opts,mode:'create'});
  const training=bind(),waiting=setup();
  for(let i=0;i<3;i++){
   await commit(training,'TRAIN_BALANCE','OCC-SQL-TRAIN-'+i);
   await commit(waiting,'WAIT_MINUTE','OCC-SQL-MATCH-'+i);
  }
  const command={choice_id:'TRAIN_CONTROL-3',command_id:'OCC-SQL-CONTROL'};
  const committed=await commit(training,'TRAIN_CONTROL',command.command_id);
  assert.equal(committed.receipt.source_choice_id,command.choice_id);
  await commit(waiting,'WAIT_MINUTE','OCC-SQL-MATCH-3');
  const before=store.read(), epoch=npcEpoch(training);
  assert.deepEqual(epoch,npcEpoch(waiting));
  assert.ok(epoch.npc.allocations.length>0);
  assert.ok(!(await training.gateway.readView()).choices.some(c=>c.row_id==='TRAIN_CONTROL'));
  store.close();
  store=open(path,opts);
  const reopened=bind();
  assert.equal(store.read(),before);
  assert.deepEqual(npcEpoch(reopened),epoch);
  assert.deepEqual(await reopened.gateway.submit(command),committed);
  assert.equal(store.read(),before);
  assert.ok(!(await reopened.gateway.readView()).choices.some(c=>c.row_id==='TRAIN_CONTROL'));
  await commit(reopened,'WAIT_MINUTE','OCC-SQL-SPACING');
  await commit(waiting,'WAIT_MINUTE','OCC-SQL-SPACING');
  assert.deepEqual(npcEpoch(reopened),npcEpoch(waiting));
  assert.ok((await reopened.gateway.readView()).choices.some(c=>c.row_id==='TRAIN_CONTROL'));
  const retained=store.read();
  await assert.rejects(reading(reopened),/unsupported diagnostic receipt row/);
  assert.equal(store.read(),retained);
  if(adapter==='segmented')assert.deepEqual(store.describe().segments.map(s=>s.sealed),[true,true,false]);
 }finally{
  store?.close();
  rmSync(dir,{recursive:true,force:true});
 }
});
