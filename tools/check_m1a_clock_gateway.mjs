// Actual gateway integration against explicit fresh clock-mode fixture.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
import {createNarrativePlayerFlow} from './narrative_player_flow.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const setup=(store=createAtomicMemoryStore(),options={})=>({store,gateway:createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,...options})});
const state=store=>JSON.parse(store.read()).world;
async function act(gateway,row,id){const v=await gateway.readView();const c=v.choices.find(x=>x.row_id===row);assert.ok(c);const r=await gateway.submit({choice_id:c.choice_id,command_id:id});assert.equal(r.status,'committed');return r;}
test('actual gateway: five movement actions and three waits yield identical private NPC timeline',async()=>{
 const a=setup(),b=setup();
 for(const [i,row] of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'].entries())await act(a.gateway,row,'MOVE-'+i);
 for(let i=0;i<3;i++)await act(b.gateway,'WAIT','WAIT-'+i);
 const x=state(a.store),y=state(b.store);
 assert.equal(x.now_ms,y.now_ms);assert.deepEqual(x.npc,y.npc);assert.deepEqual(x.npc_clock,y.npc_clock);
 assert.equal(x.npc.allocations.length,3);assert.equal(x.player.location_id,'LOC-0003');assert.equal(y.player.location_id,'LOC-0001');
 assert.equal(x.npc_clock.closed_ms,x.now_ms);assert.equal(x.npc.agreement.earned_minor,7);
 const before=a.store.read();const frame=await a.gateway.readFrame();assert.ok(!JSON.stringify(frame).includes('npc_clock'));assert.ok(!JSON.stringify(frame).includes('earned_minor'));assert.equal(a.store.read(),before);
});
test('actual gateway: partial window restart and lost acknowledgement do not duplicate NPC effects',async()=>{
 const {store,gateway}=setup();await act(gateway,'TRAVEL','FIRST');
 const a=state(store);assert.equal(a.npc.allocations.length,0);assert.equal(a.npc_clock.observed_ms-a.npc_clock.closed_ms,3000);
 const bytes=store.read(),b=setup(store).gateway;assert.equal(store.read(),bytes);
 const flow=createNarrativePlayerFlow({gateway:{...b,submit:async c=>{await b.submit(c);throw Error('lost acknowledgement');}},newCommandId:()=> 'SECOND'});
 await flow.refresh();flow.select('RESUME-1');assert.equal((await flow.continueSelection()).status,'uncertain');
 const s=await flow.refresh();assert.equal(s.pending,null);assert.equal(s.segments.length,2);
 const c=state(store);assert.equal(c.npc.allocations.length,1);assert.equal(c.npc_clock.observed_ms-c.npc_clock.closed_ms,1000);
 const after=store.read();assert.equal((await b.submit({choice_id:'RESUME-1',command_id:'SECOND'})).status,'committed');assert.equal(store.read(),after);
});
test('tampered cursor or private state rejected even if canonical checkpoint envelope is consistent',async()=>{
 const {store,gateway}=setup();await act(gateway,'WAIT','FIRST');const original=store.read();
 for(const mutate of [
  root=>{root.world.npc_clock.closed_ms-=5000;root.world.npc_clock.observed_ms-=5000;},
  root=>{root.world.npc_clock.npc_revision=0;},
  root=>{root.world.npc.agreement.earned_minor+=1;},
  root=>{root.world.npc.allocations=[];}
 ]){const root=JSON.parse(original);mutate(root);const bad=canonicalWorldJson(root);assert.throws(()=>setup({read:()=>bad,compareAndSwap:()=>{throw Error('must not write');}}),/NPC clock causal mismatch/);}
 assert.equal(store.read(),original);
});
test('clock fixture CAS conflict publishes neither player nor NPC state',async()=>{
 const live=createAtomicMemoryStore(),store={read:()=>live.read(),compareAndSwap:(old,next)=>old===null?live.compareAndSwap(old,next):false};
 const {gateway}=setup(store);const before=live.read();
 assert.deepEqual(await gateway.submit({choice_id:'WAIT-0',command_id:'FAIL'}),{status:'pending'});assert.equal(live.read(),before);
 assert.equal((await gateway.reconcile({command_id:'FAIL'})).status,'pending');
});
test('legacy fixtures remain unchanged; opt-in mode refuses incompatible seed and policy',()=>{
 const store=createAtomicMemoryStore();createM1aDemoGateway({store,fixture,routeCatalog});const bytes=store.read();
 assert.throws(()=>setup(store),/invalid fixture checkpoint/);assert.equal(store.read(),bytes);
 assert.throws(()=>setup(createAtomicMemoryStore(),{seed:'M1A-FIXTURE-v1'}),/incompatible NPC clock/);
 assert.throws(()=>setup(createAtomicMemoryStore(),{npcPolicy:()=> 'idle'}),/incompatible NPC clock/);
 const clock=setup();const saved=clock.store.read();
 assert.throws(()=>createM1aDemoGateway({store:clock.store,fixture,routeCatalog,seed:NPC_CLOCK_FIXTURE_SEED}),/incompatible NPC clock/);
 assert.equal(clock.store.read(),saved);
});
