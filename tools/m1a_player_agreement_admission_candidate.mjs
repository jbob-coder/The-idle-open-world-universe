// Review-only agreement acceptance stage. Not a vacancy generator, scheduler,
// ledger or authenticated player API. Caller supplies canonical current records
// and verified consent/decision events from one authoritative world transaction.
// Reserve all IDs globally, consume the offer and publish agreement in one CAS.
// Exact command retry returns original committed receipt via existing host.
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const uint=x=>Number.isSafeInteger(x)&&x>=0;
const tick=x=>uint(x)&&x<=315537897599999;
const exact=(o,k)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
const ok=(v,m)=>{if(!v)throw Error(m)};
const termsKeys=['role_id','worksite_id','task_id','worker_account_id','employer_entity_id','employer_account_id','rate_minor_per_hour','currency','effective_from_ms','effective_until_ms','pay_policy_id'];
function validTerms(t){
 return exact(t,termsKeys)&&['role_id','worksite_id','task_id','worker_account_id','employer_entity_id','employer_account_id','pay_policy_id'].every(k=>id(t[k]))&&uint(t.rate_minor_per_hour)&&t.rate_minor_per_hour>0&&t.currency==='CR'&&tick(t.effective_from_ms)&&(t.effective_until_ms===null||tick(t.effective_until_ms)&&t.effective_until_ms>t.effective_from_ms);
}
const sameTerms=(a,b)=>validTerms(a)&&validTerms(b)&&termsKeys.every(k=>a[k]===b[k]);
export function stageM1aPlayerAgreementAdmissionCandidate(context,consent){
 const c=context,o=c?.offer,p=c?.player,e=c?.employer;
 ok(exact(c,['version','world_id','epoch_id','revision','now_ms','player','employer','offer','existing_agreement_ids'])&&c.version==='m1a-player-agreement-review-v1'&&id(c.world_id)&&id(c.epoch_id)&&uint(c.revision)&&tick(c.now_ms),'invalid admission context');
 ok(exact(p,['actor_id','control','life_status','account_id','account_owner_id'])&&id(p.actor_id)&&p.control==='player'&&p.life_status==='living'&&id(p.account_id)&&p.account_owner_id===p.actor_id,'invalid player account authority');
 ok(exact(e,['entity_id','account_id','account_owner_id','representative_actor_id'])&&[e.entity_id,e.account_id,e.representative_actor_id].every(id)&&e.account_owner_id===e.entity_id&&e.entity_id!==p.actor_id&&e.account_id!==p.account_id&&e.representative_actor_id!==p.actor_id,'invalid employer account authority');
 ok(Array.isArray(c.existing_agreement_ids)&&Array.from(c.existing_agreement_ids).every(id)&&new Set(c.existing_agreement_ids).size===c.existing_agreement_ids.length,'invalid agreement registry projection');
 ok(exact(o,['id','version','world_id','epoch_id','candidate_actor_id','status','prepared_ms','expires_ms','terms','employer_decision_event_id','representative_actor_id','eligibility_evidence_id'])&&id(o.id)&&uint(o.version)&&o.version>0&&o.world_id===c.world_id&&o.epoch_id===c.epoch_id&&o.candidate_actor_id===p.actor_id&&o.status==='offered'&&tick(o.prepared_ms)&&tick(o.expires_ms)&&o.prepared_ms<=c.now_ms&&c.now_ms<o.expires_ms&&id(o.employer_decision_event_id)&&id(o.eligibility_evidence_id)&&o.representative_actor_id===e.representative_actor_id&&validTerms(o.terms),'unavailable or invalid employer offer');
 const t=o.terms;
 ok(t.worker_account_id===p.account_id&&t.employer_account_id===e.account_id&&t.employer_entity_id===e.entity_id&&c.now_ms<=t.effective_from_ms&&(t.effective_until_ms===null||c.now_ms<t.effective_until_ms),'offer account or effective interval mismatch');
 ok(exact(consent,['world_id','epoch_id','actor_id','offer_id','offer_version','expected_revision','accepted_ms','agreement_id','accepted_event_id','player_consent_event_id','employer_decision_event_id','terms'])&&consent.world_id===c.world_id&&consent.epoch_id===c.epoch_id&&consent.actor_id===p.actor_id&&consent.offer_id===o.id&&consent.offer_version===o.version&&consent.expected_revision===c.revision&&consent.accepted_ms===c.now_ms&&id(consent.agreement_id)&&id(consent.accepted_event_id)&&id(consent.player_consent_event_id)&&consent.employer_decision_event_id===o.employer_decision_event_id&&sameTerms(consent.terms,t),'stale or mismatched player consent');
 ok(!c.existing_agreement_ids.includes(consent.agreement_id)&&new Set([consent.accepted_event_id,consent.player_consent_event_id,o.employer_decision_event_id,o.eligibility_evidence_id]).size===4,'duplicate agreement or evidence identity');
 // Future-start agreements remain pending. The coordinator must enforce the
 // effective interval at every actual work admission; the NPC reducer alone
 // does not establish this rule. No retroactive work before acceptance.
 // Retain references to existing accounts: no new account, opening grant,
 // hours worked, wage transfer or eligibility decision is created here.
 return {agreement:{id:consent.agreement_id,version:1,...Object.fromEntries(termsKeys.map(k=>[k,t[k]])),worker_id:p.actor_id,status:c.now_ms===t.effective_from_ms?'accepted_active':'accepted_pending',accepted_event_id:consent.accepted_event_id,accepted_ms:c.now_ms,earned_minor:0,payable_minor:0,paid_minor:0,carry_numerator:0},consumed_offer:{id:o.id,version:o.version,status:'accepted'},evidence:{player_consent_event_id:consent.player_consent_event_id,employer_decision_event_id:o.employer_decision_event_id,eligibility_evidence_id:o.eligibility_evidence_id}};
}

// Review-only bridge from scoped discovery to an actual employer decision.
// The authoritative host supplies these records, not the UI or lead generator.
// Each result is staged data only: reserve IDs, update vacancy/offer capacity,
// and publish application/decision/evidence atomically with the real command.
const applicationKeys=['id','world_id','epoch_id','actor_id','vacancy_id','vacancy_version','role_id','employer_entity_id','submitted_ms','discovery_event_id','application_event_id','status'];
function jobContext(c){
 const p=c?.player,e=c?.employer,v=c?.vacancy;
 ok(exact(c,['version','world_id','epoch_id','revision','now_ms','player','employer','vacancy','application'])&&c.version==='m1a-job-application-review-v1'&&id(c.world_id)&&id(c.epoch_id)&&uint(c.revision)&&tick(c.now_ms),'invalid job context');
 ok(exact(p,['actor_id','control','life_status','account_id','account_owner_id'])&&id(p.actor_id)&&p.control==='player'&&p.life_status==='living'&&id(p.account_id)&&p.account_owner_id===p.actor_id,'invalid player account authority');
 ok(exact(e,['entity_id','account_id','account_owner_id','representative_actor_id'])&&[e.entity_id,e.account_id,e.representative_actor_id].every(id)&&e.account_owner_id===e.entity_id&&e.entity_id!==p.actor_id&&e.account_id!==p.account_id&&e.representative_actor_id!==p.actor_id,'invalid employer account authority');
 ok(exact(v,['id','version','world_id','epoch_id','status','role_id','worksite_id','task_id','employer_entity_id','employer_account_id','closes_ms'])&&id(v.id)&&uint(v.version)&&v.version>0&&v.world_id===c.world_id&&v.epoch_id===c.epoch_id&&['open','closed','withdrawn'].includes(v.status)&&[v.role_id,v.worksite_id,v.task_id].every(id)&&v.employer_entity_id===e.entity_id&&v.employer_account_id===e.account_id&&tick(v.closes_ms),'invalid vacancy');
 return {p,e,v};
}
export function stageM1aPlayerJobApplicationCandidate(context,lead,request){
 const c=context,{p,v}=jobContext(c);
 ok(c.application===null&&v.status==='open'&&c.now_ms<v.closes_ms,'vacancy unavailable or existing application');
 ok(exact(lead,['world_id','epoch_id','actor_id','vacancy_id','vacancy_version','observation_event_id','observed_ms','channel'])&&lead.world_id===c.world_id&&lead.epoch_id===c.epoch_id&&lead.actor_id===p.actor_id&&lead.vacancy_id===v.id&&lead.vacancy_version===v.version&&id(lead.observation_event_id)&&tick(lead.observed_ms)&&lead.observed_ms<=c.now_ms&&['direct','report','record'].includes(lead.channel),'invalid scoped job discovery');
 ok(exact(request,['world_id','epoch_id','actor_id','vacancy_id','vacancy_version','expected_revision','submitted_ms','application_id','application_event_id','discovery_event_id'])&&request.world_id===c.world_id&&request.epoch_id===c.epoch_id&&request.actor_id===p.actor_id&&request.vacancy_id===v.id&&request.vacancy_version===v.version&&request.expected_revision===c.revision&&request.submitted_ms===c.now_ms&&id(request.application_id)&&id(request.application_event_id)&&request.discovery_event_id===lead.observation_event_id&&request.application_event_id!==request.discovery_event_id,'stale or mismatched application');
 return {application:{id:request.application_id,world_id:c.world_id,epoch_id:c.epoch_id,actor_id:p.actor_id,vacancy_id:v.id,vacancy_version:v.version,role_id:v.role_id,employer_entity_id:v.employer_entity_id,submitted_ms:c.now_ms,discovery_event_id:lead.observation_event_id,application_event_id:request.application_event_id,status:'submitted'}};
}
export function stageM1aEmployerJobDecisionCandidate(context,decision){
 const c=context,{p,e,v}=jobContext(c),a=c.application;
 ok(exact(a,applicationKeys)&&id(a.id)&&a.world_id===c.world_id&&a.epoch_id===c.epoch_id&&a.actor_id===p.actor_id&&a.vacancy_id===v.id&&uint(a.vacancy_version)&&a.vacancy_version>0&&a.role_id===v.role_id&&a.employer_entity_id===e.entity_id&&tick(a.submitted_ms)&&a.submitted_ms<=c.now_ms&&id(a.discovery_event_id)&&id(a.application_event_id)&&a.discovery_event_id!==a.application_event_id&&a.status==='submitted','invalid pending application');
 ok(exact(decision,['world_id','epoch_id','actor_id','application_id','vacancy_id','vacancy_version','expected_revision','decided_ms','representative_actor_id','decision_event_id','outcome','offer'])&&decision.world_id===c.world_id&&decision.epoch_id===c.epoch_id&&decision.actor_id===p.actor_id&&decision.application_id===a.id&&decision.vacancy_id===v.id&&decision.vacancy_version===v.version&&decision.expected_revision===c.revision&&decision.decided_ms===c.now_ms&&decision.representative_actor_id===e.representative_actor_id&&id(decision.decision_event_id)&&![a.discovery_event_id,a.application_event_id].includes(decision.decision_event_id)&&['offered','declined'].includes(decision.outcome),'stale or unauthorized employer decision');
 const resolved={...a,status:decision.outcome,decision_event_id:decision.decision_event_id,decided_ms:c.now_ms};
 if(decision.outcome==='declined'){
  ok(decision.offer===null,'decline cannot issue offer');
  return {application:resolved,offer:null};
 }
 const o=decision.offer;
 ok(v.status==='open'&&c.now_ms<v.closes_ms&&a.vacancy_version===v.version,'vacancy unavailable or changed');
 ok(exact(o,['id','expires_ms','terms','eligibility_evidence_id'])&&id(o.id)&&tick(o.expires_ms)&&c.now_ms<o.expires_ms&&id(o.eligibility_evidence_id)&&![a.discovery_event_id,a.application_event_id,decision.decision_event_id].includes(o.eligibility_evidence_id)&&validTerms(o.terms),'invalid approved offer terms');
 const t=o.terms;
 ok(t.role_id===v.role_id&&t.worksite_id===v.worksite_id&&t.task_id===v.task_id&&t.worker_account_id===p.account_id&&t.employer_entity_id===e.entity_id&&t.employer_account_id===e.account_id&&c.now_ms<=t.effective_from_ms,'offer differs from vacancy or account authority');
 return {application:{...resolved,offer_id:o.id},offer:{id:o.id,version:1,world_id:c.world_id,epoch_id:c.epoch_id,candidate_actor_id:p.actor_id,status:'offered',prepared_ms:c.now_ms,expires_ms:o.expires_ms,terms:Object.fromEntries(termsKeys.map(k=>[k,t[k]])),employer_decision_event_id:decision.decision_event_id,representative_actor_id:e.representative_actor_id,eligibility_evidence_id:o.eligibility_evidence_id}};
}

// New work only. Resolve historical retries using the verified original receipt
// before checking current terms. The host must authenticate the agreement and
// actual interval, reserve actor occupancy, and commit with the wage reducer.
// Do not silently clip a fact or activate an agreement here.
export function validateM1aNewPlayerWorkIntervalCandidate(agreement,fact){
 const a=agreement,f=fact;
 ok(a&&id(a.id)&&uint(a.version)&&a.version>0&&id(a.worker_id)&&id(a.accepted_event_id)&&tick(a.accepted_ms)&&validTerms(Object.fromEntries(termsKeys.map(k=>[k,a[k]])))&&a.accepted_ms<=a.effective_from_ms&&a.status==='accepted_active','invalid active agreement');
 ok(f&&f.actor_id===a.worker_id&&f.agreement_id===a.id&&f.agreement_version===a.version&&f.employer_entity_id===a.employer_entity_id&&f.employer_account_id===a.employer_account_id&&f.worksite_id===a.worksite_id&&f.authorization_evidence_id===a.accepted_event_id&&f.task_evidence_id===a.task_id,'work agreement binding mismatch');
 ok(tick(f.start_ms)&&tick(f.end_ms)&&f.start_ms<f.end_ms&&f.eligible_elapsed_ms===f.end_ms-f.start_ms&&f.start_ms>=Math.max(a.accepted_ms,a.effective_from_ms)&&(a.effective_until_ms===null||f.end_ms<=a.effective_until_ms),'work outside effective agreement interval');
 return true;
}

// Review-only projection from already resolved, authoritative work time.
// The caller verifies occupancy, task evidence and interruption causality.
// Do not infer eligible work from elapsed or planned time; do not advance time.
export function deriveM1aResolvedWorkFactsCandidate(agreement,admitted,resolved){
 const a=agreement,p=admitted,r=resolved;
 const keys=['world_id','epoch_id','actor_id','activity_id','agreement_id','agreement_version','start_ms','planned_end_ms','subject_revision'];
 ok(exact(p,keys)&&['world_id','epoch_id','actor_id','activity_id','agreement_id'].every(k=>id(p[k]))&&uint(p.agreement_version)&&uint(p.subject_revision)&&tick(p.start_ms)&&tick(p.planned_end_ms)&&p.start_ms<p.planned_end_ms&&a&&p.actor_id===a.worker_id&&p.agreement_id===a.id&&p.agreement_version===a.version,'invalid admitted work slice');
 ok(exact(r,['world_id','epoch_id','actor_id','activity_id','start_ms','end_ms','outcome','qualifying_intervals'])&&['world_id','epoch_id','actor_id','activity_id','start_ms'].every(k=>r[k]===p[k])&&tick(r.end_ms)&&p.start_ms<r.end_ms&&r.end_ms<=p.planned_end_ms&&['completed','interrupted','failed_actual','refused'].includes(r.outcome)&&(r.outcome!=='completed'||r.end_ms===p.planned_end_ms),'invalid resolved work boundary');
 ok(Array.isArray(r.qualifying_intervals)&&r.qualifying_intervals.length<=64&&(r.outcome!=='refused'||r.qualifying_intervals.length===0),'invalid qualifying intervals');
 const seen=new Set(),facts=[];let last=r.start_ms;
 for(const i of r.qualifying_intervals){
  ok(exact(i,['causal_event_id','start_ms','end_ms'])&&id(i.causal_event_id)&&!seen.has(i.causal_event_id)&&tick(i.start_ms)&&tick(i.end_ms)&&last<=i.start_ms&&i.start_ms<i.end_ms&&i.end_ms<=r.end_ms&&Number.isSafeInteger(p.subject_revision+facts.length),'invalid qualifying work interval');
  const f={world_id:p.world_id,epoch_id:p.epoch_id,actor_id:p.actor_id,activity_id:p.activity_id,causal_event_id:i.causal_event_id,agreement_id:a.id,agreement_version:a.version,employer_entity_id:a.employer_entity_id,employer_account_id:a.employer_account_id,worksite_id:a.worksite_id,start_ms:i.start_ms,end_ms:i.end_ms,eligible_elapsed_ms:i.end_ms-i.start_ms,authorization_evidence_id:a.accepted_event_id,task_evidence_id:a.task_id,expected_subject_revision:p.subject_revision+facts.length};
  validateM1aNewPlayerWorkIntervalCandidate(a,f);facts.push(f);seen.add(i.causal_event_id);last=i.end_ms;
 }
 return facts;
}

// Review-only single-position capacity policy. The canonical vacancy owns the
// outstanding offer; do not store a second mutable copy. All transitions and
// historical receipts must be committed by the existing authoritative CAS.
function singlePosition(v){
 const fields=['id','version','world_id','epoch_id','status','role_id','worksite_id','task_id','employer_entity_id','employer_account_id','closes_ms','reservation','filled_agreement_id'];
 ok(exact(v,fields)&&['id','world_id','epoch_id','role_id','worksite_id','task_id','employer_entity_id','employer_account_id'].every(k=>id(v[k]))&&uint(v.version)&&v.version>0&&tick(v.closes_ms)&&['open','closed','withdrawn'].includes(v.status),'invalid single-position vacancy');
 ok((v.filled_agreement_id===null||id(v.filled_agreement_id)&&v.status==='closed')&&!(v.filled_agreement_id!==null&&v.reservation!==null),'invalid filled position');
 if(v.reservation!==null){
  const h=v.reservation,o=h?.offer;
  ok(v.status==='open'&&exact(h,['application_id','vacancy_version','offer'])&&id(h.application_id)&&h.vacancy_version===v.version&&exact(o,['id','version','world_id','epoch_id','candidate_actor_id','status','prepared_ms','expires_ms','terms','employer_decision_event_id','representative_actor_id','eligibility_evidence_id'])&&[o.id,o.candidate_actor_id,o.employer_decision_event_id,o.representative_actor_id,o.eligibility_evidence_id].every(id)&&uint(o.version)&&o.version>0&&o.world_id===v.world_id&&o.epoch_id===v.epoch_id&&o.status==='offered'&&tick(o.prepared_ms)&&tick(o.expires_ms)&&o.prepared_ms<o.expires_ms&&o.expires_ms<=v.closes_ms&&validTerms(o.terms)&&o.terms.role_id===v.role_id&&o.terms.worksite_id===v.worksite_id&&o.terms.task_id===v.task_id&&o.terms.employer_entity_id===v.employer_entity_id&&o.terms.employer_account_id===v.employer_account_id,'invalid vacancy reservation');
 }
 const {reservation,filled_agreement_id,...base}=v;
 return base;
}
export function stageM1aSinglePositionDecisionCandidate(context,decision){
 const v=context?.vacancy,base=singlePosition(v);
 const result=stageM1aEmployerJobDecisionCandidate({...context,vacancy:base},decision);
 if(result.offer===null)return {...result,vacancy:JSON.parse(JSON.stringify(v))};
 ok(v.reservation===null&&v.filled_agreement_id===null&&result.offer.expires_ms<=v.closes_ms,'position reserved or offer exceeds vacancy closing');
 const next={...base,reservation:{application_id:result.application.id,vacancy_version:v.version,offer:result.offer},filled_agreement_id:null};
 singlePosition(next);
 // The result has one canonical offer in vacancy.reservation, not a duplicate.
 return {application:result.application,vacancy:next};
}
export function stageM1aReservedAgreementCandidate(context,consent,vacancy){
 const base=singlePosition(vacancy),h=vacancy.reservation;
 ok(exact(context,['version','world_id','epoch_id','revision','now_ms','player','employer','existing_agreement_ids'])&&h!==null&&base.world_id===context.world_id&&base.epoch_id===context.epoch_id&&context.now_ms<base.closes_ms,'missing or unavailable position reservation');
 const accepted=stageM1aPlayerAgreementAdmissionCandidate({...context,offer:h.offer},consent);
 ok(Number.isSafeInteger(base.version+1),'vacancy version overflow');
 return {...accepted,application_id:h.application_id,vacancy:{...base,version:base.version+1,status:'closed',reservation:null,filled_agreement_id:accepted.agreement.id}};
}
// Called only by an authenticated clock/expiry command. No inferred rejection,
// employment termination, or new vacancy is produced. Retain old offer history.
export function stageM1aExpiredPositionReleaseCandidate(vacancy,now_ms,expected_version){
 const base=singlePosition(vacancy),h=vacancy.reservation;
 ok(h!==null&&tick(now_ms)&&expected_version===base.version&&now_ms>=h.offer.expires_ms&&Number.isSafeInteger(base.version+1),'reservation not expired or stale');
 return {vacancy:{...base,version:base.version+1,status:now_ms>=base.closes_ms?'closed':'open',reservation:null,filled_agreement_id:null},expired_offer:{id:h.offer.id,version:h.offer.version,status:'expired'},application_id:h.application_id};
}
