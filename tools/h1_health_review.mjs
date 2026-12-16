// H1 review-only domain stage. The existing world transaction is the sole writer.
// Resolved damage and recovery eligibility MUST come from trusted host authority.
// No player-submitted damage, autonomous time, new save store, age or runtime AI.
import {MAX_TICK} from './world_calendar.mjs';
import {naturalRecoveryPeriod,natural15ActorValues} from './b2_training.mjs';
import {naturalMaxHp} from './natural_attributes_v10.mjs';
import {NATURAL_DURABILITY_REVIEW,resolveNaturalPhysicalImpact} from './natural_durability_review.mjs';
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const tick=x=>nat(x)&&x<=MAX_TICK;
const pos=x=>nat(x)&&x>0;
const copy=x=>JSON.parse(JSON.stringify(x));
const ok=(v,m='invalid health review state')=>{if(!v)throw Error(m);};
const exact=(v,ks)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k));
const severities=['minor','moderate','severe','critical'];
const version='H1-health-review-v1';
// Strict player-facing shape. Never expose raw actor or recovery bookkeeping.
export function validOwnInjuryList(rows){
 if(!Array.isArray(rows)||rows.length>256||Object.keys(rows).length!==rows.length)return false;
 const seen=new Set();
 for(const r of rows){
  if(!exact(r,['injury_id','site','severity','limits'])||!id(r.injury_id)||seen.has(r.injury_id)||!id(r.site)||!severities.includes(r.severity)||!Array.isArray(r.limits)||r.limits.length<1||r.limits.length>16||Object.keys(r.limits).length!==r.limits.length||!r.limits.every(id)||new Set(r.limits).size!==r.limits.length)return false;
  seen.add(r.injury_id);
 }
 return true;
}
// Explicit reviewed test policy only: all numeric parameters are passed by the caller.
export function createH1HealthReview(policy){
 const treatment=policy?.version==='H1-synthetic-treatment-policy-v1';
 const physicalReview=policy?.version===NATURAL_DURABILITY_REVIEW;
 ok(exact(policy,['version','hp_period_ms','injury_rules',...(treatment?['hp_treatment_rule']:[])])&&id(policy.version)&&pos(policy.hp_period_ms)&&policy.hp_period_ms<=MAX_TICK&&Array.isArray(policy.injury_rules)&&policy.injury_rules.length<=64);
 if(treatment){
  const rule=policy.hp_treatment_rule;
  ok(exact(rule,['service_id','provider_id','location_id','duration_ms','fee_minor','hp_restore'])&&id(rule.service_id)&&id(rule.provider_id)&&rule.location_id==='LOC-0009'&&pos(rule.duration_ms)&&rule.duration_ms<=86400000&&pos(rule.fee_minor)&&pos(rule.hp_restore),'invalid HP treatment rule');
 }
 const p=copy(policy),rules=new Map();
 for(const r of p.injury_rules){
  ok(exact(r,['kind','site','severity','limits','natural_ms'])&&id(r.kind)&&id(r.site)&&severities.includes(r.severity)&&Array.isArray(r.limits)&&r.limits.length>0&&r.limits.length<=16&&r.limits.every(id)&&new Set(r.limits).size===r.limits.length&&(r.natural_ms===null||(pos(r.natural_ms)&&r.natural_ms<=MAX_TICK))&&!rules.has(r.kind));
  // No automatic severe/critical injury restoration in this first slice.
  ok(!['severe','critical'].includes(r.severity)||r.natural_ms===null);
  rules.set(r.kind,r);
 }
 const worldOk=w=>w&&id(w.world_id)&&id(w.epoch_id)&&nat(w.revision)&&w.revision<Number.MAX_SAFE_INTEGER&&tick(w.now_ms)&&id(w.player?.actor_id);
 function open(w,subjects){
  ok(worldOk(w)&&Array.isArray(subjects)&&subjects.length>0&&subjects.length<=256);
  const ids=new Set();
  const actors=subjects.map(x=>{
   ok(exact(x,['actor_id','current_hp','max_hp','initialization_id'])&&id(x.actor_id)&&!ids.has(x.actor_id)&&nat(x.current_hp)&&pos(x.max_hp)&&x.current_hp<=x.max_hp&&id(x.initialization_id));
   const natural=natural15ActorValues(w,x.actor_id,true);
   if(natural)ok(x.max_hp===naturalMaxHp(natural.endurance),'natural 15 initial HP mismatch');
   ids.add(x.actor_id);
   return {...copy(x),subject_revision:w.revision,carry_ms:0,injuries:[]};
  });
  ok(ids.has(w.player.actor_id),'missing initialized player health');
  return {version,policy_version:p.version,world_id:w.world_id,epoch_id:w.epoch_id,revision:w.revision,through_ms:w.now_ms,actors};
 }
 function validate(w,s){
  ok(worldOk(w)&&exact(s,['version','policy_version','world_id','epoch_id','revision','through_ms','actors'])&&s.version===version&&s.policy_version===p.version&&s.world_id===w.world_id&&s.epoch_id===w.epoch_id&&s.revision===w.revision&&s.through_ms===w.now_ms&&Array.isArray(s.actors)&&s.actors.length>0&&s.actors.length<=256);
  const ids=new Set(),injuryIds=new Set(),ownPeriod=naturalRecoveryPeriod(w,p.hp_period_ms);
  for(const a of s.actors){
   const period=a.actor_id===w.player.actor_id?ownPeriod:naturalRecoveryPeriod(w,p.hp_period_ms,false,a.actor_id);
   const natural=natural15ActorValues(w,a.actor_id);
   if(natural)ok(a.max_hp===naturalMaxHp(natural.endurance),'natural 15 maximum HP mismatch');
   ok(exact(a,['actor_id','current_hp','max_hp','initialization_id','subject_revision','carry_ms','injuries'])&&id(a.actor_id)&&!ids.has(a.actor_id)&&id(a.initialization_id)&&a.subject_revision===w.revision&&nat(a.current_hp)&&pos(a.max_hp)&&a.current_hp<=a.max_hp&&nat(a.carry_ms)&&(period===0?a.carry_ms===0:a.carry_ms<period)&&(a.current_hp<a.max_hp||a.carry_ms===0)&&Array.isArray(a.injuries)&&a.injuries.length<=256);
   ids.add(a.actor_id);
   for(const i of a.injuries){
    const r=rules.get(i?.kind);
    ok(exact(i,['injury_id','kind','onset_ms','eligible_ms','resolved_ms'])&&id(i.injury_id)&&!injuryIds.has(i.injury_id)&&r&&tick(i.onset_ms)&&i.onset_ms<=w.now_ms&&nat(i.eligible_ms)&&i.eligible_ms<=w.now_ms-i.onset_ms);
    ok(r.natural_ms===null?(i.eligible_ms===0&&i.resolved_ms===null):(i.eligible_ms<=r.natural_ms&&(i.resolved_ms===null?i.eligible_ms<r.natural_ms:i.eligible_ms===r.natural_ms&&tick(i.resolved_ms)&&i.resolved_ms>=i.onset_ms+i.eligible_ms&&i.resolved_ms<=w.now_ms)));
    injuryIds.add(i.injury_id);
   }
  }
  ok(ids.has(w.player.actor_id));
  return ids;
 }
 function restrictions(a){
  return [...new Set(a.injuries.filter(i=>i.resolved_ms===null).flatMap(i=>rules.get(i.kind).limits))].sort();
 }
 function ownHealth(w,s){
  validate(w,s);const a=s.actors.find(x=>x.actor_id===w.player.actor_id);
  return {health:{current:a.current_hp,max:a.max_hp},limits:restrictions(a),health_dependent_actions:a.current_hp>0};
 }
 // Read-only own injury projection from the same validated domain state.
 function ownInjuries(w,s){
  validate(w,s);const a=s.actors.find(x=>x.actor_id===w.player.actor_id);
  const rows=a.injuries.filter(i=>i.resolved_ms===null).map(i=>{
   const r=rules.get(i.kind);
   return {injury_id:i.injury_id,site:r.site,severity:r.severity,limits:[...r.limits].sort()};
  });
  ok(validOwnInjuryList(rows),'invalid own injury projection');return rows;
 }
 // One contiguous authoritative interval, explicit eligibility for ALL initialized actors.
 // Host exact-command replay is responsible for retry; never restage an old revision.
 // Events are already resolved contact/damage; same-tick order is supplied by host.
 function advance(w,s,input){
  const ids=validate(w,s),ownPeriod=naturalRecoveryPeriod(w,p.hp_period_ms,true);
  ok(exact(input,['end_ms','eligible','damage'])&&tick(input.end_ms)&&input.end_ms>w.now_ms&&Array.isArray(input.eligible)&&input.eligible.length===ids.size&&Array.isArray(input.damage)&&input.damage.length<=64);
  const eligible=new Map();
  for(const x of input.eligible){ok(exact(x,['actor_id','allowed'])&&ids.has(x.actor_id)&&!eligible.has(x.actor_id)&&typeof x.allowed==='boolean');eligible.set(x.actor_id,x.allowed);}
  let prior=w.now_ms;
  for(const [i,e] of input.damage.entries()){
   ok(exact(e,['event_id','actor_id','at_ms','hp_loss','injury_kind'])&&e.event_id==='H1-'+(w.revision+1)+'-'+i&&ids.has(e.actor_id)&&tick(e.at_ms)&&e.at_ms>=prior&&e.at_ms<=input.end_ms&&pos(e.hp_loss)&&(e.injury_kind===null||rules.has(e.injury_kind)));
   prior=e.at_ms;
  }
  const n=copy(s),effects=[];
  let cursor=w.now_ms;
  function recover(until){
   const elapsed=until-cursor;
   for(const a of n.actors){
    if(!eligible.get(a.actor_id)||elapsed===0)continue;
    // Zero HP is an unresolved incapacitation/fatality boundary, not death.
    // This bounded natural recovery path does not automatically revive it.
    if(a.current_hp===0){a.carry_ms=0;continue;}
    const period=a.actor_id===w.player.actor_id?ownPeriod:naturalRecoveryPeriod(w,p.hp_period_ms,true,a.actor_id);
    if(a.current_hp<a.max_hp&&period>0){
     const budget=a.carry_ms+elapsed;
     const gain=Math.min(a.max_hp-a.current_hp,Math.floor(budget/period));
     a.current_hp+=gain;a.carry_ms=a.current_hp===a.max_hp?0:budget%period;
     if(gain)effects.push({kind:'hp_recovered',actor_id:a.actor_id,at_ms:until,amount:gain});
    }
    for(const i of a.injuries){
     const rule=rules.get(i.kind);
     if(i.resolved_ms!==null||rule.natural_ms===null)continue;
     const gain=Math.min(elapsed,rule.natural_ms-i.eligible_ms);
     i.eligible_ms+=gain;
     if(i.eligible_ms===rule.natural_ms){i.resolved_ms=cursor+gain;effects.push({kind:'injury_resolved',actor_id:a.actor_id,injury_id:i.injury_id,at_ms:i.resolved_ms});}
    }
   }
   cursor=until;
  }
  for(const e of input.damage){
   recover(e.at_ms);
   const a=n.actors.find(x=>x.actor_id===e.actor_id);
   const actual=Math.min(a.current_hp,e.hp_loss);
   ok(actual>0,'damage requires positive existing HP in bounded H1');
   a.current_hp-=actual;
   if(a.current_hp===0)a.carry_ms=0;
   effects.push({kind:'hp_damaged',actor_id:a.actor_id,at_ms:e.at_ms,event_id:e.event_id,amount:actual});
   if(e.injury_kind!==null){
    ok(a.injuries.length<256,'injury history capacity');
    const injury_id=e.event_id;
    a.injuries.push({injury_id,kind:e.injury_kind,onset_ms:e.at_ms,eligible_ms:0,resolved_ms:null});
    effects.push({kind:'injury_added',actor_id:a.actor_id,at_ms:e.at_ms,injury_id});
   }
  }
  recover(input.end_ms);
  n.revision++;n.through_ms=input.end_ms;for(const a of n.actors)a.subject_revision=n.revision;
  validate({...w,revision:n.revision,now_ms:n.through_ms},n);
  // Private effects for host audit; do not publish NPC health or injury internals.
  return {state:n,effects};
 }
 // This is a health-side effect only. The world host must authenticate actual
 // staff, consent, access and an economy settlement in the SAME transaction.
 // Never pass player input or a UI claim as resolved service evidence.
 function treatmentEligible(w,s){
  validate(w,s);
  if(!treatment)return false;
  const rule=p.hp_treatment_rule,a=s.actors.find(x=>x.actor_id===w.player.actor_id);
  return w.player.location_id===rule.location_id&&w.player.transit===null&&w.player.actor_id!==rule.provider_id&&a.current_hp>0&&a.current_hp<a.max_hp&&w.now_ms<=MAX_TICK-rule.duration_ms;
 }
 function advanceTreatment(w,s,input){
  ok(treatment&&treatmentEligible(w,s),'HP treatment unavailable');
  const rule=p.hp_treatment_rule;
  ok(exact(input,['end_ms','eligible','service'])&&tick(input.end_ms)&&input.end_ms===w.now_ms+rule.duration_ms,'invalid treatment interval');
  const e=input.service;
  ok(exact(e,['world_id','epoch_id','actor_id','revision','service_id','provider_id','location_id','start_ms','end_ms','service_event_id','provider_present','provider_authorized','settlement_confirmed','payment_event_id','paid_minor'])&&e.world_id===w.world_id&&e.epoch_id===w.epoch_id&&e.actor_id===w.player.actor_id&&e.revision===w.revision&&e.service_id===rule.service_id&&e.provider_id===rule.provider_id&&e.location_id===rule.location_id&&e.start_ms===w.now_ms&&e.end_ms===input.end_ms&&e.service_event_id==='H1-TREAT-'+(w.revision+1)&&e.provider_present===true&&e.provider_authorized===true&&e.settlement_confirmed===true&&id(e.payment_event_id)&&e.paid_minor===rule.fee_minor,'invalid resolved treatment evidence');
  // One ordinary elapsed-time recovery pass, then the admitted service.
  // A service which would be unnecessary after natural recovery is rejected;
  // the caller must not commit a staged payment on this rejection.
  const result=advance(w,s,{end_ms:input.end_ms,eligible:input.eligible,damage:[]});
  const a=result.state.actors.find(x=>x.actor_id===w.player.actor_id);
  const gain=Math.min(rule.hp_restore,a.max_hp-a.current_hp);
  ok(a.current_hp>0&&gain>0,'no HP treatment effect');
  a.current_hp+=gain;if(a.current_hp===a.max_hp)a.carry_ms=0;
  result.effects.push({kind:'hp_treated',actor_id:a.actor_id,at_ms:input.end_ms,service_event_id:e.service_event_id,payment_event_id:e.payment_event_id,amount:gain});
  validate({...w,revision:w.revision+1,now_ms:input.end_ms},result.state);
  return result;
 }
 // Explicit new review entry point. Input is trusted, resolved physical contact,
 // before natural mitigation; historical advance() continues to consume final HP loss.
 // Do not route existing tactical receipts through this until their new version is admitted.
 function advancePhysical(w,s,input){
  const ids=validate(w,s);
  ok(physicalReview&&exact(input,['end_ms','eligible','damage'])&&Array.isArray(input.damage)&&input.damage.length<=64,'invalid raw physical damage review');
  const impacts=[];
  const damage=input.damage.map(e=>{
   ok(exact(e,['event_id','actor_id','at_ms','raw_hp_loss','injury_kind'])&&ids.has(e.actor_id),'invalid raw physical impact event');
   const values=natural15ActorValues(w,e.actor_id,true);
   ok(values,'physical damage review requires scoped natural 15 actor');
   const impact=resolveNaturalPhysicalImpact(e.raw_hp_loss,values.durability);
   impacts.push({event_id:e.event_id,actor_id:e.actor_id,...impact});
   return {event_id:e.event_id,actor_id:e.actor_id,at_ms:e.at_ms,hp_loss:impact.hp_loss,injury_kind:e.injury_kind};
  });
  const result=advance(w,s,{end_ms:input.end_ms,eligible:input.eligible,damage});
  return {...result,impacts};
 }
 return Object.freeze({open,advance,ownHealth,ownInjuries,...(physicalReview?{advancePhysical}:{}),...(treatment?{treatmentEligible,advanceTreatment}:{})});
}
