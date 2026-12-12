// Review-only composition for B2 pay-on-work. Caller owns actual Clock occupancy,
// interruption evidence, global IDs, current world revision, receipt/CAS and replay.
// No elapsed time inferred as work; no independent clock, account or persistence.
import {deriveM1aResolvedWorkFactsCandidate} from './m1a_player_agreement_admission_candidate.mjs';
import {stageM1aWork,stageM1aPayment} from './npc_life_m1a.mjs';
import {MAX_TICK} from './world_calendar.mjs';
const ok=(v,m)=>{if(!v)throw Error(m)};
const copy=x=>JSON.parse(JSON.stringify(x));
const tick=x=>Number.isSafeInteger(x)&&x>=0&&x<=MAX_TICK;
const amount=x=>Number.isSafeInteger(x)&&x>=0;
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
export function stageB2ResolvedWorkReview(source,player,admitted,resolved,settlement=null){
 const w=source?.worker,a=w?.agreement,p=admitted;
 ok(w&&a&&a.status==='accepted_active'&&a.pay_policy_id==='ECO-PAY-ON-WORK'&&
   source.world_id===w.world_id&&source.epoch_id===w.epoch_id&&
   p?.world_id===w.world_id&&p.epoch_id===w.epoch_id&&p.actor_id===w.actor_id&&a.worker_id===w.actor_id&&
   player?.actor_id===w.actor_id&&player.transit===null&&player.location_id===a.worksite_id&&w.location_id===a.worksite_id&&
   w.condition?.life_status==='living'&&w.condition?.basic_maintenance_eligible===true&&
   w.accounts?.worker?.id===a.worker_account_id&&w.accounts.worker.owner_id===w.actor_id&&
   w.accounts?.employer?.id===a.employer_account_id&&w.accounts.employer.owner_id===a.employer_entity_id&&
   p.subject_revision===w.revision,'invalid work scope or authority');
 ok(tick(a.accepted_ms)&&tick(a.effective_from_ms)&&a.accepted_ms<=a.effective_from_ms&&
   tick(p.start_ms)&&tick(p.planned_end_ms)&&p.start_ms>=Math.max(w.opening_ms,a.effective_from_ms)&&
   (a.effective_until_ms===null||tick(a.effective_until_ms)&&p.planned_end_ms<=a.effective_until_ms)&&
   amount(a.earned_minor)&&amount(a.paid_minor)&&amount(a.payable_minor)&&a.earned_minor===a.paid_minor+a.payable_minor&&
   amount(a.carry_numerator)&&a.carry_numerator<3600000&&amount(a.rate_minor_per_hour)&&a.rate_minor_per_hour>0,'invalid work interval or agreement');
 const facts=deriveM1aResolvedWorkFactsCandidate(a,p,resolved);
 // Do not use a historical work replay as a new work admission, even if a reducer can return it.
 ok(facts.every(f=>!Object.hasOwn(w.processed,f.causal_event_id)),'historical work fact');
 let worker=copy(w),earned=0,eligible=0;
 for(const f of facts){
  const r=stageM1aWork(worker,f);ok(!r.replayed,'unexpected work replay');
  worker=r.state;earned+=r.earned_minor;eligible+=f.eligible_elapsed_ms;
 }
 // Same single-lot finite synthetic employer as existing B2; not a new general payroll policy.
 const lots=worker.accounts.employer.lots;
 ok(Array.isArray(lots)&&lots.length===1&&amount(lots[0].amount_minor),'unsupported fixture funding');
 const paid=facts.length?Math.min(worker.agreement.payable_minor,lots[0].amount_minor):0;
 if(paid>0){
  ok(exact(settlement,['causal_event_id','transfer_lot_id'])&&id(settlement.causal_event_id)&&id(settlement.transfer_lot_id)&&
   !Object.hasOwn(worker.processed,settlement.causal_event_id),'missing or reused settlement evidence');
  const r=stageM1aPayment(worker,{world_id:w.world_id,epoch_id:w.epoch_id,actor_id:w.actor_id,
   causal_event_id:settlement.causal_event_id,agreement_id:a.id,employer_account_id:a.employer_account_id,
   worker_account_id:a.worker_account_id,source_lot_id:lots[0].id,transfer_lot_id:settlement.transfer_lot_id,
   amount_minor:paid,expected_subject_revision:worker.revision});
  ok(!r.replayed,'unexpected settlement replay');worker=r.state;
 }else ok(settlement===null,'unexpected settlement evidence without payment');
 const state={...copy(source),worker};
 const total=e=>[e.worker.accounts.worker,e.worker.accounts.employer,e.shop.seller].flatMap(x=>x.lots).reduce((n,l)=>n+l.amount_minor,0);
 ok(total(source)===100&&total(state)===100,'fixture money conservation');
 return {state,work:{activity_id:p.activity_id,outcome:resolved.outcome,elapsed_ms:resolved.end_ms-p.start_ms,
  eligible_ms:eligible,earned_minor:earned,paid_minor:paid,payable_minor:worker.agreement.payable_minor}};
}
