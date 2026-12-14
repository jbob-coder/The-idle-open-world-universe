import {RESIGN_JOB_ROW,REHIRE_JOB_ROW} from './b2_employment_exit.mjs';
// Review-only finite B2 economy. Pure stage, no independent store or clock.
// All records belong to the existing world transaction, including the single buyer account.
// Synthetic employer/offer/shop/funding are NOT approved production canon.
import {stageM1aPlayerJobApplicationCandidate,stageM1aEmployerJobDecisionCandidate,stageM1aPlayerAgreementAdmissionCandidate,deriveM1aResolvedWorkFactsCandidate} from './m1a_player_agreement_admission_candidate.mjs';
import {stageM1aWork,stageM1aPayment} from './npc_life_m1a.mjs';
import {stageM1aPurchaseWithOwnEffectCandidate} from './m1a_purchase_stage_candidate.mjs';
import {MAX_TICK} from './world_calendar.mjs';
import {projectNaturalBalance,validNaturalBalanceStatus} from './b2_training.mjs';
const copy=x=>JSON.parse(JSON.stringify(x));
const ok=(v,m)=>{if(!v)throw Error(m)};
const tick=x=>Number.isSafeInteger(x)&&x>=0&&x<=MAX_TICK;
export const economyRows=Object.freeze(['APPLY_JOB','ACCEPT_JOB','WORK_SHIFT','BUY_SUPPLY',RESIGN_JOB_ROW,REHIRE_JOB_ROW]);
export const isEconomyRow=row=>economyRows.includes(row);
export const economyDuration=row=>row==='WORK_SHIFT'?60000:5000;
const player={actor_id:'FIX-P',control:'player',life_status:'living',account_id:'ECO-PLAYER',account_owner_id:'FIX-P'};
const employer={entity_id:'ECO-EMPLOYER',account_id:'ECO-EMPLOYER-ACCOUNT',account_owner_id:'ECO-EMPLOYER',representative_actor_id:'ECO-REP'};
const worksite='LOC-0003',price=20,rate=1800;
const labels={APPLY_JOB:'Apply for the maintenance job',ACCEPT_JOB:'Accept the maintenance offer (18 CR/hour)',WORK_SHIFT:'Work for one minute',BUY_SUPPLY:'Buy one supply item (0.20 CR)',[RESIGN_JOB_ROW]:'Resign from the maintenance job',[REHIRE_JOB_ROW]:'Ask for another maintenance job'};
// Optional reviewed opening endowment is a trusted genesis input, not a
// player-supplied amount or a claim that balance policy is production-approved.
const openingKeys=['version','world_id','epoch_id','actor_id','policy_id','amount_minor'];
function openingFinance(scope,config){
 if(config===null)return null;
 ok(config&&typeof config==='object'&&!Array.isArray(config)&&Object.keys(config).length===openingKeys.length&&openingKeys.every(k=>Object.hasOwn(config,k))&&config.version===1&&config.world_id===scope.world_id&&config.epoch_id===scope.epoch_id&&config.actor_id==='FIX-P'&&typeof config.policy_id==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(config.policy_id)&&Number.isSafeInteger(config.amount_minor)&&config.amount_minor>=0&&config.amount_minor<=Number.MAX_SAFE_INTEGER-100,'invalid opening finance review');
 return Object.fromEntries(openingKeys.map(k=>[k,config[k]]));
}
// Review-only clinic account, part of this SAME economy. No extra funds,
// fake stock item, independent ledger or production service authorization.
const clinicExact=(x,keys)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const clinicId=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const clinicNat=x=>Number.isSafeInteger(x)&&x>=0;
export function validB2ClinicConfig(c){
 const t=c?.rule;
 return clinicExact(c,['version','organization_id','account_id','rule'])&&c.version==='B2-clinic-paid-review-v1'&&c.organization_id==='ECO-CLINIC'&&c.account_id==='ECO-CLINIC-ACCOUNT'&&clinicExact(t,['service_id','provider_id','location_id','duration_ms','fee_minor','hp_restore'])&&clinicId(t.service_id)&&clinicId(t.provider_id)&&!['FIX-P','FIX-W'].includes(t.provider_id)&&t.location_id==='LOC-0009'&&[t.duration_ms,t.fee_minor,t.hp_restore].every(x=>clinicNat(x)&&x>0)&&t.duration_ms<=86400000;
}
function clinicFinanceLots(e){
 const c=e.clinic;
 ok(clinicExact(c,['config','account','settlements'])&&validB2ClinicConfig(c.config)&&clinicExact(c.account,['id','owner_id','lots'])&&c.account.id===c.config.account_id&&c.account.owner_id===c.config.organization_id&&Array.isArray(c.account.lots)&&Array.isArray(c.settlements),'invalid clinic account');
 const accounts=[e.worker.accounts.worker,e.worker.accounts.employer,e.shop.seller,c.account],all=accounts.flatMap(a=>a.lots);
 ok(e.worker.world_id===e.world_id&&e.worker.epoch_id===e.epoch_id&&e.worker.actor_id==='FIX-P'&&accounts[0].id==='ECO-PLAYER'&&accounts[0].owner_id===e.worker.actor_id,'foreign clinic buyer account');
 ok(new Set(accounts.map(a=>a.id)).size===accounts.length&&new Set(accounts.map(a=>a.owner_id)).size===accounts.length&&all.every(l=>clinicId(l.id)&&['clean','dirty'].includes(l.class)&&clinicNat(l.amount_minor)&&clinicId(l.origin_kind)&&clinicId(l.origin_event_id))&&new Set(all.map(l=>l.id)).size===all.length,'clinic account or lot identity mismatch');
 const seen=new Set();let priorRevision=0,priorEnd=e.opening_ms;
 for(const r of c.settlements){
  ok(clinicExact(r,['payment_event_id','service_event_id','revision','start_ms','end_ms','fee_minor','allocations'])&&clinicNat(r.revision)&&r.revision>priorRevision&&tick(r.start_ms)&&tick(r.end_ms)&&r.start_ms>=priorEnd&&r.end_ms-r.start_ms===c.config.rule.duration_ms&&r.payment_event_id==='CLINIC-PAY-'+r.revision&&r.service_event_id==='H1-TREAT-'+r.revision&&r.fee_minor===c.config.rule.fee_minor&&Array.isArray(r.allocations)&&r.allocations.length>0&&r.allocations.length<=32,'invalid clinic settlement');
  const sources=new Set();let sum=0n;
  for(const [i,a] of r.allocations.entries()){
   ok(clinicExact(a,['source_lot_id','transfer_lot_id','amount_minor'])&&clinicId(a.source_lot_id)&&!sources.has(a.source_lot_id)&&a.transfer_lot_id===r.payment_event_id+'-'+i&&!seen.has(a.transfer_lot_id)&&clinicNat(a.amount_minor)&&a.amount_minor>0,'invalid clinic allocation');
   const source=e.worker.accounts.worker.lots.find(l=>l.id===a.source_lot_id),lot=c.account.lots.find(l=>l.id===a.transfer_lot_id);
   ok(source&&lot&&lot.amount_minor===a.amount_minor&&lot.class===source.class&&lot.origin_kind===source.origin_kind&&lot.origin_event_id===source.origin_event_id&&lot.source_lot_id===source.id&&lot.transfer_event_id===r.payment_event_id,'clinic transfer provenance mismatch');
   seen.add(a.transfer_lot_id);sources.add(a.source_lot_id);sum+=BigInt(a.amount_minor);
  }
  ok(sum===BigInt(r.fee_minor),'clinic payment total mismatch');priorRevision=r.revision;priorEnd=r.end_ms;
 }
 ok(seen.size===c.account.lots.length,'unmatched clinic funds');
 return c.account.lots;
}
export function assertB2OpeningFinance(e,config=null){
 const expected=openingFinance(e,config);
 const pinned=e.opening_finance;
 ok(expected===null?!Object.hasOwn(e,'opening_finance'):pinned&&Object.keys(pinned).length===openingKeys.length&&openingKeys.every(k=>Object.hasOwn(pinned,k)&&pinned[k]===expected[k]),'opening finance authority mismatch');
 const lots=[e.worker.accounts.worker,e.worker.accounts.employer,e.shop.seller].flatMap(a=>a.lots);
 if(Object.hasOwn(e,'clinic'))lots.push(...clinicFinanceLots(e));
 ok(lots.every(l=>Number.isSafeInteger(l.amount_minor)&&l.amount_minor>=0)&&lots.reduce((n,l)=>n+BigInt(l.amount_minor),0n)===100n+BigInt(expected?.amount_minor??0),'economy conservation');
}
export function openB2EconomyReview(world,openingReview=null){
 ok(['m1a-clock-review-v1','m1a-clock-h1-review-v1'].includes(world?.version)&&world.player?.actor_id==='FIX-P'&&world.epoch_id!=='E1'&&tick(world.now_ms),'requires age-free Clock review');
 const opening=openingFinance(world,openingReview);
 if(opening!==null)ok(world.revision===0,'opening finance requires revision zero');
 const t=world.now_ms,closes=Math.min(MAX_TICK,t+86400000);
 const initial={world_id:world.world_id,epoch_id:world.epoch_id,opening_ms:t,application:null,jobOffer:null,
  vacancy:{id:'ECO-JOB',version:1,world_id:world.world_id,epoch_id:world.epoch_id,status:'open',role_id:'ECO-MAINTENANCE',worksite_id:worksite,task_id:'ECO-TASK',employer_entity_id:employer.entity_id,employer_account_id:employer.account_id,closes_ms:closes},
  worker:{version:'npc-m1a-state-v1',world_id:world.world_id,epoch_id:world.epoch_id,actor_id:player.actor_id,region_id:'FIX-REGION',opening_ms:t,opening_event_id:'ECO-OPEN',revision:0,location_id:worksite,history:[],condition:{life_status:'living',basic_maintenance_eligible:true},agreement:null,
   accounts:{worker:{id:player.account_id,owner_id:player.actor_id,lots:opening?.amount_minor?[{id:'ECO-PLAYER-OPEN-LOT',class:'clean',amount_minor:opening.amount_minor,origin_kind:'once_only_initial_endowment',origin_event_id:'ECO-OPEN'}]:[]},employer:{id:employer.account_id,owner_id:employer.entity_id,lots:[{id:'ECO-ENDOW-LOT',class:'clean',amount_minor:100,origin_kind:'once_only_initial_endowment',origin_event_id:'ECO-OPEN'}]}},allocations:[],decisions:[],settlements:[],processed:{}},
  shop:{revision:0,seller:{id:'ECO-SELLER-ACCOUNT',owner_id:'ECO-SELLER',lots:[]},offer:{id:'ECO-SUPPLY-OFFER',version:1,seller_account_id:'ECO-SELLER-ACCOUNT',location_id:worksite,item_id:'ECO-SUPPLY',unit_price_minor:price,currency:'CR',expires_ms:closes,stock:3,open:true},inventory:[],processed:{}}};
 if(opening!==null)initial.opening_finance=opening;
 assertB2OpeningFinance(initial,opening);
 return initial;
}
export function economyBalance(e){
 const b={clean_minor:0,dirty_minor:0};
 for(const lot of e.worker.accounts.worker.lots)b[lot.class+'_minor']+=lot.amount_minor;
 return b;
}
// Retain closed agreements in this same economy, with the original accounts and
// work/payment history. No new funds or employer simulation.
function endedHistory(e){
 const h=e.ended_employment_history??[];
 ok(Array.isArray(h)&&h.every(x=>x?.agreement?.status==='ended'&&x.agreement.ended_reason==='voluntary_resignation'&&x.agreement.worker_id==='FIX-P'&&x.agreement.worker_account_id===e.worker.accounts.worker.id&&x.agreement.employer_account_id===e.worker.accounts.employer.id&&[x.agreement.earned_minor,x.agreement.paid_minor,x.agreement.payable_minor].every(n=>Number.isSafeInteger(n)&&n>=0)&&x.agreement.earned_minor===x.agreement.paid_minor+x.agreement.payable_minor)&&new Set(h.map(x=>x.agreement.id)).size===h.length,'invalid ended agreement history');
 return h;
}
function canRehire(e,p,now){
 const a=e.worker?.agreement,v=e.vacancy,o=e.jobOffer;
 return !!(p?.actor_id==='FIX-P'&&p.transit===null&&p.location_id===worksite&&e.worker.actor_id===p.actor_id&&e.worker.world_id===e.world_id&&e.worker.epoch_id===e.epoch_id&&a?.status==='ended'&&a.ended_reason==='voluntary_resignation'&&a.worker_id===p.actor_id&&a.worker_account_id===e.worker.accounts.worker.id&&a.employer_account_id===e.worker.accounts.employer.id&&v?.status==='closed'&&Number.isSafeInteger(v.version)&&v.version<Number.MAX_SAFE_INTEGER&&o?.status==='accepted'&&e.application?.offer_id===o.id&&e.application?.vacancy_id===v.id&&tick(a.effective_until_ms)&&now>=a.effective_until_ms&&now+10000<v.closes_ms&&Number.isSafeInteger(e.worker.revision)&&e.worker.revision<Number.MAX_SAFE_INTEGER&&[a.earned_minor,a.paid_minor,a.payable_minor].every(n=>Number.isSafeInteger(n)&&n>=0)&&a.earned_minor===a.paid_minor+a.payable_minor&&!endedHistory(e).some(x=>x.agreement.id===a.id));
}
export function economyChoices(e,p,now,employmentExitReview=false,employmentRehireReview=false){
 if(!e||p?.actor_id!=='FIX-P'||p.transit!==null||p.location_id!==worksite||!tick(now))return [];
 const rows=[];
 if(!e.application&&now+5000<e.vacancy.closes_ms)rows.push('APPLY_JOB');
 if(employmentExitReview===true&&employmentRehireReview===true&&canRehire(e,p,now))rows.push(REHIRE_JOB_ROW);
 if(e.jobOffer&&e.jobOffer.status==='offered'&&now+5000===e.jobOffer.terms.effective_from_ms&&now+5000<e.jobOffer.expires_ms)rows.push('ACCEPT_JOB');
 // Offer is fixed-start only for this fixture. Do not silently activate pending work.
 if(e.worker.agreement?.status==='accepted_active'&&now+60000<=MAX_TICK&&now>=e.worker.agreement.effective_from_ms)rows.push('WORK_SHIFT');
 if(employmentExitReview===true&&e.worker.agreement?.status==='accepted_active'&&now>=e.worker.agreement.effective_from_ms&&now+5000<=MAX_TICK)rows.push(RESIGN_JOB_ROW);
 const balance=economyBalance(e);
 if(balance.clean_minor+balance.dirty_minor>=price&&e.shop.offer.stock>0&&now+5000<e.shop.offer.expires_ms)rows.push('BUY_SUPPLY');
 return rows.map(row=>({row,label:labels[row],duration:economyDuration(row)}));
}
export function stageB2EconomyReview(source,p,row,start,end,revision,openingReview=null,employmentExitReview=false,employmentRehireReview=false){
 assertB2OpeningFinance(source,openingReview);
 ok(economyChoices(source,p,start,employmentExitReview,employmentRehireReview).some(c=>c.row===row)&&tick(end)&&end-start===economyDuration(row),'economy action unavailable');
 const e=copy(source),scope={world_id:e.world_id,epoch_id:e.epoch_id,actor_id:player.actor_id},event='ECO-'+revision;
 const ctx={version:'m1a-job-application-review-v1',world_id:e.world_id,epoch_id:e.epoch_id,revision:revision-1,now_ms:end,player,employer,vacancy:e.vacancy,application:e.application};
 let effect;
 if(row===REHIRE_JOB_ROW){
  ok(employmentRehireReview===true&&employmentExitReview===true&&canRehire(e,p,start)&&Number.isSafeInteger(revision)&&revision>0,'rehire unavailable');
  const a=e.worker.agreement,history=endedHistory(e);
  e.ended_employment_history=[...history,{agreement:copy(a),application:copy(e.application),offer:copy(e.jobOffer),vacancy:copy(e.vacancy),archived_ms:end}];
  e.worker.agreement=null;e.worker.revision++;e.application=null;e.jobOffer=null;e.vacancy={...e.vacancy,version:e.vacancy.version+1,status:'open'};
  const next=stageB2EconomyReview(e,p,'APPLY_JOB',start,end,revision,openingReview,employmentExitReview,false);
  const payable=next.state.ended_employment_history.reduce((n,x)=>n+BigInt(x.agreement.payable_minor),0n);
  ok(payable<=BigInt(Number.MAX_SAFE_INTEGER),'historical debt overflow');
  return {state:next.state,effects:[{kind:'job_rehire_offer',rate_minor_per_hour:next.effects[0].rate_minor_per_hour,prior_payable_minor:Number(payable)}]};
 }
 if(row==='APPLY_JOB'){
  const lead={...scope,vacancy_id:e.vacancy.id,vacancy_version:e.vacancy.version,observation_event_id:event+'-LEAD',observed_ms:start,channel:'record'};
  e.application=stageM1aPlayerJobApplicationCandidate(ctx,lead,{...scope,vacancy_id:e.vacancy.id,vacancy_version:e.vacancy.version,expected_revision:ctx.revision,submitted_ms:end,application_id:event+'-APP',application_event_id:event+'-APPLY',discovery_event_id:lead.observation_event_id}).application;
  const terms={role_id:e.vacancy.role_id,worksite_id:worksite,task_id:e.vacancy.task_id,worker_account_id:player.account_id,employer_entity_id:employer.entity_id,employer_account_id:employer.account_id,rate_minor_per_hour:rate,currency:'CR',effective_from_ms:end+5000,effective_until_ms:null,pay_policy_id:'ECO-PAY-ON-WORK'};
  // Authored fixture representative decision, not inferred from unrelated NPC.
  const d=stageM1aEmployerJobDecisionCandidate({...ctx,application:e.application},{...scope,application_id:e.application.id,vacancy_id:e.vacancy.id,vacancy_version:e.vacancy.version,expected_revision:ctx.revision,decided_ms:end,representative_actor_id:employer.representative_actor_id,decision_event_id:event+'-DECIDE',outcome:'offered',offer:{id:event+'-OFFER',expires_ms:Math.min(e.vacancy.closes_ms,end+60000),terms,eligibility_evidence_id:event+'-ELIGIBLE'}});
  e.application=d.application;e.jobOffer=d.offer;effect={kind:'job_offer',rate_minor_per_hour:rate};
 }else if(row==='ACCEPT_JOB'){
  const o=e.jobOffer,admission={version:'m1a-player-agreement-review-v1',world_id:e.world_id,epoch_id:e.epoch_id,revision:revision-1,now_ms:end,player,employer,offer:o,existing_agreement_ids:endedHistory(e).map(x=>x.agreement.id)};
  const accepted=stageM1aPlayerAgreementAdmissionCandidate(admission,{...scope,offer_id:o.id,offer_version:o.version,expected_revision:admission.revision,accepted_ms:end,agreement_id:event+'-AGREE',accepted_event_id:event+'-ACCEPT',player_consent_event_id:event+'-CONSENT',employer_decision_event_id:o.employer_decision_event_id,terms:o.terms});
  e.worker.agreement=accepted.agreement;e.jobOffer={...o,status:'accepted'};e.vacancy.status='closed';effect={kind:'job_accepted',rate_minor_per_hour:rate};
 }else if(row===RESIGN_JOB_ROW){
  const w=e.worker,a=w.agreement;
  ok(employmentExitReview===true&&a?.status==='accepted_active'&&a.worker_id===p.actor_id&&w.actor_id===p.actor_id&&w.world_id===e.world_id&&w.epoch_id===e.epoch_id&&a.worker_account_id===w.accounts.worker.id&&w.accounts.worker.owner_id===p.actor_id&&a.employer_account_id===w.accounts.employer.id&&a.employer_entity_id===w.accounts.employer.owner_id&&a.effective_until_ms===null&&e.vacancy.status==='closed'&&e.jobOffer?.status==='accepted'&&Number.isSafeInteger(revision)&&revision>0&&Number.isSafeInteger(w.revision)&&w.revision<Number.MAX_SAFE_INTEGER&&[a.earned_minor,a.paid_minor,a.payable_minor].every(n=>Number.isSafeInteger(n)&&n>=0)&&a.earned_minor===a.paid_minor+a.payable_minor,'invalid employment exit authority');
  w.agreement={...a,status:'ended',effective_until_ms:end,ended_reason:'voluntary_resignation',ended_event_id:event+'-RESIGN'};w.revision++;
  effect={kind:'job_resigned',payable_minor:a.payable_minor};
 }else if(row==='WORK_SHIFT'){
  const w=e.worker,a=w.agreement,activity_id=event+'-ACT';
  ok(w.accounts.worker.id===a.worker_account_id&&w.accounts.worker.owner_id===p.actor_id&&w.accounts.employer.id===a.employer_account_id&&w.accounts.employer.owner_id===a.employer_entity_id,'account authority');
  const facts=deriveM1aResolvedWorkFactsCandidate(a,{...scope,activity_id,agreement_id:a.id,agreement_version:a.version,start_ms:start,planned_end_ms:end,subject_revision:w.revision},{...scope,activity_id,start_ms:start,end_ms:end,outcome:'completed',qualifying_intervals:[{causal_event_id:event+'-WORK',start_ms:start,end_ms:end}]});
  const earned=stageM1aWork(w,facts[0]);e.worker=earned.state;
  const lot=e.worker.accounts.employer.lots[0],paid=Math.min(e.worker.agreement.payable_minor,lot.amount_minor);
  if(paid)e.worker=stageM1aPayment(e.worker,{...scope,causal_event_id:event+'-PAY',agreement_id:a.id,employer_account_id:w.accounts.employer.id,worker_account_id:w.accounts.worker.id,source_lot_id:lot.id,transfer_lot_id:event+'-WAGE-LOT',amount_minor:paid,expected_subject_revision:e.worker.revision}).state;
  effect={kind:'work_wage',earned_minor:earned.earned_minor,paid_minor:paid,payable_minor:e.worker.agreement.payable_minor};
 }else{
  const sh=e.shop,o=sh.offer,buyer=e.worker.accounts.worker;let remaining=price;
  // Preserve existing clean-first allocation, then use dirty Credits at the same nominal value.
  // The private provenance transfer is not NPC knowledge or an acceptance judgment.
  const funding=[];for(const lot of [...buyer.lots.filter(l=>l.class==='clean'),...buyer.lots.filter(l=>l.class==='dirty')]){if(remaining===0)continue;const amount=Math.min(remaining,lot.amount_minor);if(amount){funding.push({source_lot_id:lot.id,transfer_lot_id:event+'-SALE-'+funding.length,amount_minor:amount});remaining-=amount;}}
  ok(remaining===0,'insufficient funds');
  const result=stageM1aPurchaseWithOwnEffectCandidate({version:'m1a-purchase-stage-review-v3',world_id:e.world_id,epoch_id:e.epoch_id,revision:sh.revision,now_ms:end,buyer,seller:sh.seller,buyer_location_id:p.location_id,buyer_in_transit:false,offer:o,inventory:sh.inventory,processed:sh.processed},{...scope,causal_event_id:event+'-BUY',buyer_account_id:buyer.id,seller_account_id:sh.seller.id,offer_id:o.id,offer_version:o.version,item_id:o.item_id,quantity:1,quote_unit_price_minor:o.unit_price_minor,quote_currency:o.currency,quote_expires_ms:o.expires_ms,funding,expected_subject_revision:sh.revision});
  const s=result.state;e.worker.accounts.worker=s.buyer;e.shop={revision:s.revision,seller:s.seller,offer:s.offer,inventory:s.inventory,processed:s.processed};effect=result.own_effect;
 }
 // Unique canonical accounts, finite synthetic opening funds. Never publish here.
 assertB2OpeningFinance(e,openingReview);
 return {state:e,effects:[effect]};
}

// Explicit reviewed job qualification, separate from natural stat generation.
// No wage multiplier, automatic employment, or changes to other jobs.
export const isMaintenanceJobRow=row=>['APPLY_JOB','ACCEPT_JOB','WORK_SHIFT',REHIRE_JOB_ROW].includes(row);
export function validMaintenanceQualificationReview(p){
 return p!==null&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(p).length===4&&['version','policy_id','minimum_strength','minimum_endurance'].every(k=>Object.hasOwn(p,k))&&p.version===1&&p.policy_id==='MAINTENANCE-QUALIFICATION-REVIEW'&&[p.minimum_strength,p.minimum_endurance].every(x=>Number.isSafeInteger(x)&&x>=0&&x<=20);
}
export function qualifiesB2Maintenance(policy,natural,scope){
 if(policy===null)return true;
 ok(validMaintenanceQualificationReview(policy),'invalid maintenance qualification policy');
 const value=projectNaturalBalance(natural);
 ok(value.version===2&&natural.through_ms===scope.now_ms&&validNaturalBalanceStatus(value,scope),'maintenance attribute scope mismatch');
 return value.values.strength>=policy.minimum_strength&&value.values.endurance>=policy.minimum_endurance;
}
