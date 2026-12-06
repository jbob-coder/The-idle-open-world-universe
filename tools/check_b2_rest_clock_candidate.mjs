import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stageB2RestClockCandidate} from './b2_rest_clock_candidate.mjs';
import {openM1aNpc} from './npc_life_m1a.mjs';
import {openNpcClockWindows,stageNpcClockWindows} from './m1a_npc_clock_windows.mjs';
import {createNpcClockAudit} from './m1a_npc_clock_audit.mjs';
import {toTick,MAX_TICK} from './world_calendar.mjs';
import {canonicalWorldJson,createAtomicMemoryStore} from './world_persistence_reference.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const t=toTick(fixture.opening_civil);
const copy=x=>JSON.parse(JSON.stringify(x));
function fresh(){
 const npc=openM1aNpc(fixture,{world_id:'M1A-FIX',epoch_id:'E1',region_id:'FIX-REGION',reservation_id:'FIX-RESERVATION',generation_version:'g1',opening_key:fixture.opening_key,opening_ms:t,opening_event_id:'FIX-OPEN-ENDOW'});
 return {version:'m1a-clock-review-v1',calendar_version:'gregorian-ms-v1',world_id:'M1A-FIX',epoch_id:'E1',revision:0,now_ms:t,player:{actor_id:'FIX-P',location_id:'LOC-0001',transit:null},npc,npc_clock:openNpcClockWindows(npc)};
}
const intent=(w,planned,resolved=planned)=>({world_id:w.world_id,epoch_id:w.epoch_id,actor_id:w.player.actor_id,expected_revision:w.revision,start_ms:w.now_ms,planned_end_ms:w.now_ms+planned,resolved_end_ms:w.now_ms+resolved});
const snapshot=w=>({npc:w.npc,cursor:w.npc_clock});
// Test-only CAS publication to verify composition, not the shipping gateway.
const proposed=(w,p)=>({...w,now_ms:p.interval.end_ms,revision:w.revision+1,npc:p.npc,npc_clock:p.npc_clock});
test('short rest matches actual clock, with no implied health or need effects',()=>{
 const w=fresh(),before=canonicalWorldJson(w),p=stageB2RestClockCandidate(w,intent(w,60000));
 const expected=stageNpcClockWindows(snapshot(w),{start_ms:t,end_ms:t+60000});
 assert.deepEqual(p.npc,expected.npc);assert.deepEqual(p.npc_clock,expected.cursor);
 assert.deepEqual(p.interval,{start_ms:t,end_ms:t+60000,outcome:'completed',remaining_ms:0});
 assert.equal(p.npc.agreement.earned_minor,30);assert.equal(p.npc.agreement.paid_minor,0);
 assert.equal(canonicalWorldJson(w),before);assert.deepEqual(Object.keys(p).sort(),['interval','npc','npc_clock']);
});
test('longer interval fails raw batch limit but bounded staging matches actual clock audit',()=>{
 const w=fresh(),end=t+1805000;
 assert.throws(()=>stageNpcClockWindows(snapshot(w),{start_ms:t,end_ms:end}),/batch limit/);
 const p=stageB2RestClockCandidate(w,intent(w,1805000));
 assert.equal(p.interval.end_ms,end);assert.equal(p.npc_clock.observed_ms,end);
 assert.ok(p.npc.decisions.length>0);assert.ok(p.npc.allocations.length>0);
 const next=proposed(w,p);createNpcClockAudit(snapshot(w))(next);
 assert.equal(next.revision,1);assert.equal(w.npc.revision,0);
});
test('interruption keeps only elapsed time, including partial NPC window, and resume stages fresh interval',()=>{
 const w=fresh(),a=stageB2RestClockCandidate(w,intent(w,60000,3001));
 assert.deepEqual(a.interval,{start_ms:t,end_ms:t+3001,outcome:'interrupted',remaining_ms:56999});
 assert.equal(a.npc.allocations.length,0);assert.equal(a.npc_clock.closed_ms,t);
 const mid=copy(proposed(w,a)),b=stageB2RestClockCandidate(mid,intent(mid,a.interval.remaining_ms));
 const full=stageB2RestClockCandidate(w,intent(w,60000));
 assert.deepEqual(b.npc,full.npc);assert.deepEqual(b.npc_clock,full.npc_clock);
 assert.equal(b.interval.end_ms,t+60000);assert.equal(b.interval.remaining_ms,0);
});
test('foreign scope, stale revision, transit, wrong home, overflow, and budget are rejected',()=>{
 const w=fresh(),i=intent(w,60000),before=canonicalWorldJson(w);
 for(const patch of [{world_id:'OTHER'},{epoch_id:'OTHER'},{actor_id:'OTHER'},{expected_revision:1},{start_ms:t+1},{resolved_end_ms:t},{resolved_end_ms:t+60001},{planned_end_ms:MAX_TICK+1},{extra:true}]){
  assert.throws(()=>stageB2RestClockCandidate(w,{...i,...patch}),/interval/);
 }
 for(const p of [{location_id:'LOC-0003'},{transit:{}},{actor_id:'OTHER'}]){
  assert.throws(()=>stageB2RestClockCandidate({...w,player:{...w.player,...p}},i),/stationary/);
 }
 assert.throws(()=>stageB2RestClockCandidate(w,intent(w,3600001)),/budget/);
 assert.throws(()=>stageB2RestClockCandidate({...w,npc_clock:{...w.npc_clock,observed_ms:t+1}},i),/scope/);
 assert.equal(canonicalWorldJson(w),before);
});
test('CAS competition and failed staging cannot publish partial NPC changes',()=>{
 const w=fresh(),store=createAtomicMemoryStore(),initial=canonicalWorldJson(w);assert.equal(store.compareAndSwap(null,initial),true);
 const a=stageB2RestClockCandidate(w,intent(w,60000,3000)),b=stageB2RestClockCandidate(w,intent(w,60000));
 assert.equal(store.compareAndSwap(initial,canonicalWorldJson(proposed(w,a))),true);
 const partial=store.read();assert.equal(store.compareAndSwap(initial,canonicalWorldJson(proposed(w,b))),false);assert.equal(store.read(),partial);
 const mid=JSON.parse(partial),broken=copy(mid);broken.npc.agreement.rate_minor_per_hour=0;
 assert.throws(()=>stageB2RestClockCandidate(broken,intent(broken,56999)),/invalid agreement state/);
 assert.equal(store.read(),partial);
 const rest=stageB2RestClockCandidate(mid,intent(mid,57000));
 assert.equal(store.compareAndSwap(partial,canonicalWorldJson(proposed(mid,rest))),true);
 assert.deepEqual(JSON.parse(store.read()).npc,JSON.parse(canonicalWorldJson(b.npc)));
 assert.throws(()=>stageB2RestClockCandidate(JSON.parse(store.read()),intent(w,60000)),/interval/);
});
