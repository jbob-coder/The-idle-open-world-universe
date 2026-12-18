// Explicit review-only adapter. No independent store, clock or employer authority.
// Caller must authenticate the current world/revision, actual time and employer decision,
// reserve IDs globally and commit state + receipt together. Never invoke for legacy replay.
import {stageM1aExpiredPositionReleaseCandidate,stageM1aPlayerJobApplicationCandidate,stageM1aSinglePositionDecisionCandidate} from './m1a_player_agreement_admission_candidate.mjs';
import {economyDuration} from './b2_economy_review.mjs';
import {MAX_TICK} from './world_calendar.mjs';
export const B2_EMPLOYMENT_REAPPLICATION_VERSION='b2-employment-reapplication-review-v1';
const copy=x=>JSON.parse(JSON.stringify(x));
const ok=(v,m)=>{if(!v)throw Error(m)};
const tick=x=>Number.isSafeInteger(x)&&x>=0&&x<=MAX_TICK;
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
export function stageB2ExpiredJobReapplicationReview(source,p,request,decision){
 const r=request,a=source?.application,o=source?.jobOffer,v=source?.vacancy;
 ok(exact(r,['world_id','epoch_id','actor_id','offer_id','offer_version','vacancy_version','start_ms','end_ms','revision'])&&
   r.world_id===source?.world_id&&r.epoch_id===source?.epoch_id&&r.actor_id==='FIX-P'&&p?.actor_id===r.actor_id&&
   p.transit===null&&p.location_id===v?.worksite_id&&tick(r.start_ms)&&tick(r.end_ms)&&
   r.end_ms-r.start_ms===economyDuration('APPLY_JOB')&&Number.isSafeInteger(r.revision)&&r.revision>0,'invalid reapplication context');
 ok(a&&o&&v&&source.worker?.agreement===null&&a.status==='offered'&&a.offer_id===o.id&&a.actor_id===r.actor_id&&
   a.world_id===r.world_id&&a.epoch_id===r.epoch_id&&a.vacancy_id===v.id&&a.vacancy_version===v.version&&
   a.employer_entity_id===v.employer_entity_id&&a.role_id===v.role_id&&a.decision_event_id===o.employer_decision_event_id&&
   a.decided_ms===o.prepared_ms&&o.candidate_actor_id===r.actor_id&&o.world_id===r.world_id&&o.epoch_id===r.epoch_id&&
   v.world_id===r.world_id&&v.epoch_id===r.epoch_id&&o.id===r.offer_id&&o.version===r.offer_version&&
   v.version===r.vacancy_version&&o.status==='offered'&&v.status==='open'&&r.start_ms>=o.expires_ms&&r.end_ms<v.closes_ms,'expired offer or vacancy mismatch');
 const w=source.worker;
 ok(w.world_id===r.world_id&&w.epoch_id===r.epoch_id&&w.actor_id===r.actor_id&&w.condition?.life_status==='living'&&
   w.accounts?.worker?.owner_id===r.actor_id&&w.accounts?.worker?.id===o.terms?.worker_account_id&&
   w.accounts?.employer?.owner_id===v.employer_entity_id&&w.accounts?.employer?.id===v.employer_account_id,'employment account or worker scope mismatch');
 const version=source.employment_lifecycle_version,history=source.employment_history;
 ok((version===undefined&&history===undefined)||(version===B2_EMPLOYMENT_REAPPLICATION_VERSION&&Array.isArray(history)),'unsupported employment history');
 // This adapter operates on authenticated state. Full history/ID audit belongs to the coordinator.
 const prior=history??[],event='ECO-'+r.revision;
 const oldIds=new Set([a.id,o.id,a.application_event_id,a.discovery_event_id,a.decision_event_id,o.eligibility_evidence_id]);
 for(const h of prior){
  ok(h?.application&&h?.offer&&h?.expired_offer&&h.application.world_id===r.world_id&&h.application.epoch_id===r.epoch_id&&h.application.actor_id===r.actor_id,'invalid prior employment record');
  for(const x of [h.application.id,h.offer.id,h.application.application_event_id,h.application.discovery_event_id,h.application.decision_event_id,h.offer.eligibility_evidence_id])oldIds.add(x);
 }
 const position={...v,reservation:{application_id:a.id,vacancy_version:v.version,offer:o},filled_agreement_id:null};
 const released=stageM1aExpiredPositionReleaseCandidate(position,r.start_ms,v.version);
 const {reservation,filled_agreement_id,...vacancy}=released.vacancy;
 ok(vacancy.status==='open'&&reservation===null&&filled_agreement_id===null,'vacancy no longer available');
 const player={actor_id:r.actor_id,control:'player',life_status:w.condition.life_status,account_id:source.worker.accounts.worker.id,account_owner_id:source.worker.accounts.worker.owner_id};
 const employer={entity_id:v.employer_entity_id,account_id:v.employer_account_id,account_owner_id:source.worker.accounts.employer.owner_id,representative_actor_id:o.representative_actor_id};
 const scope={world_id:r.world_id,epoch_id:r.epoch_id,actor_id:r.actor_id};
 const ctx={version:'m1a-job-application-review-v1',world_id:r.world_id,epoch_id:r.epoch_id,revision:r.revision-1,now_ms:r.end_ms,player,employer,vacancy,application:null};
 const lead={...scope,vacancy_id:vacancy.id,vacancy_version:vacancy.version,observation_event_id:event+'-LEAD',observed_ms:r.start_ms,channel:'record'};
 const app=stageM1aPlayerJobApplicationCandidate(ctx,lead,{...scope,vacancy_id:vacancy.id,vacancy_version:vacancy.version,expected_revision:ctx.revision,submitted_ms:r.end_ms,application_id:event+'-APP',application_event_id:event+'-APPLY',discovery_event_id:lead.observation_event_id}).application;
 const newIds=[app.id,app.application_event_id,app.discovery_event_id,decision?.decision_event_id];
 if(decision?.outcome==='offered'){
  const n=decision.offer;
  // Keep the existing immediate-accept fixture contract; pending starts require separate admission.
  ok(n?.terms?.effective_from_ms===r.end_ms+economyDuration('ACCEPT_JOB')&&n.expires_ms>n.terms.effective_from_ms,'incompatible fixed-start review offer');
  newIds.push(n.id,n.eligibility_evidence_id);
 }
 ok(new Set(newIds).size===newIds.length&&newIds.every(x=>!oldIds.has(x)),'reused employment evidence identity');
 const result=stageM1aSinglePositionDecisionCandidate({...ctx,application:app,vacancy:released.vacancy},decision);
 const {reservation:newReservation,filled_agreement_id:newFilled,...nextVacancy}=result.vacancy;
 ok(newFilled===null,'unexpected employment admission');
 // Retain the expired record; only the current reservation is replaced. No wages or item effects.
 const state={...copy(source),application:copy(result.application),jobOffer:newReservation?copy(newReservation.offer):null,vacancy:copy(nextVacancy),
   employment_lifecycle_version:B2_EMPLOYMENT_REAPPLICATION_VERSION,employment_history:[...copy(prior),{application:copy(a),offer:copy(o),expired_offer:copy(released.expired_offer),resolved_ms:r.start_ms}]};
 return {state,transition:{kind:'employment_reapplication_review',expired_offer_id:o.id,application_id:app.id,outcome:result.application.status,offer_id:state.jobOffer?.id??null}};
}

// Same authored fixture employer and rate as original APPLY_JOB, with a fresh
// decision identity. No production employer autonomy or automatic renewal.
export function canB2ExpiredJobReapply(e,p,now){
 const o=e?.jobOffer,v=e?.vacancy;
 return !!(p?.actor_id==='FIX-P'&&p.transit===null&&p.location_id===v?.worksite_id&&
  e?.worker?.agreement===null&&e.application?.status==='offered'&&o?.status==='offered'&&v.status==='open'&&
  tick(now)&&now>=o.expires_ms&&now+2*economyDuration('APPLY_JOB')<v.closes_ms);
}
export function stageB2FixtureJobReapply(e,p,start,end,revision){
 ok(canB2ExpiredJobReapply(e,p,start),'reapplication unavailable');
 const o=e.jobOffer,v=e.vacancy,event='ECO-'+revision;
 const scope={world_id:e.world_id,epoch_id:e.epoch_id,actor_id:p.actor_id};
 const result=stageB2ExpiredJobReapplicationReview(e,p,{...scope,offer_id:o.id,offer_version:o.version,vacancy_version:v.version,start_ms:start,end_ms:end,revision},
 {...scope,application_id:event+'-APP',vacancy_id:v.id,vacancy_version:v.version+1,expected_revision:revision-1,decided_ms:end,representative_actor_id:o.representative_actor_id,decision_event_id:event+'-DECIDE',outcome:'offered',offer:{id:event+'-OFFER',expires_ms:Math.min(v.closes_ms,end+60000),terms:{...o.terms,effective_from_ms:end+economyDuration('ACCEPT_JOB')},eligibility_evidence_id:event+'-ELIGIBLE'}});
 return {state:result.state,effects:[{kind:'job_offer',rate_minor_per_hour:result.state.jobOffer.terms.rate_minor_per_hour}]};
}
