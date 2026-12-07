// Review-only staging adapter for the fixed, unpaid M1-A Clock fixture.
// Never publish compact state separately from its archive block and global
// causal index. Caller MUST authenticate the admitted opening, compact head,
// historical rolling evidence and archive tail in one authoritative transaction.
// No external domain events, payments, new scheduler, persistence or game row.
import {stageNpcClockWindows} from './m1a_npc_clock_windows.mjs';
import {canonicalWorldJson as canon} from './world_persistence_reference.mjs';
import {MAX_TICK} from './world_calendar.mjs';
const HOUR=3600000,STEP=5000,CHUNK=1800000;
const ok=(v,m)=>{if(!v)throw Error(m)};
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const tick=n=>integer(n)&&n<=MAX_TICK;
const exact=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const copy=x=>JSON.parse(canon(x));
function freeze(v){if(v&&typeof v==='object'){for(const child of Object.values(v))freeze(child);Object.freeze(v);}return v;}
export function stageB2NpcArchiveCandidate(source,interval){
 const state=copy(source),i=copy(interval);
 ok(exact(state,['npc','cursor'])&&exact(i,['start_ms','end_ms','archived_window_count']),'invalid archive input');
 const {npc:n,cursor:c}=state;
 ok(n?.version==='npc-m1a-state-v1'&&c?.version==='m1a-npc-clock-v1'&&
  n.world_id==='M1A-FIX'&&n.epoch_id==='E1'&&n.actor_id==='FIX-W'&&
  c.world_id===n.world_id&&c.epoch_id===n.epoch_id&&c.actor_id===n.actor_id&&
  tick(n.opening_ms)&&c.opening_ms===n.opening_ms&&tick(c.closed_ms)&&tick(c.observed_ms)&&
  c.closed_ms>=n.opening_ms&&(c.closed_ms-n.opening_ms)%STEP===0&&
  c.observed_ms>=c.closed_ms&&c.observed_ms-c.closed_ms<STEP,'invalid archive scope/cursor');
 const prior=(c.closed_ms-n.opening_ms)/STEP;
 ok(integer(i.archived_window_count)&&i.archived_window_count===prior&&
  n.revision===prior&&c.npc_revision===prior,'archive tail/revision mismatch');
 ok(tick(i.start_ms)&&tick(i.end_ms)&&i.start_ms===c.observed_ms&&i.end_ms>=i.start_ms&&i.end_ms-i.start_ms<=CHUNK,'invalid archive interval');
 ok(Array.isArray(n.decisions)&&n.decisions.length===0&&exact(n.processed,[])&&
  Array.isArray(n.settlements)&&n.settlements.length===0&&n.agreement?.paid_minor===0&&
  integer(n.agreement.earned_minor)&&n.agreement.earned_minor===n.agreement.payable_minor&&
  integer(n.agreement.carry_numerator)&&n.agreement.carry_numerator<3600000&&n.agreement.rate_minor_per_hour===1800,
  'requires unpaid compact fixture');
 ok(n.condition?.life_status==='living'&&n.condition.basic_maintenance_eligible===true&&n.location_id==='LOC-0003'&&
  n.agreement.id==='FIX-AGREEMENT'&&n.agreement.status==='accepted_active'&&n.agreement.worksite_id===n.location_id,
  'requires unchanged fixture authority');
 ok(Array.isArray(n.allocations)&&n.allocations.length<=HOUR/STEP,'invalid rolling work budget');
 let last=0;
 for(const row of n.allocations){
  const window=(row?.end_ms-n.opening_ms)/STEP;
  ok(tick(row?.start_ms)&&tick(row.end_ms)&&row.end_ms-row.start_ms===STEP&&
   row.end_ms>c.closed_ms-HOUR&&row.end_ms<=c.closed_ms&&row.start_ms>=n.opening_ms&&row.start_ms>=last&&
   Number.isSafeInteger(window)&&window>0&&row.causal_event_id==='FIX-CLOCK-'+window&&
   row.activity_id==='ACT-WORK-1'&&row.agreement_id===n.agreement.id&&row.eligible_elapsed_ms===STEP&&
   integer(row.earned_minor),'invalid rolling work evidence');
  last=row.end_ms;
 }
 // Existing engine retains all rules and event IDs. No duplicate decision logic.
 const staged=stageNpcClockWindows(state,{start_ms:i.start_ms,end_ms:i.end_ms}),next=staged.npc,cursor=staged.cursor;
 const rows=next.allocations.slice(n.allocations.length),decisions=next.decisions;
 const count=(cursor.closed_ms-c.closed_ms)/STEP,first=prior+1;
 ok(integer(count)&&rows.length+decisions.length===count&&Object.keys(next.processed).length===count&&
  next.revision===prior+count&&cursor.npc_revision===next.revision,'invalid staged archive count');
 const ids=new Set([...rows,...decisions].map(x=>x.causal_event_id));
 ok(ids.size===count,'duplicate staged event');
 for(let j=0;j<count;j++){
  const id='FIX-CLOCK-'+(first+j);
  ok(ids.has(id)&&typeof next.processed[id]==='string','invalid staged causal identity');
 }
 const block=count?copy({first,count,allocations:rows,decisions,processed:next.processed}):null;
 const retained=next.allocations.filter(x=>x.end_ms>cursor.closed_ms-HOUR);
 const compact={npc:{...next,allocations:retained,decisions:[],processed:{}},cursor};
 ok(retained.length<=HOUR/STEP&&compact.npc.agreement.earned_minor===compact.npc.agreement.payable_minor&&compact.npc.agreement.paid_minor===0,'invalid compact continuation');
 return freeze({state:compact,block});
}
