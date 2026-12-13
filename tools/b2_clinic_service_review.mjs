// Detached composition for the existing Clock/CAS. Not a second writer.
// Staff and consent must be authenticated by the host; no public/UI entry.
import {assertB2OpeningFinance,validB2ClinicConfig,economyBalance} from './b2_economy_review.mjs';
import {createH1HealthReview} from './h1_health_review.mjs';
import {MAX_TICK} from './world_calendar.mjs';
const copy=x=>JSON.parse(JSON.stringify(x));
const ok=(v,m)=>{if(!v)throw Error(m)};
const exact=(x,ks)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===ks.length&&ks.every(k=>Object.hasOwn(x,k));
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const tick=x=>nat(x)&&x<=MAX_TICK;
const sameRule=(a,b)=>a&&b&&['service_id','provider_id','location_id','duration_ms','fee_minor','hp_restore'].every(k=>a[k]===b[k]);
const sameConfig=(a,b)=>validB2ClinicConfig(a)&&validB2ClinicConfig(b)&&a.version===b.version&&a.organization_id===b.organization_id&&a.account_id===b.account_id&&sameRule(a.rule,b.rule);
function authority(w,config,healthPolicy,openingReview){
 ok(w?.version==='m1a-clock-h1-review-v1'&&w.clinic_approach_review===true&&w.epoch_id!=='E1'&&w.player?.actor_id==='FIX-P'&&w.economy?.world_id===w.world_id&&w.economy?.epoch_id===w.epoch_id&&nat(w.revision)&&tick(w.now_ms),'clinic world scope mismatch');
 ok(w.economy.worker?.condition?.life_status==='living','clinic requires living buyer');
 ok(validB2ClinicConfig(config)&&healthPolicy?.version==='H1-synthetic-treatment-policy-v1'&&sameRule(config.rule,healthPolicy.hp_treatment_rule),'clinic health policy mismatch');
 const H=createH1HealthReview(healthPolicy);H.ownHealth(w,w.health);
 assertB2OpeningFinance(w.economy,openingReview);return H;
}
export function openB2ClinicEconomyReview(w,config,healthPolicy,openingReview=null){
 authority(w,config,healthPolicy,openingReview);
 ok(w.revision===0&&!Object.hasOwn(w.economy,'clinic'),'clinic requires fresh genesis');
 const e=copy(w.economy);e.clinic={config:copy(config),account:{id:config.account_id,owner_id:config.organization_id,lots:[]},settlements:[]};
 assertB2OpeningFinance(e,openingReview);return e;
}
// A completed service is a single detached transaction. The host must
// reserve provider time, authenticate actual current staff and consent,
// and publish both returned states in the same CAS and historical replay.
export function stageB2ClinicTreatmentReview(w,config,healthPolicy,input,openingReview=null){
 const H=authority(w,config,healthPolicy,openingReview);
 ok(sameConfig(w.economy.clinic?.config,config)&&H.treatmentEligible(w,w.health),'clinic treatment unavailable');
 const rule=config.rule,end=w.now_ms+rule.duration_ms,revision=w.revision+1,scope={world_id:w.world_id,epoch_id:w.epoch_id,actor_id:w.player.actor_id,revision:w.revision};
 ok(tick(end)&&nat(revision)&&exact(input,['staff','consent','eligible']),'invalid clinic service input');
 const {staff,consent}=input;
 ok(exact(staff,['world_id','epoch_id','revision','provider_id','organization_id','location_id','life_status','authorized_service_id','available_from_ms','available_until_ms','consented'])&&staff.world_id===scope.world_id&&staff.epoch_id===scope.epoch_id&&staff.revision===scope.revision&&staff.provider_id===rule.provider_id&&staff.organization_id===config.organization_id&&staff.location_id===rule.location_id&&staff.life_status==='living'&&staff.authorized_service_id===rule.service_id&&tick(staff.available_from_ms)&&tick(staff.available_until_ms)&&staff.available_from_ms<=w.now_ms&&staff.available_until_ms>=end&&staff.consented===true,'clinic provider unavailable');
 ok(exact(consent,['world_id','epoch_id','actor_id','revision','service_id','provider_id','start_ms','end_ms','fee_minor'])&&Object.keys(scope).every(k=>consent[k]===scope[k])&&consent.service_id===rule.service_id&&consent.provider_id===rule.provider_id&&consent.start_ms===w.now_ms&&consent.end_ms===end&&consent.fee_minor===rule.fee_minor,'clinic consent mismatch');
 const balance=economyBalance(w.economy);ok(BigInt(balance.clean_minor)+BigInt(balance.dirty_minor)>=BigInt(rule.fee_minor),'insufficient treatment funds');
 const e=copy(w.economy),c=e.clinic,buyer=e.worker.accounts.worker,account=c.account;
 const payment_event_id='CLINIC-PAY-'+revision,service_event_id='H1-TREAT-'+revision;
 ok(!c.settlements.some(x=>x.revision>=revision),'stale or duplicate clinic service');
 const allocations=[];let remaining=rule.fee_minor;
 // Same ordinary-payment policy as current B2 purchase: clean first, then dirty.
 for(const lot of [...buyer.lots.filter(l=>l.class==='clean'),...buyer.lots.filter(l=>l.class==='dirty')]){
  if(remaining===0)break;
  const amount=Math.min(lot.amount_minor,remaining);if(!amount)continue;
  ok(allocations.length<32,'clinic funding capacity');
  const transfer_lot_id=payment_event_id+'-'+allocations.length;
  allocations.push({source_lot_id:lot.id,transfer_lot_id,amount_minor:amount});
  account.lots.push({id:transfer_lot_id,class:lot.class,amount_minor:amount,origin_kind:lot.origin_kind,origin_event_id:lot.origin_event_id,source_lot_id:lot.id,transfer_event_id:payment_event_id});
  lot.amount_minor-=amount;remaining-=amount;
 }
 ok(remaining===0,'insufficient treatment funds');
 const settlement={payment_event_id,service_event_id,revision,start_ms:w.now_ms,end_ms:end,fee_minor:rule.fee_minor,allocations};c.settlements.push(settlement);
 assertB2OpeningFinance(e,openingReview);
 const after=economyBalance(e),clean=balance.clean_minor-after.clean_minor,dirty=balance.dirty_minor-after.dirty_minor;
 ok(nat(clean)&&nat(dirty)&&BigInt(clean)+BigInt(dirty)===BigInt(rule.fee_minor),'clinic debit mismatch');
 // Derive payment confirmation ONLY after the real detached debit validates.
 // If H1 rejects, no staged economy or health state is returned or committed.
 const health=H.advanceTreatment(w,w.health,{end_ms:end,eligible:input.eligible,service:{...scope,service_id:rule.service_id,provider_id:rule.provider_id,location_id:rule.location_id,start_ms:w.now_ms,end_ms:end,service_event_id,provider_present:true,provider_authorized:true,settlement_confirmed:true,payment_event_id,paid_minor:clean+dirty}});
 const gain=health.effects.find(x=>x.kind==='hp_treated'&&x.actor_id===scope.actor_id&&x.payment_event_id===payment_event_id);
 ok(gain&&gain.amount>0&&health.state.revision===revision&&health.state.through_ms===end,'clinic treatment effect mismatch');
 return {economy:e,health:health.state,end_ms:end,revision,own_outcome:{paid_minor:clean+dirty,clean_spent_minor:clean,dirty_spent_minor:dirty,hp_restored:gain.amount},private_health_effects:health.effects};
}

// Read-only offer preparation for the trusted existing Clock host.
// A hypothetical consent is used only to exercise the actual detached stage.
// The returned offer is not consent, a receipt, a reservation or payment proof.
// On selection the host must reauthenticate staff and real player consent at
// the same current revision, then stage/commit both states in its existing CAS.
export function previewB2ClinicTreatmentReview(w,config,healthPolicy,input,openingReview=null){
 ok(exact(input,['staff','eligible']),'invalid clinic offer input');
 const rule=config?.rule;
 ok(validB2ClinicConfig(config),'invalid clinic offer policy');
 const consent={world_id:w?.world_id,epoch_id:w?.epoch_id,actor_id:w?.player?.actor_id,revision:w?.revision,service_id:rule.service_id,provider_id:rule.provider_id,start_ms:w?.now_ms,end_ms:w?.now_ms+rule.duration_ms,fee_minor:rule.fee_minor};
 // No independent eligibility/price formula. The authoritative detached
 // transaction checks actual affordability, staffing, health and elapsed recovery.
 stageB2ClinicTreatmentReview(w,config,healthPolicy,{staff:input.staff,eligible:input.eligible,consent},openingReview);
 return Object.freeze({kind:'clinic_treatment_offer_review',world_id:consent.world_id,epoch_id:consent.epoch_id,actor_id:consent.actor_id,revision:consent.revision,service_id:consent.service_id,provider_id:consent.provider_id,start_ms:consent.start_ms,end_ms:consent.end_ms,fee_minor:consent.fee_minor,duration_ms:rule.duration_ms});
}

// Explicit, finite AUTHORED STAFF REVIEW, not a general NPC scheduler.
// A host must supply reviewed trusted configuration independently of saved bytes,
// admit it only at genesis and validate the world/clock before using these functions.
// The existing FIX-W maintenance NPC is never treated as a clinician.
const staffVersion='B2-clinic-authored-staff-review-v1';
const staffKeys=['version','provider_id','organization_id','location_id','service_id','life_status','windows'];
const windowKeys=['from_offset_ms','until_offset_ms'];
function staffSnapshot(w,config,roster){
 ok(validB2ClinicConfig(config)&&exact(roster,staffKeys)&&roster.version===staffVersion&&roster.provider_id===config.rule.provider_id&&roster.organization_id===config.organization_id&&roster.location_id===config.rule.location_id&&roster.service_id===config.rule.service_id&&roster.life_status==='living','invalid authored clinic staff');
 const opening=w.economy?.opening_ms;
 ok(tick(opening)&&Array.isArray(roster.windows)&&roster.windows.length>0&&roster.windows.length<=16,'invalid clinic staff windows');
 let previous=-1;
 const windows=Array.from(roster.windows,window=>{
  ok(exact(window,windowKeys)&&nat(window.from_offset_ms)&&nat(window.until_offset_ms)&&window.from_offset_ms>previous&&window.until_offset_ms>window.from_offset_ms&&window.until_offset_ms<=MAX_TICK-opening,'invalid clinic staff interval');
  previous=window.until_offset_ms;
  return {from_offset_ms:window.from_offset_ms,until_offset_ms:window.until_offset_ms};
 });
 return {version:staffVersion,world_id:w.world_id,epoch_id:w.epoch_id,opening_ms:opening,provider_id:roster.provider_id,organization_id:roster.organization_id,location_id:roster.location_id,service_id:roster.service_id,life_status:roster.life_status,windows};
}
export function openB2ClinicStaffReview(w,config,healthPolicy,roster,openingReview=null){
 authority(w,config,healthPolicy,openingReview);
 ok(w.revision===0&&w.now_ms===w.economy.opening_ms&&!Object.hasOwn(w,'clinic_staff_review')&&sameConfig(w.economy.clinic?.config,config),'clinic staff requires fresh admitted clinic');
 return staffSnapshot(w,config,roster);
}
function admittedStaff(w,config,healthPolicy,roster,openingReview){
 authority(w,config,healthPolicy,openingReview);
 const expected=staffSnapshot(w,config,roster),saved=w.clinic_staff_review;
 ok(exact(saved,Object.keys(expected))&&Object.keys(expected).filter(k=>k!=='windows').every(k=>saved[k]===expected[k])&&Array.isArray(saved.windows)&&saved.windows.length===expected.windows.length&&expected.windows.every((v,i)=>exact(saved.windows[i],windowKeys)&&windowKeys.every(k=>saved.windows[i][k]===v[k])),'clinic staff admission mismatch');
 const start=w.now_ms,end=start+config.rule.duration_ms;
 ok(tick(end)&&start>=expected.opening_ms,'invalid clinic staff time');
 const window=expected.windows.find(v=>expected.opening_ms+v.from_offset_ms<=start&&expected.opening_ms+v.until_offset_ms>=end);
 ok(window,'clinic provider not available for complete treatment');
 // Scope and entire interval come only from the pinned roster and current head.
 // Authored standing availability is review-only provider authorization; not
 // evidence of an autonomous NPC decision or production service.
 return {world_id:w.world_id,epoch_id:w.epoch_id,revision:w.revision,provider_id:expected.provider_id,organization_id:expected.organization_id,location_id:expected.location_id,life_status:expected.life_status,authorized_service_id:expected.service_id,available_from_ms:expected.opening_ms+window.from_offset_ms,available_until_ms:expected.opening_ms+window.until_offset_ms,consented:true};
}
export function previewB2StaffedTreatmentReview(w,config,healthPolicy,roster,input,openingReview=null){
 ok(exact(input,['eligible']),'clinic staffed offer input must not supply provider or consent');
 const staff=admittedStaff(w,config,healthPolicy,roster,openingReview);
 return previewB2ClinicTreatmentReview(w,config,healthPolicy,{staff,eligible:input.eligible},openingReview);
}
export function stageB2StaffedTreatmentReview(w,config,healthPolicy,roster,input,openingReview=null){
 ok(exact(input,['eligible','consent']),'clinic staffed treatment input must not supply provider');
 const staff=admittedStaff(w,config,healthPolicy,roster,openingReview);
 return stageB2ClinicTreatmentReview(w,config,healthPolicy,{staff,eligible:input.eligible,consent:input.consent},openingReview);
}
