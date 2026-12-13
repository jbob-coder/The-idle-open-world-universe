import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createH1HealthReview} from './h1_health_review.mjs';
import {openB2EconomyReview,stageB2EconomyReview,assertB2OpeningFinance,economyBalance} from './b2_economy_review.mjs';
import {openB2ClinicEconomyReview,stageB2ClinicTreatmentReview} from './b2_clinic_service_review.mjs';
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
