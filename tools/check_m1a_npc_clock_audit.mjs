import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createNpcClockAudit} from './m1a_npc_clock_audit.mjs';
import {openNpcClockWindows,stageNpcClockWindows} from './m1a_npc_clock_windows.mjs';
import {openM1aNpc} from './npc_life_m1a.mjs';
import {toTick} from './world_calendar.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const t=toTick(fixture.opening_civil);
const clone=x=>JSON.parse(JSON.stringify(x));
function fresh(){
 const npc=openM1aNpc(fixture,{world_id:'M1A-FIX',epoch_id:'E1',region_id:'FIX-REGION',reservation_id:'FIX-RESERVATION',generation_version:'g1',opening_key:fixture.opening_key,opening_ms:t,opening_event_id:'FIX-OPEN-ENDOW'});
 return {npc,cursor:openNpcClockWindows(npc)};
}
function step(s,elapsed){return stageNpcClockWindows(s,{start_ms:s.cursor.observed_ms,end_ms:t+elapsed});}
const world=s=>({now_ms:s.cursor.observed_ms,npc:clone(s.npc),npc_clock:clone(s.cursor)});
test('incremental audit accepts exact replay, partial windows, and an older valid checkpoint',()=>{
 const start=fresh(),audit=createNpcClockAudit(start);
 for(const elapsed of [0,3000,5000,6000,15000,15000,3000,20000,10000,0,25000])
   audit(world(step(start,elapsed)));
});
test('same-time corruption, future forged cursor and failed validation cannot poison audit cache',()=>{
 const start=fresh(),audit=createNpcClockAudit(start);
 const first=world(step(start,5000));audit(first);
 first.npc.agreement.earned_minor+=1;
 assert.throws(()=>audit(first),/clock causal mismatch/);
 const future=world(step(start,15000));future.npc_clock.npc_revision=0;
 assert.throws(()=>audit(future),/clock causal mismatch/);
 audit(world(step(start,10000)));audit(world(step(start,15000)));
 const skipped=world(start);skipped.now_ms=t+5000;skipped.npc_clock.closed_ms=t+5000;skipped.npc_clock.observed_ms=t+5000;
 assert.throws(()=>audit(skipped),/clock causal mismatch/);
 audit(world(start));
});
test('audit owns its opening copy and does not retain caller-owned world objects',()=>{
 const start=fresh(),original=clone(start),audit=createNpcClockAudit(start);
 start.npc.agreement.rate_minor_per_hour=1;
 const first=world(step(original,5000));audit(first);first.npc.allocations.length=0;
 audit(world(step(original,10000)));
 assert.throws(()=>audit({...world(original),now_ms:t-1}),/clock causal mismatch/);
});
function setup(store=createAtomicMemoryStore()){
 return {store,gateway:createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED})};
}
test('actual gateway cached validation detects modified private state on every read and recovers valid bytes',async()=>{
 const live=createAtomicMemoryStore();let override;
 const {gateway}=setup({read:()=>override??live.read(),compareAndSwap:(a,b)=>live.compareAndSwap(a,b)});
 await gateway.submit({choice_id:'WAIT-0',command_id:'FIRST'});
 const bytes=live.read();await gateway.readFrame();
 const forged=JSON.parse(bytes);forged.world.npc.agreement.earned_minor+=1;override=canonicalWorldJson(forged);
 await assert.rejects(()=>gateway.readFrame(),/clock causal mismatch/);
 override=undefined;assert.equal((await gateway.readFrame()).receipts.length,1);
 assert.equal(live.read(),bytes);
});
test('actual gateway failed CAS does not make future cached state authoritative',async()=>{
 const live=createAtomicMemoryStore();let fail=true;
 const {gateway}=setup({read:()=>live.read(),compareAndSwap:(a,b)=>a===null||!fail?live.compareAndSwap(a,b):false});
 const initial=live.read();
 assert.equal((await gateway.submit({choice_id:'WAIT-0',command_id:'FIRST'})).status,'pending');
 assert.equal(live.read(),initial);assert.equal((await gateway.readFrame()).receipts.length,0);
 fail=false;assert.equal((await gateway.submit({choice_id:'TRAVEL-0',command_id:'OTHER'})).status,'committed');
 assert.equal(JSON.parse(live.read()).world.npc.allocations.length,0);
 await gateway.submit({choice_id:'RESUME-1',command_id:'SECOND'});
 const bytes=live.read(),reopened=setup(live).gateway;
 assert.deepEqual(await gateway.readFrame(),await reopened.readFrame());
 assert.equal(live.read(),bytes);assert.equal(JSON.parse(bytes).world.npc.agreement.earned_minor,2);
});
