import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MAX_TICK} from './world_calendar.mjs';
import {createH1HealthReview} from './h1_health_review.mjs';
import {openB2EconomyReview,stageB2EconomyReview,assertB2OpeningFinance,economyBalance} from './b2_economy_review.mjs';
import {openB2ClinicEconomyReview,stageB2ClinicTreatmentReview,previewB2ClinicTreatmentReview,openB2ClinicStaffReview,previewB2StaffedTreatmentReview,stageB2StaffedTreatmentReview} from './b2_clinic_service_review.mjs';
const policy={...JSON.parse(readFileSync(new URL('../data/health/h1_synthetic_policy.review.json',import.meta.url),'utf8')),version:'H1-synthetic-treatment-policy-v1',hp_treatment_rule:{service_id:'FIX-HP-SERVICE',provider_id:'FIX-CLINICIAN',location_id:'LOC-0009',duration_ms:30000,fee_minor:25,hp_restore:3}};
const config={version:'B2-clinic-paid-review-v1',organization_id:'ECO-CLINIC',account_id:'ECO-CLINIC-ACCOUNT',rule:policy.hp_treatment_rule};
const H=createH1HealthReview(policy),eligible=[{actor_id:'FIX-P',allowed:true},{actor_id:'FIX-W',allowed:true}];
const opening=amount=>({version:1,world_id:'M1A-FIX',epoch_id:'E-CLINIC-PAY',actor_id:'FIX-P',policy_id:'TEST-CLINIC',amount_minor:amount});
function setup(amount=90,hp=5){
 const w={version:'m1a-clock-h1-review-v1',clinic_approach_review:true,world_id:'M1A-FIX',epoch_id:'E-CLINIC-PAY',revision:0,now_ms:1000,player:{actor_id:'FIX-P',location_id:'LOC-0009',transit:null}};
 w.health=H.open(w,[{actor_id:'FIX-P',current_hp:hp,max_hp:10,initialization_id:'INIT-P'},{actor_id:'FIX-W',current_hp:7,max_hp:10,initialization_id:'INIT-W'}]);
 w.economy=openB2EconomyReview(w,opening(amount));w.economy=openB2ClinicEconomyReview(w,config,policy,opening(amount));return w;
}
const command=w=>({staff:{world_id:w.world_id,epoch_id:w.epoch_id,revision:w.revision,provider_id:config.rule.provider_id,organization_id:config.organization_id,location_id:'LOC-0009',life_status:'living',authorized_service_id:config.rule.service_id,available_from_ms:w.now_ms,available_until_ms:w.now_ms+30000,consented:true},consent:{world_id:w.world_id,epoch_id:w.epoch_id,actor_id:w.player.actor_id,revision:w.revision,service_id:config.rule.service_id,provider_id:config.rule.provider_id,start_ms:w.now_ms,end_ms:w.now_ms+30000,fee_minor:25},eligible});
const stage=(w,input=command(w),amount=90)=>stageB2ClinicTreatmentReview(w,config,policy,input,opening(amount));
const head=(w,r)=>({...w,revision:r.revision,now_ms:r.end_ms,health:r.health,economy:r.economy});
test('actual H1 and canonical economy compose one paid service; ordinary wages and purchase still reconcile',()=>{
 const w=setup(),before=JSON.stringify(w),r=stage(w),next=head(w,r);
 assert.equal(JSON.stringify(w),before);assert.deepEqual(r.own_outcome,{paid_minor:25,clean_spent_minor:25,dirty_spent_minor:0,hp_restored:3});
 assert.deepEqual(H.ownHealth(next,r.health).health,{current:8,max:10});
 assert.deepEqual(economyBalance(r.economy),{clean_minor:65,dirty_minor:0});
 assert.equal(r.economy.clinic.account.lots[0].amount_minor,25);assert.equal(r.economy.clinic.settlements.length,1);
 assert.deepEqual(r.economy.shop,w.economy.shop);assert.deepEqual(r.economy.worker.accounts.employer,w.economy.worker.accounts.employer);
 assert.deepEqual(stage(JSON.parse(before)),r);assert.throws(()=>stage(next,command(w)));
 assertB2OpeningFinance(r.economy,opening(90));
 let e=r.economy,now=r.end_ms,rev=r.revision;const p={actor_id:'FIX-P',location_id:'LOC-0003',transit:null};
 for(const [row,ms] of [['APPLY_JOB',5000],['ACCEPT_JOB',5000],['WORK_SHIFT',60000],['BUY_SUPPLY',5000]]){
  const x=stageB2EconomyReview(e,p,row,now,now+ms,++rev,opening(90));e=x.state;now+=ms;
 }
 assert.deepEqual(economyBalance(e),{clean_minor:75,dirty_minor:0});assert.equal(e.clinic.account.lots[0].amount_minor,25);assert.equal(e.shop.inventory[0].quantity,1);
 assertB2OpeningFinance(e,opening(90));
 const second=stage(next);assert.equal(second.own_outcome.hp_restored,1);assert.equal(second.economy.clinic.settlements.length,2);
 assert.equal(H.ownHealth(head(next,second),second.health).health.current,10);assert.throws(()=>stage(head(next,second)));
});
test('mixed provenance payment, exact account identity, no fake inventory and conservation',()=>{
 const w=setup();const lots=w.economy.worker.accounts.worker.lots;lots[0].amount_minor=10;lots.push({id:'DIRTY-TEST',class:'dirty',amount_minor:80,origin_kind:'synthetic_test',origin_event_id:'DIRTY-ORIGIN'});
 const r=stage(w);assert.deepEqual(r.own_outcome,{paid_minor:25,clean_spent_minor:10,dirty_spent_minor:15,hp_restored:3});
 assert.deepEqual(economyBalance(r.economy),{clean_minor:0,dirty_minor:65});
 const clinic=r.economy.clinic;assert.equal(clinic.account.lots.length,2);assert.equal(clinic.account.lots[1].class,'dirty');assert.equal(clinic.account.lots[1].origin_event_id,'DIRTY-ORIGIN');assert.equal(clinic.account.lots[1].source_lot_id,'DIRTY-TEST');assert.deepEqual(r.economy.shop.inventory,[]);
 assertB2OpeningFinance(r.economy,opening(90));
 for(const change of [e=>e.clinic.account.lots[0].amount_minor++,e=>e.clinic.account.lots[1].class='clean',e=>e.clinic.account.id=e.shop.seller.id,e=>e.clinic.settlements[0].allocations[0].amount_minor++,e=>e.clinic.account.lots.push({...e.clinic.account.lots[0]}),e=>e.clinic.settlements=[]]){
  const e=JSON.parse(JSON.stringify(r.economy));change(e);assert.throws(()=>assertB2OpeningFinance(e,opening(90)));
 }
});
test('unavailable provider, stale consent, insufficient funds and useless service leave both states unchanged',()=>{
 const w=setup(),before=JSON.stringify(w),c=command(w);
 for(const patch of [{world_id:'OTHER'},{epoch_id:'OTHER'},{revision:1},{provider_id:'OTHER'},{organization_id:'ECO-SELLER'},{location_id:'LOC-0003'},{life_status:'dead'},{authorized_service_id:'OTHER'},{available_from_ms:w.now_ms+1},{available_until_ms:w.now_ms+29999},{consented:false},{extra:1}]){assert.throws(()=>stage(w,{...c,staff:{...c.staff,...patch}}));assert.equal(JSON.stringify(w),before);}
 for(const patch of [{actor_id:'FIX-W'},{revision:1},{fee_minor:24},{end_ms:c.consent.end_ms+1},{provider_id:'OTHER'}]){assert.throws(()=>stage(w,{...c,consent:{...c.consent,...patch}}));assert.equal(JSON.stringify(w),before);}
 for(const p of [{location_id:'LOC-0003',transit:null},{location_id:null,transit:{} }])assert.throws(()=>stage({...w,player:{...w.player,...p}}));
 const poor=setup(20),poorBefore=JSON.stringify(poor);assert.throws(()=>stage(poor,command(poor),20));assert.equal(JSON.stringify(poor),poorBefore);
 const almost=setup(90,9),pass=H.advance(almost,almost.health,{end_ms:almost.now_ms+40000,eligible,damage:[]});const ready={...almost,revision:1,now_ms:pass.state.through_ms,health:pass.state};const readyBefore=JSON.stringify(ready);assert.throws(()=>stage(ready));assert.equal(JSON.stringify(ready),readyBefore);
 // Even a structurally plausible replacement buyer or forged living status
 // must not authorize debit of another actor's Credits.
 for(const change of [e=>e.worker.accounts.worker.owner_id='OTHER',e=>e.worker.accounts.worker.id='OTHER-ACCOUNT',e=>e.worker.actor_id='FIX-W',e=>e.worker.epoch_id='OTHER',e=>e.worker.condition.life_status='dead']){
  const forged=JSON.parse(before);change(forged.economy);const bytes=JSON.stringify(forged);
  assert.throws(()=>stage(forged));assert.equal(JSON.stringify(forged),bytes);
 }
 const zero=setup(90,0);assert.throws(()=>stage(zero));const full=setup(90,10);assert.throws(()=>stage(full));
 assert.throws(()=>openB2ClinicEconomyReview(w,config,policy,opening(90)));assert.throws(()=>stageB2ClinicTreatmentReview(w,{...config,rule:{...config.rule,fee_minor:26}},policy,c,opening(90)));
});

test('clinic offer preview uses actual detached eligibility without payment, health mutation or consent',()=>{
 const w=setup(),c=command(w),input={staff:c.staff,eligible:c.eligible},before=JSON.stringify(w),inputBefore=JSON.stringify(input);
 const quote=previewB2ClinicTreatmentReview(w,config,policy,input,opening(90));
 assert.deepEqual(quote,{kind:'clinic_treatment_offer_review',world_id:w.world_id,epoch_id:w.epoch_id,actor_id:'FIX-P',revision:0,service_id:config.rule.service_id,provider_id:config.rule.provider_id,start_ms:w.now_ms,end_ms:w.now_ms+30000,fee_minor:25,duration_ms:30000});
 assert.equal(Object.isFrozen(quote),true);assert.equal(JSON.stringify(w),before);assert.equal(JSON.stringify(input),inputBefore);
 assert.deepEqual(previewB2ClinicTreatmentReview(w,config,policy,input,opening(90)),quote);
 assert.throws(()=>stage(w,{...c,consent:quote}));
 assert.throws(()=>previewB2ClinicTreatmentReview(w,config,policy,{...input,consent:c.consent},opening(90)));
 const committed=stage(w,c);assert.equal(committed.own_outcome.paid_minor,quote.fee_minor);assert.equal(committed.end_ms,quote.end_ms);
 assert.equal(JSON.stringify(w),before);
 const next=head(w,committed),nextBefore=JSON.stringify(next);
 assert.throws(()=>previewB2ClinicTreatmentReview(next,config,policy,input,opening(90)));
 assert.equal(JSON.stringify(next),nextBefore);
});
test('clinic offer denies unavailable, unaffordable and naturally unnecessary treatment without changing state',()=>{
 const w=setup(),c=command(w),input={staff:c.staff,eligible:c.eligible},before=JSON.stringify(w);
 for(const patch of [{consented:false},{available_until_ms:w.now_ms+29999},{location_id:'LOC-0003'},{revision:1}]){
  assert.throws(()=>previewB2ClinicTreatmentReview(w,config,policy,{...input,staff:{...input.staff,...patch}},opening(90)));
  assert.equal(JSON.stringify(w),before);
 }
 for(const [amount,hp] of [[20,5],[90,10],[90,0],[0,5]]){
  const s=setup(amount,hp),a=command(s),snapshot=JSON.stringify(s);
  assert.throws(()=>previewB2ClinicTreatmentReview(s,config,policy,{staff:a.staff,eligible:a.eligible},opening(amount)));
  assert.equal(JSON.stringify(s),snapshot);
 }
 const almost=setup(90,9),pass=H.advance(almost,almost.health,{end_ms:almost.now_ms+40000,eligible,damage:[]});
 const ready={...almost,revision:1,now_ms:pass.state.through_ms,health:pass.state},r=command(ready),snap=JSON.stringify(ready);
 assert.throws(()=>previewB2ClinicTreatmentReview(ready,config,policy,{staff:r.staff,eligible:r.eligible},opening(90)));
 assert.equal(JSON.stringify(ready),snap);
});

const staffRoster=(windows=[{from_offset_ms:0,until_offset_ms:30000}])=>({version:'B2-clinic-authored-staff-review-v1',provider_id:config.rule.provider_id,organization_id:config.organization_id,location_id:config.rule.location_id,service_id:config.rule.service_id,life_status:'living',windows});
const staffed=(w,roster,amount=90)=>({...w,clinic_staff_review:openB2ClinicStaffReview(w,config,policy,roster,opening(amount))});
const staffOffer=(w,roster,amount=90)=>previewB2StaffedTreatmentReview(w,config,policy,roster,{eligible},opening(amount));
const staffStage=(w,roster,input=command(w).consent,amount=90)=>stageB2StaffedTreatmentReview(w,config,policy,roster,{eligible,consent:input},opening(amount));
test('admitted authored provider enables actual quote and paid H1 stage, without trusting supplied staff evidence',()=>{
 const roster=staffRoster(),w=staffed(setup(),roster),before=JSON.stringify(w);
 const quote=staffOffer(w,roster);
 assert.equal(quote.fee_minor,25);assert.equal(quote.duration_ms,30000);assert.equal(JSON.stringify(w),before);
 assert.throws(()=>staffStage(w,roster,quote));
 assert.throws(()=>previewB2StaffedTreatmentReview(w,config,policy,roster,{eligible,staff:command(w).staff},opening(90)));
 assert.throws(()=>stageB2StaffedTreatmentReview(w,config,policy,roster,{eligible,staff:command(w).staff,consent:command(w).consent},opening(90)));
 const result=staffStage(w,roster),next=head(w,result);
 assert.equal(result.own_outcome.paid_minor,25);assert.equal(result.own_outcome.hp_restored,3);
 assert.equal(H.ownHealth(next,result.health).health.current,8);assert.deepEqual(economyBalance(result.economy),{clean_minor:65,dirty_minor:0});
 assert.equal(result.economy.clinic.settlements.length,1);assert.equal(JSON.stringify(w),before);
 assert.deepEqual(staffStage(JSON.parse(before),roster),result);
 assert.throws(()=>staffOffer(next,roster));assert.throws(()=>staffStage(next,roster,command(w).consent));
 assert.throws(()=>openB2ClinicStaffReview(w,config,policy,roster,opening(90)));
});
test('staff admission rejects unpinned, changed, foreign and malformed provider schedules',()=>{
 const roster=staffRoster(),bare=setup(),w=staffed(bare,roster),before=JSON.stringify(w);
 assert.throws(()=>staffOffer(bare,roster));
 for(const patch of [{provider_id:'FIX-W'},{life_status:'dead'},{location_id:'LOC-0003'},{organization_id:'ECO-SELLER'},{service_id:'OTHER'},{version:'OTHER'},{extra:1}]){
  assert.throws(()=>openB2ClinicStaffReview(bare,config,policy,{...roster,...patch},opening(90)));
  assert.throws(()=>staffOffer(w,{...roster,...patch}));
 }
 for(const windows of [[],[{from_offset_ms:0,until_offset_ms:0}],[{from_offset_ms:-1,until_offset_ms:30000}],[{from_offset_ms:0,until_offset_ms:MAX_TICK}],[{from_offset_ms:0,until_offset_ms:30000},{from_offset_ms:29999,until_offset_ms:60000}],Array(1)]){
  assert.throws(()=>openB2ClinicStaffReview(bare,config,policy,staffRoster(windows),opening(90)));
 }
 const wrong=staffRoster([{from_offset_ms:0,until_offset_ms:60000}]);assert.throws(()=>staffOffer(w,wrong));
 for(const change of [s=>s.world_id='OTHER',s=>s.epoch_id='OTHER',s=>s.provider_id='FIX-W',s=>s.windows[0].until_offset_ms=60000,s=>s.opening_ms++,s=>s.extra=true]){
  const forged=JSON.parse(before);change(forged.clinic_staff_review);const snap=JSON.stringify(forged);
  assert.throws(()=>staffOffer(forged,roster));assert.throws(()=>staffStage(forged,roster));assert.equal(JSON.stringify(forged),snap);
 }
 assert.equal(JSON.stringify(w),before);
});
test('staff windows cover full interval, with no implied availability in gaps or forced spending',()=>{
 for(const window of [{from_offset_ms:1,until_offset_ms:60000},{from_offset_ms:0,until_offset_ms:29999}]){
  const roster=staffRoster([window]),w=staffed(setup(),roster),before=JSON.stringify(w);
  assert.throws(()=>staffOffer(w,roster));assert.throws(()=>staffStage(w,roster));assert.equal(JSON.stringify(w),before);
 }
 const roster=staffRoster([{from_offset_ms:0,until_offset_ms:30000},{from_offset_ms:60000,until_offset_ms:90000}]),w=staffed(setup(),roster);
 const paid=staffStage(w,roster),next=head(w,paid),before=JSON.stringify(next);
 assert.throws(()=>staffOffer(next,roster));assert.equal(JSON.stringify(next),before);
 const poor=staffed(setup(0),roster,0),snapshot=JSON.stringify(poor);
 assert.throws(()=>staffOffer(poor,roster,0));assert.equal(JSON.stringify(poor),snapshot);
});
