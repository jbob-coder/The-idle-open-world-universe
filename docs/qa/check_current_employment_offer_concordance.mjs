// Detached characterization of the current fixed-start review, NOT desired final policy.
// Run against exact 4ce463f0 or compatible stage blobs; do not require the defect after repair.
// GODSEED_CHECKOUT=/path/to/checkout node --test docs/qa/check_current_employment_offer_concordance.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=pathToFileURL(resolve(process.env.GODSEED_CHECKOUT||'.')+'/');
const {openB2EconomyReview,economyChoices,stageB2EconomyReview}=await import(new URL('tools/b2_economy_review.mjs',root));
const {stageM1aExpiredPositionReleaseCandidate}=await import(new URL('tools/m1a_player_agreement_admission_candidate.mjs',root));
test('current fixed-start offer permanently loses its only acceptance choice after a positive delay',()=>{
 const t=100000,p={actor_id:'FIX-P',location_id:'LOC-0003',transit:null},e=openB2EconomyReview({version:'m1a-clock-review-v1',player:p,world_id:'W',epoch_id:'E-JOB',now_ms:t});
 const rows=(s,n)=>economyChoices(s,p,n).map(x=>x.row);
 assert.ok(rows(e,t).includes('APPLY_JOB'));
 const a=stageB2EconomyReview(e,p,'APPLY_JOB',t,t+5000,1).state;
 assert.equal(e.application,null);
 assert.equal(a.jobOffer.terms.effective_from_ms,t+10000);
 assert.ok(rows(a,t+5000).includes('ACCEPT_JOB'));
 const accepted=stageB2EconomyReview(a,p,'ACCEPT_JOB',t+5000,t+10000,2).state;
 assert.equal(accepted.worker.agreement.status,'accepted_active');
 assert.ok(rows(accepted,t+10000).includes('WORK_SHIFT'));
 for(const n of [t+5001,t+10000,t+35000,a.jobOffer.expires_ms,a.jobOffer.expires_ms+1,a.vacancy.closes_ms]){
  for(const row of ['ACCEPT_JOB','APPLY_JOB','WORK_SHIFT'])assert.ok(!rows(a,n).includes(row),row+' at '+n);
 }
 assert.throws(()=>stageB2EconomyReview(a,p,'ACCEPT_JOB',t+5001,t+10001,2));
});
test('existing expiry helper releases a scoped reservation without inventing a new offer',()=>{
 const t=100000,p={actor_id:'FIX-P',location_id:'LOC-0003',transit:null},e=openB2EconomyReview({version:'m1a-clock-review-v1',player:p,world_id:'W',epoch_id:'E-JOB',now_ms:t});
 const a=stageB2EconomyReview(e,p,'APPLY_JOB',t,t+5000,1).state;
 const v={...a.vacancy,reservation:{application_id:a.application.id,vacancy_version:a.vacancy.version,offer:a.jobOffer},filled_agreement_id:null},before=JSON.stringify(v);
 assert.throws(()=>stageM1aExpiredPositionReleaseCandidate(v,a.jobOffer.expires_ms-1,v.version));
 assert.throws(()=>stageM1aExpiredPositionReleaseCandidate(v,a.jobOffer.expires_ms,v.version+1));
 const r=stageM1aExpiredPositionReleaseCandidate(v,a.jobOffer.expires_ms,v.version);
 assert.equal(r.vacancy.status,'open');
 assert.equal(r.vacancy.version,v.version+1);
 assert.equal(r.vacancy.reservation,null);
 assert.equal(r.expired_offer.status,'expired');
 assert.equal(r.application_id,a.application.id);
 assert.equal(JSON.stringify(v),before);
 assert.equal(stageM1aExpiredPositionReleaseCandidate(v,v.closes_ms,v.version).vacancy.status,'closed');
});
