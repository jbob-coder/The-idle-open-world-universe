// Native Node 22 SQLite regression for the opt-in M1-A clock fixture.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openSegmentedWorldStore} from './world_journal_segments.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const opts={identity:{world_id:'M1A-FIX',seed:NPC_CLOCK_FIXTURE_SEED},
 segmentSize:2,recordFormat:'m1a-demo-gateway-v1'};
const gateway=store=>createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED});
const act=async(g,row,id)=>{
 const c=(await g.readView()).choices.find(x=>x.row_id===row);
 assert.ok(c);
 const result=await g.submit({choice_id:c.choice_id,command_id:id});
 assert.equal(result.status,'committed');
 return result;
};
test('clock fixture survives real segmented SQLite reopen, stale CAS and exact replay',async()=>{
 const path=join(mkdtempSync(join(tmpdir(),'godseed-clock-')),'save.sqlite');
 const memory=createAtomicMemoryStore(),mg=gateway(memory);
 const initial=memory.read(),expected=[];
 for(const [i,row] of ['TRAVEL','WAIT','RESUME'].entries()){
   await act(mg,row,'SQL-'+i);expected.push(memory.read());
 }
 let a=openSegmentedWorldStore(path,{...opts,mode:'create'}),b;
 try{
   let g=gateway(a);assert.equal(a.read(),initial);
   await act(g,'TRAVEL','SQL-0');assert.equal(a.read(),expected[0]);
   let w=JSON.parse(a.read()).world;
   assert.equal(w.npc_clock.observed_ms-w.npc_clock.closed_ms,3000);
   assert.equal(w.npc.agreement.earned_minor,0);
   a.close();a=openSegmentedWorldStore(path,opts);g=gateway(a);
   assert.equal(a.read(),expected[0]);
   b=openSegmentedWorldStore(path,opts);
   const stale=b.read();
   await act(g,'WAIT','SQL-1');assert.equal(a.read(),expected[1]);
   assert.equal(b.compareAndSwap(stale,expected[1]),false);
   assert.equal(b.read(),expected[1]);
   await act(gateway(b),'RESUME','SQL-2');assert.equal(a.read(),expected[2]);
   assert.deepEqual(a.describe(),{revision:3,segment_size:2,segments:[
     {index:0,first_revision:1,last_revision:2,sealed:true},
     {index:1,first_revision:3,last_revision:3,sealed:false}],active_commands:1});
   b.close();b=undefined;a.close();a=openSegmentedWorldStore(path,opts);g=gateway(a);
   assert.equal(a.read(),expected[2]);
   w=JSON.parse(a.read()).world;
   assert.equal(w.npc.agreement.earned_minor,5);
   assert.equal(w.npc.allocations.length,2);
   assert.equal(w.npc_clock.observed_ms-w.npc_clock.closed_ms,1000);
   const frame=await g.readFrame();
   assert.equal(frame.receipts.length,3);
   assert.ok(!JSON.stringify(frame).includes('npc_clock'));
   assert.equal((await g.submit({choice_id:'TRAVEL-0',command_id:'SQL-0'})).status,'committed');
   assert.equal(a.read(),expected[2]);
   assert.throws(()=>openSegmentedWorldStore(path,{...opts,identity:{world_id:'M1A-FIX',seed:'M1A-FIXTURE-v1'}}),/manifest mismatch/);
   assert.equal(a.read(),expected[2]);
 }finally{if(b)b.close();a.close();}
});
