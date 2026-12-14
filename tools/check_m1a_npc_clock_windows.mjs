import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {canonicalWorldJson,createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {toTick} from './world_calendar.mjs';
import {openM1aNpc} from './npc_life_m1a.mjs';
import {openNpcClockWindows,stageNpcClockWindows,hasNpcContactWindow} from './m1a_npc_clock_windows.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const t=toTick(fixture.opening_civil);
function fresh(){
 const npc=openM1aNpc(fixture,{world_id:'M1A-FIX',epoch_id:'E1',region_id:'FIX-REGION',
 reservation_id:'FIX-RESERVATION',generation_version:'g1',opening_key:fixture.opening_key,
 opening_ms:t,opening_event_id:'FIX-OPEN-ENDOW'});
 return {npc,cursor:openNpcClockWindows(npc)};
}
const step=(s,end)=>stageNpcClockWindows(s,{start_ms:s.cursor.observed_ms,end_ms:t+end});
test('partial time is retained without future effects',()=>{
 const s=fresh(),a=step(s,3000);
 assert.equal(a.npc.allocations.length,0);assert.equal(a.cursor.closed_ms,t);
 const b=step(a,5000);assert.equal(b.npc.allocations.length,1);
 assert.equal(b.npc.agreement.earned_minor,2);assert.equal(s.npc.revision,0);
});
test('equal fictional time produces exact same NPC state across partitions',()=>{
 const a=step(fresh(),15000);let b=fresh();
 for(const end of [3000,6000,11000,15000])b=step(b,end);
 assert.deepEqual(a,b);assert.equal(a.npc.allocations.length,3);
});
test('reopen a partial window without changing event identity or wages',()=>{
 const a=step(fresh(),3000),b=step(JSON.parse(JSON.stringify(a)),10000);
 assert.deepEqual(b,step(fresh(),10000));
 assert.equal(b.npc.agreement.earned_minor,5);
 assert.deepEqual(b.npc.allocations.map(x=>x.causal_event_id),['FIX-CLOCK-1','FIX-CLOCK-2']);
});
test('actual cognition can refuse independently of player action frequency',()=>{
 const a=step(fresh(),1750000);let b=fresh();
 for(let end=10000;end<=1750000;end+=10000)b=step(b,end);
 assert.deepEqual(a,b);assert.ok(a.npc.decisions.length>0);
 assert.ok(a.npc.allocations.length>0);assert.equal(a.npc.agreement.paid_minor,0);
});
test('stale cursor, gaps, wrong scope and excessive work fail without mutation',()=>{
 const a=step(fresh(),5000),before=JSON.stringify(a);
 assert.throws(()=>stageNpcClockWindows(a,{start_ms:t,end_ms:t+10000}),/noncontiguous/);
 assert.throws(()=>stageNpcClockWindows(a,{start_ms:t+6000,end_ms:t+10000}),/noncontiguous/);
 assert.throws(()=>step({...a,cursor:{...a.cursor,npc_revision:0}},10000),/cursor/);
 assert.throws(()=>step({...a,cursor:{...a.cursor,epoch_id:'OTHER'}},10000),/cursor/);
 assert.throws(()=>step(a,2000000),/batch limit/);
 assert.equal(JSON.stringify(a),before);assert.deepEqual(step(a,5000),a);
});

test('competing clock proposals commit atomically and retry without duplicate wages',()=>{
 const store=createAtomicMemoryStore(), initial=canonicalWorldJson(fresh());
 assert.equal(store.compareAndSwap(null,initial),true);
 const first=store.read(), second=store.read();
 const left=step(JSON.parse(first),3000), right=step(JSON.parse(second),10000);
 assert.equal(store.compareAndSwap(first,canonicalWorldJson(left)),true);
 const partial=store.read();
 assert.equal(store.compareAndSwap(second,canonicalWorldJson(right)),false);
 assert.equal(store.read(),partial);
 const retry=step(JSON.parse(partial),10000);
 assert.equal(store.compareAndSwap(partial,canonicalWorldJson(retry)),true);
 const final=JSON.parse(store.read());
 assert.equal(canonicalWorldJson(final),canonicalWorldJson(step(fresh(),10000)));
 assert.equal(final.npc.agreement.earned_minor,5);
 assert.equal(final.npc.allocations.length,2);
 assert.equal(final.cursor.npc_revision,final.npc.revision);
 assert.throws(()=>stageNpcClockWindows(final,{start_ms:t,end_ms:t+10000}),/noncontiguous/);
 assert.equal(canonicalWorldJson(final),store.read());
});
test('failed staging never publishes a cursor or partial wage history',()=>{
 const store=createAtomicMemoryStore(), initial=canonicalWorldJson(fresh());
 assert.equal(store.compareAndSwap(null,initial),true);
 const detached=JSON.parse(store.read());
 // Fixture-only injected failure: the work reducer rejects the malformed rate.
 detached.npc.agreement.rate_minor_per_hour=0;
 assert.throws(()=>step(detached,5000),/invalid agreement state/);
 assert.equal(store.read(),initial);
 const committed=step(JSON.parse(store.read()),5000);
 assert.equal(store.compareAndSwap(initial,canonicalWorldJson(committed)),true);
 assert.equal(committed.npc.allocations.length,1);
 assert.equal(committed.npc.agreement.earned_minor,2);
});


test('off-grid contact checks both overlapping windows, not only committed allocations',()=>{
 const a=step(fresh(),3078),before=JSON.stringify(a);
 assert.equal(a.cursor.observed_ms-a.cursor.closed_ms,3078);
 assert.equal(a.npc.allocations.length,0);
 assert.equal(hasNpcContactWindow(a,'LOC-0003'),false);
 const actual=step(a,8078);assert.equal(actual.npc.allocations.length,1);
 assert.equal(hasNpcContactWindow(a,'LOC-0003',actual),false);
 assert.equal(JSON.stringify(a),before);
 assert.equal(hasNpcContactWindow(a,'LOC-0004'),false);
 assert.equal(hasNpcContactWindow(fresh(),'LOC-0003'),false);
});
test('off-grid free contact can be admitted without writing the future window',()=>{
 let state=step(fresh(),1500000),found=null;
 for(let i=0;i<120;i++){
  const aligned=state,offset=aligned.cursor.observed_ms-t;
  const a=step(aligned,offset+3078),actual=step(a,offset+8078);
  const projected=step(a,offset+10000);
  const expected=!projected.npc.allocations.some(x=>x.start_ms<a.cursor.observed_ms+5000&&x.end_ms>a.cursor.observed_ms);
  const before=JSON.stringify(a),after=JSON.stringify(actual);
  assert.equal(hasNpcContactWindow(a,'LOC-0003'),expected);
  assert.equal(hasNpcContactWindow(a,'LOC-0003',actual),expected);
  assert.equal(JSON.stringify(a),before);assert.equal(JSON.stringify(actual),after);
  assert.equal(actual.cursor.observed_ms,t+offset+8078);
  assert.equal(projected.cursor.observed_ms,t+offset+10000);
  if(expected){found=a;break;}
  state=step(aligned,offset+5000);
 }
 assert.ok(found,'actual fixture must contain adjacent free contact windows');
 const prior=JSON.stringify(found),restored=JSON.parse(prior);
 assert.equal(hasNpcContactWindow(restored,'LOC-0003'),true);
 assert.equal(JSON.stringify(restored),prior);
});
