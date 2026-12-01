import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {toTick} from './world_calendar.mjs';
import {openM1aNpc} from './npc_life_m1a.mjs';
import {openNpcClockWindows,stageNpcClockWindows} from './m1a_npc_clock_windows.mjs';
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
