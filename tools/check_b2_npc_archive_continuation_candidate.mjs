// Test-only experiment for the named M1 capacity blocker.
// Uses the existing deterministic Clock stage, NOT a new scheduler or storage port.
// Archive kept in memory here; no durable archive, world CAS, migration or admission.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {toTick} from './world_calendar.mjs';
import {canonicalWorldJson as canon} from './world_persistence_reference.mjs';
import {openM1aNpc} from './npc_life_m1a.mjs';
import {openNpcClockWindows,stageNpcClockWindows} from './m1a_npc_clock_windows.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const t=toTick(fixture.opening_civil),HOUR=3600000,STEP=5000,CHUNK=1800000;
const copy=x=>JSON.parse(canon(x));
function fresh(){
 const npc=openM1aNpc(fixture,{world_id:'M1A-FIX',epoch_id:'E1',region_id:'FIX-REGION',reservation_id:'FIX-RESERVATION',generation_version:'g1',opening_key:fixture.opening_key,opening_ms:t,opening_event_id:'FIX-OPEN-ENDOW'});
 return {npc,cursor:openNpcClockWindows(npc)};
}
// Only this fixed, autonomous, unchanged fixture. External domain changes
// (including payments) would need their own authoritative replay/identity proof.
function advance(state,archive,end){
 const prior=canon(state),start=state.cursor.observed_ms,oldClosed=state.cursor.closed_ms;
 assert.ok(end>=start&&end-start<=CHUNK);
 assert.equal(state.npc.decisions.length,0);assert.deepEqual(state.npc.processed,{});
 const staged=stageNpcClockWindows(state,{start_ms:start,end_ms:end});
 assert.equal(canon(state),prior);
 const n=staged.npc,c=staged.cursor,rows=n.allocations.slice(state.npc.allocations.length),decisions=n.decisions;
 const first=(oldClosed-t)/STEP+1,count=(c.closed_ms-oldClosed)/STEP;
 assert.equal(rows.length+decisions.length,count);
 assert.equal(Object.keys(n.processed).length,count);
 assert.equal(n.revision,state.npc.revision+count);
 // Deterministic causal namespace and monotone cursor ensure no ID can be
 // reused across these archive blocks. Do not generalize to external events.
 const ids=new Set([...rows,...decisions].map(x=>x.causal_event_id));
 for(let j=0;j<count;j++){
  const id='FIX-CLOCK-'+(first+j);
  assert.ok(ids.has(id)&&Object.hasOwn(n.processed,id));
 }
 if(count){
  const last=archive.at(-1);
  assert.equal(first,last?last.first+last.count:1);
  archive.push(copy({first,count,allocations:rows,decisions,processed:n.processed}));
 }
 // The real intent reads only preceding-hour work overlap. Use closed_ms,
 // not observed_ms, so a partial five-second window cannot lose evidence.
 const retained=n.allocations.filter(x=>x.end_ms>c.closed_ms-HOUR);
 const compact={npc:{...n,allocations:retained,decisions:[],processed:{}},cursor:c};
 assert.ok(retained.length<=HOUR/STEP);
 assert.equal(compact.npc.agreement.earned_minor,compact.npc.agreement.payable_minor+compact.npc.agreement.paid_minor);
 return compact;
}
function reconstruct(state,archive){
 const all={allocations:[],decisions:[],processed:{}};
 let count=0;
 for(const b of archive){
  assert.equal(b.first,count+1);assert.equal(b.count,b.allocations.length+b.decisions.length);
  assert.equal(Object.keys(b.processed).length,b.count);
  for(const [k,v] of Object.entries(b.processed)){
   assert.equal(Object.hasOwn(all.processed,k),false);all.processed[k]=v;
  }
  all.allocations.push(...b.allocations);all.decisions.push(...b.decisions);count+=b.count;
 }
 assert.equal(count,state.npc.revision);assert.equal(count,(state.cursor.closed_ms-t)/STEP);
 assert.equal(canon(all.allocations.filter(x=>x.end_ms>state.cursor.closed_ms-HOUR)),canon(state.npc.allocations));
 return {npc:{...state.npc,...all},cursor:state.cursor};
}
test('archived continuation is byte-identical to actual unpruned clock across two hours and partial boundaries',()=>{
 let compact=fresh(),full=fresh();const archive=[];
 for(const elapsed of [3001,1800000,3600000,3601001,5400000,7200000]){
  const end=t+elapsed;
  full=stageNpcClockWindows(full,{start_ms:full.cursor.observed_ms,end_ms:end});
  compact=advance(compact,archive,end);
  assert.equal(canon(reconstruct(compact,archive)),canon(full));
  // Detached JSON reload at each boundary. No storage or save claim.
  compact=copy(compact);
 }
 assert.equal(compact.cursor.observed_ms,t+2*HOUR);
 assert.equal(compact.npc.revision,1440);
});
test('actual 24h clock stages retain complete archive with bounded rolling continuation',()=>{
 let compact=fresh();const archive=[];let maxChars=canon(compact).length,maxRows=0;
 for(let i=1;i<=48;i++){
  compact=advance(compact,archive,t+i*CHUNK);
  maxChars=Math.max(maxChars,canon(compact).length);
  maxRows=Math.max(maxRows,compact.npc.allocations.length);
  compact=copy(compact);
 }
 const restored=reconstruct(compact,archive),n=restored.npc;
 assert.equal(compact.cursor.closed_ms,t+24*HOUR);
 assert.equal(compact.cursor.observed_ms,t+24*HOUR);
 assert.equal(n.revision,17280);
 assert.equal(n.allocations.length+n.decisions.length,17280);
 assert.equal(Object.keys(n.processed).length,17280);
 assert.equal(archive.length,48);
 assert.ok(canon(n).length>=4147200);
 assert.ok(maxChars<3000000);assert.ok(maxRows<=720);
 assert.equal(n.agreement.paid_minor,0);
 // Exact integer carry and all retained work intervals reconcile cumulative wages.
 const worked=n.allocations.reduce((s,x)=>s+BigInt(x.end_ms-x.start_ms),0n);
 const numerator=worked*BigInt(n.agreement.rate_minor_per_hour);
 assert.equal(n.agreement.earned_minor,Number(numerator/3600000n));
 assert.equal(n.agreement.carry_numerator,Number(numerator%3600000n));
 assert.equal(n.agreement.earned_minor,n.agreement.payable_minor);
 console.log('24h detached archive experiment:',JSON.stringify({windows:n.revision,allocations:n.allocations.length,decisions:n.decisions.length,segments:archive.length,maxRows,maxChars,fullNpcChars:canon(n).length,archiveChars:archive.reduce((s,b)=>s+canon(b).length,0),earnedMinor:n.agreement.earned_minor,carry:n.agreement.carry_numerator}));
});
