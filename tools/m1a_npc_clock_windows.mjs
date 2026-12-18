// Review-only fixed-clock NPC staging for the M1-A synthetic fixture.
// The caller owns the authoritative clock, occupancy and atomic CAS. Never publish
// either half of this result alone. No production activation or save migration.
import {decideM1aNpcIntent} from './m1a_npc_intents.mjs';
import {stageM1aWork,stageM1aRefusal} from './npc_life_m1a.mjs';
const STEP=5000, MAX=315537897599999, LIMIT=360;
const time=x=>Number.isSafeInteger(x)&&x>=0&&x<=MAX;
const ok=(x,m)=>{if(!x)throw Error(m)};
const copy=x=>JSON.parse(JSON.stringify(x));
export function openNpcClockWindows(npc){
  ok(npc?.version==='npc-m1a-state-v1'&&npc.actor_id==='FIX-W'&&
    npc.revision===0&&time(npc.opening_ms)&&npc.allocations.length===0&&
    npc.decisions.length===0,'requires fresh fixture NPC');
  return {version:'m1a-npc-clock-v1',world_id:npc.world_id,epoch_id:npc.epoch_id,
    actor_id:npc.actor_id,opening_ms:npc.opening_ms,observed_ms:npc.opening_ms,
    closed_ms:npc.opening_ms,npc_revision:npc.revision};
}
// Only completed windows produce effects. Partial intervals retain their elapsed
// time in observed_ms; no future wages, early decisions or player-count event IDs.
// No external changes to this fixture NPC between calls are supported here.
export function stageNpcClockWindows(snapshot,{start_ms,end_ms}){
  const {cursor,npc}=copy(snapshot);
  ok(cursor?.version==='m1a-npc-clock-v1'&&npc?.version==='npc-m1a-state-v1'&&
    cursor.actor_id==='FIX-W'&&cursor.actor_id===npc.actor_id&&
    cursor.world_id===npc.world_id&&cursor.epoch_id===npc.epoch_id&&
    cursor.opening_ms===npc.opening_ms&&cursor.npc_revision===npc.revision&&
    time(cursor.opening_ms)&&time(cursor.closed_ms)&&time(cursor.observed_ms)&&
    cursor.closed_ms>=cursor.opening_ms&&
    (cursor.closed_ms-cursor.opening_ms)%STEP===0&&
    cursor.observed_ms>=cursor.closed_ms&&cursor.observed_ms-cursor.closed_ms<STEP,
    'invalid NPC clock cursor');
  ok(time(start_ms)&&time(end_ms)&&start_ms===cursor.observed_ms&&end_ms>=start_ms,
    'noncontiguous NPC clock interval');
  const count=Math.floor((end_ms-cursor.closed_ms)/STEP);
  ok(count<=LIMIT,'NPC clock batch limit');
  let state=npc;
  for(let i=0;i<count;i++){
    const start=cursor.closed_ms,end=start+STEP;
    const event='FIX-CLOCK-'+((end-cursor.opening_ms)/STEP);
    const intent=decideM1aNpcIntent(state,{start_ms:start,end_ms:end});
    const scope={world_id:state.world_id,epoch_id:state.epoch_id,actor_id:state.actor_id,
      causal_event_id:event,expected_subject_revision:state.revision};
    let result=null;
    if(intent==='work'){
      const a=state.agreement;
      result=stageM1aWork(state,{...scope,activity_id:'ACT-WORK-1',agreement_id:a.id,
        agreement_version:a.version,employer_entity_id:a.employer_entity_id,
        employer_account_id:a.employer_account_id,worksite_id:a.worksite_id,
        start_ms:start,end_ms:end,eligible_elapsed_ms:STEP,
        authorization_evidence_id:a.accepted_event_id,task_evidence_id:a.task_id});
    }else if(intent==='refuse'){
      result=stageM1aRefusal(state,{...scope,at_ms:end,
        opportunity_id:'FIX-WORK-OP',decision_id:'FIX-REST'});
    }else ok(intent==='idle','invalid NPC intent');
    if(result){ok(!result.replayed,'unexpected clock event replay');state=result.state;}
    cursor.closed_ms=end;
  }
  cursor.observed_ms=end_ms;cursor.npc_revision=state.revision;
  return {cursor,npc:state};
}

// A five-second contact need not begin on the internal five-second clock grid.
// Inspect all complete windows touched by [start,end), using the existing
// deterministic reducer. The extra partial-window projection is read-only:
// the caller still commits only the actual action interval.
export function hasNpcContactWindow(snapshot,location_id,clockAfter=null){
 const {cursor,npc}=snapshot,start=cursor?.observed_ms;
 if(!time(start)||!time(cursor.closed_ms)||cursor.closed_ms>start||
    start-cursor.closed_ms>=STEP||npc?.location_id!==location_id||
    npc.condition?.life_status!=='living'||start>MAX-STEP)return false;
 const end=start+STEP,remainder=start-cursor.closed_ms;
 const through=end+(remainder===0?0:STEP-remainder);
 if(through>MAX)return false;
 // Aligned actions retain the existing staged interval; off-grid actions
 // inspect the last overlapping window from the pre-action cursor.
 const projected=remainder===0&&clockAfter!==null?clockAfter:
   stageNpcClockWindows(snapshot,{start_ms:start,end_ms:through});
 return projected.cursor.observed_ms===through&&
   projected.npc.location_id===location_id&&
   projected.npc.condition.life_status==='living'&&
   !projected.npc.allocations.some(a=>a.start_ms<end&&a.end_ms>start);
}
