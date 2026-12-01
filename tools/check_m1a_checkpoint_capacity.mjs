// Capacity regression: artificially pad a review-only checkpoint to isolate
// the actual admission/write boundary without thousands of slow fixture actions.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const MAX=3000000;
for(const npcClock of [false,true]){
 test('checkpoint capacity: '+(npcClock?'clock':'legacy')+' rejects unreadable commit and preserves replay',async()=>{
  const inner=createAtomicMemoryStore();let attempts=0,override;
  const store={read:()=>override??inner.read(),compareAndSwap:(a,b)=>{
   attempts++;if(override!==undefined){assert.equal(a,override);override=b;return true;}
   return inner.compareAndSwap(a,b);
  }};
  // The legacy idle fixture path preserves this artificial extension; the legacy
  // work/travel boundary correctly rejects unknown world fields.
  const bind=()=>createM1aDemoGateway({store,fixture,routeCatalog,...(npcClock?{npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED}:{npcPolicy:()=> 'idle'})});
  let gateway=bind();
  const old=await gateway.submit({choice_id:'WAIT-0',command_id:'CAP-FIRST'});
  assert.equal(old.status,'committed');
  const root=JSON.parse(store.read());
  // An unknown private fixture extension is currently admitted by the gateway.
  // It is not user content or a proposed production save field.
  root.world.capacity_test_padding='';
  const empty=canonicalWorldJson(root);
  root.world.capacity_test_padding='x'.repeat(MAX-1-empty.length);
  override=canonicalWorldJson(root);assert.equal(override.length,MAX-1);
  const previous=override;
  gateway=bind();const before=await gateway.readFrame(),writes=attempts;
  const r=await gateway.submit({choice_id:'WAIT-1',command_id:'CAP-NEXT'});
  assert.equal(r.status,'rejected');assert.equal(attempts,writes);
  assert.equal(override,previous);
  assert.deepEqual(await bind().readFrame(),before);
  assert.deepEqual(await gateway.submit({choice_id:'WAIT-0',command_id:'CAP-FIRST'}),old);
  assert.equal(attempts,writes);
  assert.equal((await gateway.reconcile({command_id:'CAP-NEXT'})).status,'pending');
 });
 test('checkpoint capacity: '+(npcClock?'clock':'legacy')+' ordinary commits remain readable',async()=>{
  const store=createAtomicMemoryStore(),bind=()=>createM1aDemoGateway({store,fixture,routeCatalog,...(npcClock?{npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED}:{})});
  const gateway=bind();
  assert.equal((await gateway.submit({choice_id:'WAIT-0',command_id:'CAP-OK'})).status,'committed');
  assert.equal((await bind().readFrame()).receipts.length,1);
 });
}
