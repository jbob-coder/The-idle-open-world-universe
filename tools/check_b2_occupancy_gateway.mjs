// Native regression for the private B2 occupancy diagnostic, not admission authority.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {stageNpcClockWindows} from './m1a_npc_clock_windows.mjs';
import {auditB2Occupancy} from './b2_occupancy_audit.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
test('actual gateway occupancy survives refusal, failed CAS, accepted conversation and exact recovery',async()=>{
 const live=createAtomicMemoryStore();let fail=false;
 const store={read:()=>live.read(),compareAndSwap:(a,b)=>fail?false:live.compareAndSwap(a,b)};
 const setup=()=>createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED});
 let gateway=setup(),n=0;
 const act=async row=>{
  const v=await gateway.readView(),c=v.choices.find(x=>x.row_id===row);assert.ok(c,row);
  const x=await gateway.submit({choice_id:c.choice_id,command_id:'OCC-'+(++n)});
  assert.equal(x.status,'committed');return x.receipt;
 };
 const inspect=async()=>{
  const before=store.read();await gateway.readFrame(); // Complete causal audit first.
  const p=auditB2Occupancy(JSON.parse(before));assert.equal(store.read(),before);return p;
 };
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','LOOK','GREET'])await act(row);
 const refused=await act('TALK');assert.equal(refused.outcome,'refused');
 let p=await inspect();
 assert.equal(p.intervals.filter(x=>x.kind==='conversation').length,0);
 assert.equal(p.intervals.filter(x=>x.kind==='travel').length,5);
 let found=false;
 for(let i=0;i<360;i++){
  const w=JSON.parse(store.read()).world;
  const next=stageNpcClockWindows({npc:w.npc,cursor:w.npc_clock},{start_ms:w.now_ms,end_ms:w.now_ms+5000});
  if(!next.npc.allocations.some(x=>x.start_ms<w.now_ms+5000&&w.now_ms<x.end_ms)){found=true;break;}
  await act('WAIT');
 }
 assert.ok(found,'expected a naturally available NPC interval');
 const v=await gateway.readView(),c=v.choices.find(x=>x.row_id==='TALK');assert.ok(c);
 const command={choice_id:c.choice_id,command_id:'OCC-ACCEPT'},before=store.read();
 fail=true;assert.deepEqual(await gateway.submit(command),{status:'pending'});assert.equal(store.read(),before);
 assert.equal((await inspect()).intervals.filter(x=>x.kind==='conversation').length,0);
 fail=false;const accepted=await gateway.submit(command);
 assert.equal(accepted.status,'committed');assert.equal(accepted.receipt.outcome,'completed');
 const committed=store.read();p=await inspect();
 const talk=p.intervals.filter(x=>x.kind==='conversation');
 assert.deepEqual(talk,[{kind:'conversation',start_ms:accepted.receipt.start_ms,end_ms:accepted.receipt.end_ms,actors:['FIX-P','FIX-W'],source_id:accepted.receipt.receipt_id}]);
 assert.equal(talk[0].end_ms-talk[0].start_ms,5000);
 assert.ok(p.intervals.some(x=>x.kind==='work'));
 assert.equal(p.intervals.filter(x=>x.kind==='travel').length,5);
 gateway=setup();assert.deepEqual(await gateway.submit(command),accepted);
 assert.equal(store.read(),committed);assert.deepEqual(await inspect(),p);
 assert.doesNotMatch(JSON.stringify(await gateway.readFrame()),/private-b2-occupancy|FIX-W|authority_evidence_id/);
});
