// Review-only timed appointment on the existing quest lifecycle.
// Trusted coordinator supplies the invitation, current scoped view and actual NPC
// resolution. No new scheduler, receipt writer, canonical actor or automatic grant.
import {projectQuestLifecycle} from './quest_lifecycle_reference.mjs';
import {MAX_TICK} from './world_calendar.mjs';
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const tick=x=>Number.isSafeInteger(x)&&x>=0&&x<=MAX_TICK;
const exact=(x,keys)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const check=(v,m)=>{if(!v)throw Error(m)};
const scope=['world_id','epoch_id','actor_id','instance_id'];
const viewFields=['world_id','epoch_id','actor_id','revision','now_ms','location_id','transit'];
const tokenFields=[...scope,'revision','now_ms','location_id','row_id','end_ms'];
const rows=Object.freeze({APPT_ACCEPT:'Accept the appointment',APPT_EARLY:'Ask to meet earlier',APPT_ATTEND:'Attend the appointment',APPT_CANCEL:'Cancel the appointment'});
export function createLocalAppointmentReview(graph,definition,resolveNpc){
 check(graph&&typeof graph.location==='function'&&typeof resolveNpc==='function'&&exact(definition,['offer','location_id','npc_id','scheduled_ms','deadline_ms','duration_ms']),'invalid appointment configuration');
 const d=JSON.parse(JSON.stringify(definition)),o=Object.freeze(d.offer);
 check(scope.every(k=>id(o?.[k]))&&id(d.npc_id)&&d.npc_id!==o.actor_id&&graph.location(d.location_id)?.kind==='anchor'&&tick(d.scheduled_ms)&&tick(d.deadline_ms)&&Number.isSafeInteger(d.duration_ms)&&d.duration_ms>0&&d.duration_ms<=60000&&o.accept_by_ms!==null&&o.offered_ms<o.accept_by_ms&&o.accept_by_ms<=d.scheduled_ms&&d.scheduled_ms<d.deadline_ms&&d.deadline_ms-d.scheduled_ms>d.duration_ms,'invalid appointment interval');
 projectQuestLifecycle(o,[],o.offered_ms);
 const sc=Object.freeze(Object.fromEntries(scope.map(k=>[k,o[k]])));
 function project(view,facts){
  check(exact(view,viewFields)&&scope.slice(0,3).every(k=>view[k]===o[k])&&Number.isSafeInteger(view.revision)&&view.revision>=0&&tick(view.now_ms)&&graph.location(view.location_id)&&Array.isArray(facts),'invalid appointment view');
  // Only the coordinator's admitted facts may be supplied. No user input is evidence.
  check(facts.every(f=>f?.kind==='accept'?f.complete_by_ms===d.deadline_ms:f?.kind==='resolve'?f.outcome==='completed':f?.kind==='close'&&f.reason==='cancelled'),'unsupported appointment fact');
  return projectQuestLifecycle(o,facts,view.now_ms);
 }
 function choices(view,facts){
  const q=project(view,facts);
  if(view.revision===Number.MAX_SAFE_INTEGER||view.transit!==null||!['available','accepted'].includes(q.status)||view.now_ms>MAX_TICK-d.duration_ms)return Object.freeze([]);
  const end=view.now_ms+d.duration_ms,out=[];
  const add=(row_id,deadline)=>{
   // Quest expiry is exclusive; never offer a command that would commit at expiry.
   if(end>=deadline)return;
   const token=Object.freeze({...sc,revision:view.revision,now_ms:view.now_ms,location_id:view.location_id,row_id,end_ms:end});
   out.push(Object.freeze({token,label:rows[row_id],duration_ms:d.duration_ms}));
  };
  if(q.status==='available'){add('APPT_ACCEPT',o.accept_by_ms);add('APPT_CANCEL',o.accept_by_ms);}
  else{
   add('APPT_CANCEL',d.deadline_ms);
   if(view.location_id===d.location_id)add(view.now_ms<d.scheduled_ms?'APPT_EARLY':'APPT_ATTEND',d.deadline_ms);
  }
  return Object.freeze(out);
 }
 function stage(view,facts,token,commandId){
  check(exact(token,tokenFields)&&id(commandId),'invalid appointment selection');
  const c=choices(view,facts).find(x=>tokenFields.every(k=>x.token[k]===token[k]));
  check(c,'stale or unavailable appointment selection');
  check(!facts.some(f=>f.evidence_id==='RCPT-'+commandId),'appointment receipt identity already used');
  const base={...sc,at_ms:c.token.end_ms,evidence_id:'RCPT-'+commandId};
  let added=null,result,npcEvidence=null;
  if(token.row_id==='APPT_ACCEPT'){added={...base,event_id:'APPT-A-'+commandId,kind:'accept',complete_by_ms:d.deadline_ms};result='accepted';}
  else if(token.row_id==='APPT_CANCEL'){added={...base,event_id:'APPT-C-'+commandId,kind:'close',reason:'cancelled'};result='cancelled';}
  else{
   const request=Object.freeze({...c.token,npc_id:d.npc_id,scheduled_ms:d.scheduled_ms});
   const actual=resolveNpc(request);
   check(exact(actual,['outcome','evidence_id'])&&['completed','refused','unavailable'].includes(actual.outcome)&&id(actual.evidence_id),'missing actual NPC resolution');
   result=actual.outcome;npcEvidence=actual.evidence_id;
   if(result==='completed')added={...base,event_id:'APPT-R-'+commandId,kind:'resolve',outcome:'completed'};
   // A refused/absent early or scheduled meeting consumes the admitted interval
   // but does not close the accepted quest. The host records the actual attempt.
  }
  const nextFacts=Object.freeze([...facts.map(f=>Object.freeze({...f})),...(added?[Object.freeze(added)]:[])]);
  const next=project({...view,now_ms:c.token.end_ms,revision:view.revision+1},nextFacts);
  return Object.freeze({facts:nextFacts,quest:next,end_ms:c.token.end_ms,effect:Object.freeze({kind:'appointment_review',row_id:token.row_id,result}),private_npc_evidence_id:npcEvidence});
 }
 return Object.freeze({project,choices,stage});
}
