// Synthetic acceptance boundaries only, not actual player admission.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openDurableWorldStore} from './durable_world_store.mjs';
import {stageM1aPlayerAgreementAdmissionCandidate as stage,stageM1aPlayerJobApplicationCandidate as apply,stageM1aEmployerJobDecisionCandidate as decide,stageM1aSinglePositionDecisionCandidate as reserve,stageM1aReservedAgreementCandidate as acceptReserved,stageM1aExpiredPositionReleaseCandidate as release} from './m1a_player_agreement_admission_candidate.mjs';
const terms=()=>({role_id:'FIX-ROLE',worksite_id:'FIX-SITE',task_id:'FIX-TASK',worker_account_id:'FIX-PLAYER-ACCOUNT',employer_entity_id:'FIX-ORG',employer_account_id:'FIX-EMPLOYER',rate_minor_per_hour:1800,currency:'CR',effective_from_ms:1200,effective_until_ms:5000,pay_policy_id:'FIX-PAY-POLICY'});
const fresh=()=>({version:'m1a-player-agreement-review-v1',world_id:'M1A-FIX',epoch_id:'E1',revision:3,now_ms:1000,player:{actor_id:'FIX-P',control:'player',life_status:'living',account_id:'FIX-PLAYER-ACCOUNT',account_owner_id:'FIX-P'},employer:{entity_id:'FIX-ORG',account_id:'FIX-EMPLOYER',account_owner_id:'FIX-ORG',representative_actor_id:'FIX-REP'},offer:{id:'FIX-OFFER',version:2,world_id:'M1A-FIX',epoch_id:'E1',candidate_actor_id:'FIX-P',status:'offered',prepared_ms:900,expires_ms:1100,terms:terms(),employer_decision_event_id:'FIX-DECISION',representative_actor_id:'FIX-REP',eligibility_evidence_id:'FIX-ELIGIBLE'},existing_agreement_ids:[]});
const consent=c=>({world_id:c.world_id,epoch_id:c.epoch_id,actor_id:c.player.actor_id,offer_id:c.offer.id,offer_version:c.offer.version,expected_revision:c.revision,accepted_ms:c.now_ms,agreement_id:'FIX-NEW-AGREEMENT',accepted_event_id:'FIX-ACCEPT',player_consent_event_id:'FIX-CONSENT',employer_decision_event_id:c.offer.employer_decision_event_id,terms:{...c.offer.terms}});
function deny(c,f,re){const before=JSON.stringify([c,f]);assert.throws(()=>stage(c,f),re);assert.equal(JSON.stringify([c,f]),before);}
test('accept only existing employer offer and explicit player consent without creating money',()=>{const c=fresh(),f=consent(c),before=JSON.stringify([c,f]),r=stage(c,f);assert.equal(r.agreement.worker_id,'FIX-P');assert.equal(r.agreement.worker_account_id,c.player.account_id);assert.equal(r.agreement.employer_account_id,c.employer.account_id);assert.equal(r.agreement.rate_minor_per_hour,1800);for(const k of ['earned_minor','payable_minor','paid_minor','carry_numerator'])assert.equal(r.agreement[k],0);assert.equal(r.agreement.effective_from_ms,1200);assert.equal(r.agreement.status,'accepted_pending');assert.deepEqual(r.consumed_offer,{id:'FIX-OFFER',version:2,status:'accepted'});assert.deepEqual(Object.keys(r).sort(),['agreement','consumed_offer','evidence']);assert.equal(JSON.stringify([c,f]),before);});
test('missing offer or no employer decision cannot create a job',()=>{const c=fresh(),f=consent(c);for(const offer of [null,{...c.offer,status:'vacancy'},{...c.offer,status:'withdrawn'},{...c.offer,status:'accepted'},{...c.offer,employer_decision_event_id:''},{...c.offer,eligibility_evidence_id:''}])deny({...c,offer},f,/offer/);});
test('exact exclusive expiry and future preparation rejected',()=>{const c=fresh();for(const now_ms of [899,1100,1101]){const x={...c,now_ms};deny(x,consent(x),/offer/);}const x={...c,now_ms:1099};assert.equal(stage(x,consent(x)).agreement.accepted_ms,1099);});
test('prepared agreement terms cannot drift at same version',()=>{const c=fresh(),f=consent(c);for(const [k,v] of Object.entries({rate_minor_per_hour:2000,role_id:'OTHER',task_id:'OTHER',worksite_id:'OTHER',effective_from_ms:1300,effective_until_ms:6000,pay_policy_id:'OTHER'})){const x=fresh();x.offer.terms[k]=v;deny(x,f,/consent/);}});
test('foreign or stale actor world epoch offer and revision denied',()=>{const c=fresh(),f=consent(c);for(const [k,v] of Object.entries({world_id:'OTHER',epoch_id:'E0',actor_id:'FIX-W',offer_id:'OTHER',offer_version:3,expected_revision:4,accepted_ms:999,employer_decision_event_id:'OTHER'}))deny(c,{...f,[k]:v},/consent/);});
test('canonical account ownership and authorized representative must match',()=>{const c=fresh(),f=consent(c);for(const x of [{...c,player:{...c.player,account_owner_id:'OTHER'}},{...c,employer:{...c.employer,account_owner_id:'OTHER'}},{...c,employer:{...c.employer,account_id:c.player.account_id}},{...c,employer:{...c.employer,representative_actor_id:'OTHER'}}])deny(x,f,/authority|offer/);const x=fresh();x.offer.terms.worker_account_id='OTHER';deny(x,consent(x),/account/);});
test('NPC and nonliving actor are not admitted as player',()=>{const c=fresh(),f=consent(c);for(const player of [{...c.player,control:'autonomous'},{...c.player,life_status:'dead'}])deny({...c,player},f,/player/);});
test('duplicate agreement or evidence identity fails closed',()=>{const c=fresh(),f=consent(c);deny({...c,existing_agreement_ids:[f.agreement_id]},f,/duplicate/);deny(c,{...f,player_consent_event_id:f.employer_decision_event_id},/duplicate/);deny({...c,existing_agreement_ids:['A','A']},f,/registry/);});
test('malformed or unapproved terms and ended agreement denied',()=>{for(const patch of [{rate_minor_per_hour:0},{rate_minor_per_hour:1.5},{currency:'DCR'},{effective_until_ms:1100},{pay_policy_id:''},{age:18}]){const c=fresh();Object.assign(c.offer.terms,patch);deny(c,consent(c),/offer/);}const c=fresh();c.offer.terms.effective_from_ms=800;c.offer.terms.effective_until_ms=999;deny(c,consent(c),/interval/);});
test('no caller-supplied wage or age fields',()=>{const c=fresh(),f=consent(c);for(const patch of [{earned_minor:100},{starting_balance:100},{age:18},{eligible:true}])deny(c,{...f,...patch},/consent/);});
test('returned agreement detaches terms; already consumed offer denied',()=>{const c=fresh(),f=consent(c),r=stage(c,f);r.agreement.rate_minor_per_hour=1;assert.equal(c.offer.terms.rate_minor_per_hour,1800);deny({...c,offer:{...c.offer,status:r.consumed_offer.status},existing_agreement_ids:[r.agreement.id]},f,/offer/);});
test('future agreement cannot be active, immediate terms can; retroactive terms denied',()=>{const c=fresh();assert.equal(stage(c,consent(c)).agreement.status,'accepted_pending');c.offer.terms.effective_from_ms=c.now_ms;assert.equal(stage(c,consent(c)).agreement.status,'accepted_active');c.offer.terms.effective_from_ms=c.now_ms-1;deny(c,consent(c),/interval/);});

// A discovered job is not a vacancy, and an application is not an offer.
// Synthetic proof identities stand in for already authenticated world events.
const job=()=>{const c=fresh();return {version:'m1a-job-application-review-v1',world_id:c.world_id,epoch_id:c.epoch_id,revision:1,now_ms:800,player:c.player,employer:c.employer,vacancy:{id:'FIX-VACANCY',version:1,world_id:c.world_id,epoch_id:c.epoch_id,status:'open',role_id:c.offer.terms.role_id,worksite_id:c.offer.terms.worksite_id,task_id:c.offer.terms.task_id,employer_entity_id:c.employer.entity_id,employer_account_id:c.employer.account_id,closes_ms:2000},application:null};};
const lead=c=>({world_id:c.world_id,epoch_id:c.epoch_id,actor_id:c.player.actor_id,vacancy_id:c.vacancy.id,vacancy_version:c.vacancy.version,observation_event_id:'FIX-DISCOVERY',observed_ms:700,channel:'direct'});
const request=c=>({world_id:c.world_id,epoch_id:c.epoch_id,actor_id:c.player.actor_id,vacancy_id:c.vacancy.id,vacancy_version:c.vacancy.version,expected_revision:c.revision,submitted_ms:c.now_ms,application_id:'FIX-APPLICATION',application_event_id:'FIX-APPLY',discovery_event_id:'FIX-DISCOVERY'});
const pending=()=>{const c=job();return {...c,revision:2,now_ms:900,application:apply(c,lead(c),request(c)).application};};
const decision=c=>({world_id:c.world_id,epoch_id:c.epoch_id,actor_id:c.player.actor_id,application_id:c.application?.id??'FIX-APPLICATION',vacancy_id:c.vacancy.id,vacancy_version:c.vacancy.version,expected_revision:c.revision,decided_ms:c.now_ms,representative_actor_id:c.employer.representative_actor_id,decision_event_id:'FIX-DECISION',outcome:'offered',offer:{id:'FIX-OFFER',expires_ms:1100,terms:terms(),eligibility_evidence_id:'FIX-ELIGIBLE'}});
test('real vacancy and scoped discovery submit only application; separate employer offer composes with acceptance',()=>{
 const c=job(),f=request(c),l=lead(c),before=JSON.stringify([c,f,l]),a=apply(c,l,f);
 assert.equal(a.application.status,'submitted');assert.deepEqual(Object.keys(a),['application']);assert.equal(JSON.stringify([c,f,l]),before);
 const d={...c,revision:2,now_ms:900,application:a.application},r=decide(d,decision(d));assert.equal(r.application.status,'offered');assert.equal(r.application.offer_id,r.offer.id);
 const accepted={...fresh(),offer:r.offer};const agreement=stage(accepted,consent(accepted));
 assert.equal(agreement.agreement.status,'accepted_pending');assert.equal(agreement.agreement.earned_minor,0);assert.equal(agreement.agreement.worker_id,c.player.actor_id);
});
test('hidden or internal lead, foreign actor and stale vacancy do not submit',()=>{
 const c=job(),l=lead(c),f=request(c);
 for(const x of [null,{...l,channel:'internal'},{...l,actor_id:'OTHER'},{...l,epoch_id:'E0'},{...l,vacancy_version:2},{...l,observed_ms:801}])assert.throws(()=>apply(c,x,f),/discovery/);
 for(const x of [{...c,vacancy:{...c.vacancy,status:'closed'}},{...c,now_ms:c.vacancy.closes_ms},{...c,application:apply(c,l,f).application}])assert.throws(()=>apply(x,l,f),/unavailable|existing/);
});
test('application binds exact player intent, not caller eligibility or offered wage',()=>{
 const c=job(),l=lead(c),f=request(c);
 for(const patch of [{expected_revision:2},{discovery_event_id:'OTHER'},{application_event_id:l.observation_event_id},{eligible:true},{rate_minor_per_hour:99999},{actor_id:'OTHER'}])assert.throws(()=>apply(c,l,{...f,...patch}),/application/);
});
test('employer decline produces no offer, even if vacancy closed',()=>{
 const c=pending();c.vacancy.status='closed';const d={...decision(c),outcome:'declined',offer:null},r=decide(c,d);
 assert.equal(r.application.status,'declined');assert.equal(r.offer,null);
 assert.throws(()=>decide(c,{...d,offer:decision(c).offer}),/decline/);
});
test('no pending application or unauthorized decision cannot produce offer',()=>{
 const c=pending(),d=decision(c);
 for(const x of [{...c,application:null},{...c,application:{...c.application,status:'offered'}},{...c,application:{...c.application,actor_id:'OTHER'}},{...c,application:{...c.application,submitted_ms:901}}])assert.throws(()=>decide(x,d),/application/);
 for(const patch of [{representative_actor_id:'OTHER'},{expected_revision:3},{application_id:'OTHER'},{decision_event_id:c.application.application_event_id},{epoch_id:'E0'},{decided_ms:899}])assert.throws(()=>decide(c,{...d,...patch}),/decision/);
});
test('employer cannot issue offer against filled, expired or version-changed vacancy',()=>{
 const c=pending();for(const patch of [{status:'closed'},{status:'withdrawn'},{version:2},{closes_ms:900}]){const x={...c,vacancy:{...c.vacancy,...patch}};assert.throws(()=>decide(x,decision(x)),/unavailable|changed/);}
});
test('offer binds actual role, task, site, accounts, eligibility and times',()=>{
 const c=pending(),d=decision(c);for(const patch of [{role_id:'OTHER'},{task_id:'OTHER'},{worksite_id:'OTHER'},{worker_account_id:'OTHER'},{employer_account_id:'OTHER'},{employer_entity_id:'OTHER'},{effective_from_ms:899}])assert.throws(()=>decide(c,{...d,offer:{...d.offer,terms:{...d.offer.terms,...patch}}}),/differs/);
 for(const patch of [{eligibility_evidence_id:''},{eligibility_evidence_id:d.decision_event_id},{expires_ms:900},{id:''}])assert.throws(()=>decide(c,{...d,offer:{...d.offer,...patch}}),/offer terms/);
});
test('decision output detached, no automatic acceptance or new wages',()=>{
 const c=pending(),d=decision(c),before=JSON.stringify([c,d]),r=decide(c,d);
 assert.equal(JSON.stringify([c,d]),before);assert.deepEqual(Object.keys(r).sort(),['application','offer']);assert.equal(r.offer.status,'offered');
 r.offer.terms.rate_minor_per_hour=1;assert.equal(d.offer.terms.rate_minor_per_hour,1800);assert.throws(()=>decide({...c,application:r.application},d),/application/);
});

// Single-position fixtures: no new world vacancies or employment policy.
const slot=c=>({...c.vacancy,reservation:null,filled_agreement_id:null});
const hold=()=>{const c=pending();return reserve({...c,vacancy:slot(c)},decision(c));};
const reservedContext=v=>{const {offer,...c}=fresh();return c;};
const reservedConsent=(v,c=reservedContext(v))=>consent({...c,offer:v.reservation.offer});
test('one vacancy cannot issue two concurrent reserved offers',()=>{
 const c=pending(),v=slot(c),d=decision(c),first=reserve({...c,vacancy:v},d);
 assert.equal(first.vacancy.reservation.offer.id,'FIX-OFFER');assert.equal(Object.hasOwn(first,'offer'),false);assert.equal(v.reservation,null);
 const other={...c,player:{...c.player,actor_id:'OTHER-P',account_id:'OTHER-ACCOUNT',account_owner_id:'OTHER-P'},application:{...c.application,id:'OTHER-APP',actor_id:'OTHER-P',application_event_id:'OTHER-APPLY'}};
 const next=decision(other);next.offer={...next.offer,id:'OTHER-OFFER',terms:{...next.offer.terms,worker_account_id:'OTHER-ACCOUNT'}};
 // Low-level decisions individually succeed; canonical position blocks second offer.
 assert.equal(decide(other,next).offer.id,'OTHER-OFFER');
 assert.throws(()=>reserve({...other,vacancy:first.vacancy},next),/position reserved/);
 const declined=reserve({...other,vacancy:first.vacancy},{...next,outcome:'declined',offer:null});assert.deepEqual(declined.vacancy,first.vacancy);assert.equal(declined.offer,null);
});
test('accept reservation uses canonical offer and consumes position once',()=>{
 const v=hold().vacancy,c=reservedContext(v),f=reservedConsent(v,c),before=JSON.stringify(v),r=acceptReserved(c,f,v);
 assert.equal(r.vacancy.status,'closed');assert.equal(r.vacancy.version,2);assert.equal(r.vacancy.reservation,null);assert.equal(r.vacancy.filled_agreement_id,r.agreement.id);assert.equal(r.agreement.earned_minor,0);assert.equal(r.application_id,'FIX-APPLICATION');assert.equal(JSON.stringify(v),before);
 assert.throws(()=>acceptReserved(c,f,r.vacancy),/reservation/);
 assert.throws(()=>acceptReserved({...c,offer:v.reservation.offer},f,v),/reservation/);
 assert.throws(()=>acceptReserved(c,{...f,offer_id:'OTHER'},v),/consent/);
});
test('expiry releases position only at authoritative boundary, stale offers cannot be accepted',()=>{
 const v=hold().vacancy,c=reservedContext(v),f=reservedConsent(v,c);
 assert.throws(()=>release(v,1099,v.version),/expired/);assert.throws(()=>release(v,1100,2),/stale/);
 assert.throws(()=>acceptReserved({...c,now_ms:1100},{...f,accepted_ms:1100},v),/offer/);
 const expired=release(v,1100,v.version);assert.equal(expired.vacancy.status,'open');assert.equal(expired.vacancy.version,2);assert.equal(expired.vacancy.reservation,null);assert.equal(expired.expired_offer.status,'expired');
 assert.throws(()=>acceptReserved(c,f,expired.vacancy),/reservation/);assert.equal(release(v,2000,v.version).vacancy.status,'closed');
});
test('reservation rejects mismatched vacancy, offer extending past closing and cross-actor consent',()=>{
 const c=pending(),v=slot(c),d=decision(c),held=hold().vacancy,accept=reservedContext(held),f=reservedConsent(held,accept);
 assert.throws(()=>reserve({...c,vacancy:{...v,closes_ms:1000}},d),/closing/);
 for(const patch of [{role_id:'OTHER'},{version:2},{world_id:'OTHER'},{filled_agreement_id:'OTHER'}])assert.throws(()=>acceptReserved(accept,f,{...held,...patch}));
 assert.throws(()=>acceptReserved({...accept,player:{...accept.player,actor_id:'OTHER',account_owner_id:'OTHER'}},{...f,actor_id:'OTHER'},held),/offer/);
});
test('file SQLite publishes one reserved hire, competing CAS loses and reopen prevents second hire',t=>{
 const dir=mkdtempSync(join(tmpdir(),'gs-vacancy-')),path=join(dir,'world.db'),identity={world_id:'M1A-FIX',seed:'vacancy-review'},handles=[];
 t.after(()=>{for(const h of handles)h.close();rmSync(dir,{recursive:true,force:true});});
 const open=(mode='open')=>{const h=openDurableWorldStore(path,{mode,identity});handles.push(h);return h;};
 const bytes=(revision,vacancy,agreement)=>JSON.stringify({format:'world-reference-v1',...identity,revision,vacancy,agreement});
 const c=pending(),v=slot(c),initial=bytes(0,v,null),db=open('create'),other=open();assert.equal(db.compareAndSwap(null,initial),true);
 const a=reserve({...c,vacancy:v},decision(c));const rival=decision(c);rival.offer={...rival.offer,id:'RIVAL-OFFER'};const b=reserve({...c,vacancy:v},rival);
 const held=bytes(1,a.vacancy,null);assert.equal(db.compareAndSwap(initial,held),true);assert.equal(other.compareAndSwap(initial,bytes(1,b.vacancy,null)),false);
 db.close();other.close();const recovered=open(),saved=JSON.parse(recovered.read());assert.deepEqual(saved.vacancy,a.vacancy);
 const ac=reservedContext(saved.vacancy),f=reservedConsent(saved.vacancy,ac),accepted=acceptReserved(ac,f,saved.vacancy),committed=bytes(2,accepted.vacancy,accepted.agreement);
 assert.equal(recovered.compareAndSwap(held,committed),true);recovered.close();const last=open(),final=JSON.parse(last.read());assert.equal(final.vacancy.filled_agreement_id,final.agreement.id);
 assert.throws(()=>acceptReserved(ac,f,final.vacancy),/reservation/);assert.equal(last.read(),committed);
});
