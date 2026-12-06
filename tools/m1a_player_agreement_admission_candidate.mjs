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
