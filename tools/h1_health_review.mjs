// H1 review-only domain stage. The existing world transaction is the sole writer.
// Resolved damage and recovery eligibility MUST come from trusted host authority.
// No player-submitted damage, autonomous time, new save store, age or runtime AI.
import {MAX_TICK} from './world_calendar.mjs';
import {canonicalWorldJson} from './world_persistence_reference.mjs';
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
export function createH1HealthReview(policy,treatmentPolicy=null){
 ok(exact(policy,['version','hp_period_ms','injury_rules'])&&id(policy.version)&&pos(policy.hp_period_ms)&&policy.hp_period_ms<=MAX_TICK&&Array.isArray(policy.injury_rules)&&policy.injury_rules.length<=64);
 const p=copy(policy),rules=new Map();
 for(const r of p.injury_rules){
  ok(exact(r,['kind','site','severity','limits','natural_ms'])&&id(r.kind)&&id(r.site)&&severities.includes(r.severity)&&Array.isArray(r.limits)&&r.limits.length>0&&r.limits.length<=16&&r.limits.every(id)&&new Set(r.limits).size===r.limits.length&&(r.natural_ms===null||(pos(r.natural_ms)&&r.natural_ms<=MAX_TICK))&&!rules.has(r.kind));
  // No automatic severe/critical injury restoration in this first slice.
  ok(!['severe','critical'].includes(r.severity)||r.natural_ms===null);
  rules.set(r.kind,r);
 }
 // Explicit opt-in synthetic treatment; existing v1 state and callers stay unchanged.
 const care=treatmentPolicy===null?null:copy(treatmentPolicy);
 if(care!==null)ok(exact(care,['version','injury_kind','item_id','provider_id','location_id','duration_ms'])&&care.version==='H1-treatment-review-v1'&&rules.has(care.injury_kind)&&rules.get(care.injury_kind).natural_ms===null&&id(care.item_id)&&!['ECO-SUPPLY','METEORITE-FRAGMENT','METEORITE-INERT'].includes(care.item_id)&&id(care.provider_id)&&id(care.location_id)&&pos(care.duration_ms)&&care.duration_ms<=MAX_TICK,'invalid treatment policy');
 // Bind every configuration field, not just a reusable version label.
 const treatmentConfig=care?canonicalWorldJson({health:p,treatment:care}):null;
 const stateVersion=care?'H1-health-treatment-review-v3':version;
 const worldOk=w=>w&&id(w.world_id)&&id(w.epoch_id)&&nat(w.revision)&&w.revision<Number.MAX_SAFE_INTEGER&&tick(w.now_ms)&&id(w.player?.actor_id);
 function open(w,subjects){
  ok(worldOk(w)&&Array.isArray(subjects)&&subjects.length>0&&subjects.length<=256);
  const ids=new Set();
  const actors=subjects.map(x=>{
   ok(exact(x,['actor_id','current_hp','max_hp','initialization_id'])&&id(x.actor_id)&&!ids.has(x.actor_id)&&nat(x.current_hp)&&pos(x.max_hp)&&x.current_hp<=x.max_hp&&id(x.initialization_id));
   ids.add(x.actor_id);
   return {...copy(x),subject_revision:w.revision,carry_ms:0,injuries:[]};
  });
  ok(ids.has(w.player.actor_id),'missing initialized player health');
  return {version:stateVersion,policy_version:p.version,...(care?{treatment_policy_version:care.version,treatment_config:treatmentConfig}:{}),world_id:w.world_id,epoch_id:w.epoch_id,revision:w.revision,through_ms:w.now_ms,actors};
 }
 function validate(w,s){
  ok(worldOk(w)&&exact(s,['version','policy_version','world_id','epoch_id','revision','through_ms','actors',...(care?['treatment_policy_version','treatment_config']:[])])&&s.version===stateVersion&&s.policy_version===p.version&&(!care||(s.treatment_policy_version===care.version&&s.treatment_config===treatmentConfig))&&s.world_id===w.world_id&&s.epoch_id===w.epoch_id&&s.revision===w.revision&&s.through_ms===w.now_ms&&Array.isArray(s.actors)&&s.actors.length>0&&s.actors.length<=256);
  const ids=new Set(),injuryIds=new Set(),treatmentIds=new Set();
  for(const a of s.actors){
   ok(exact(a,['actor_id','current_hp','max_hp','initialization_id','subject_revision','carry_ms','injuries'])&&id(a.actor_id)&&!ids.has(a.actor_id)&&id(a.initialization_id)&&a.subject_revision===w.revision&&nat(a.current_hp)&&pos(a.max_hp)&&a.current_hp<=a.max_hp&&nat(a.carry_ms)&&a.carry_ms<p.hp_period_ms&&(a.current_hp<a.max_hp||a.carry_ms===0)&&Array.isArray(a.injuries)&&a.injuries.length<=256);
   ids.add(a.actor_id);
   for(const i of a.injuries){
    const r=rules.get(i?.kind);
    ok(exact(i,['injury_id','kind','onset_ms','eligible_ms','resolved_ms',...(care?['treatment_event_id']:[])])&&id(i.injury_id)&&!injuryIds.has(i.injury_id)&&r&&tick(i.onset_ms)&&i.onset_ms<=w.now_ms&&nat(i.eligible_ms)&&i.eligible_ms<=w.now_ms-i.onset_ms);
    if(care&&i.treatment_event_id!==null){
     const m=typeof i.treatment_event_id==='string'&&/^H1-TREAT-([1-9][0-9]*)$/.exec(i.treatment_event_id);
     ok(m&&Number.isSafeInteger(Number(m[1]))&&Number(m[1])<=s.revision&&!treatmentIds.has(i.treatment_event_id)&&i.kind===care.injury_kind&&i.eligible_ms===0&&tick(i.resolved_ms)&&i.resolved_ms>i.onset_ms&&i.resolved_ms<=w.now_ms,'invalid treatment history');
     treatmentIds.add(i.treatment_event_id);
    }else ok(r.natural_ms===null?(i.eligible_ms===0&&i.resolved_ms===null):(i.eligible_ms<=r.natural_ms&&(i.resolved_ms===null?i.eligible_ms<r.natural_ms:i.eligible_ms===r.natural_ms&&tick(i.resolved_ms)&&i.resolved_ms>=i.onset_ms+i.eligible_ms&&i.resolved_ms<=w.now_ms)));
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
  const ids=validate(w,s);
  const treating=!!care&&Object.hasOwn(input??{},'treatment');
  ok(exact(input,['end_ms','eligible','damage',...(treating?['treatment']:[])])&&tick(input.end_ms)&&input.end_ms>w.now_ms&&Array.isArray(input.eligible)&&input.eligible.length===ids.size&&Array.isArray(input.damage)&&input.damage.length<=64);
  const eligible=new Map();
  for(const x of input.eligible){ok(exact(x,['actor_id','allowed'])&&ids.has(x.actor_id)&&!eligible.has(x.actor_id)&&typeof x.allowed==='boolean');eligible.set(x.actor_id,x.allowed);}
  let prior=w.now_ms;
  for(const [i,e] of input.damage.entries()){
   ok(exact(e,['event_id','actor_id','at_ms','hp_loss','injury_kind'])&&e.event_id==='H1-'+(w.revision+1)+'-'+i&&ids.has(e.actor_id)&&tick(e.at_ms)&&e.at_ms>=prior&&e.at_ms<=input.end_ms&&pos(e.hp_loss)&&(e.injury_kind===null||rules.has(e.injury_kind)));
   prior=e.at_ms;
  }
  // Only trusted host-resolved facts enter here. Actual provider consent, access,
  // inventory provenance and causal replay must be established by the world writer.
  let economy=null;
  if(treating){
   const t=input.treatment,actor=s.actors.find(a=>a.actor_id===w.player.actor_id),e=w.economy;
   ok(exact(t,['event_id','world_id','epoch_id','actor_id','expected_revision','injury_id','item_id','provider_id','consent_event_id','at_ms'])&&t.event_id==='H1-TREAT-'+(w.revision+1)&&t.world_id===w.world_id&&t.epoch_id===w.epoch_id&&t.actor_id===w.player.actor_id&&t.expected_revision===w.revision&&id(t.injury_id)&&t.item_id===care.item_id&&t.provider_id===care.provider_id&&id(t.consent_event_id)&&t.at_ms===input.end_ms&&input.end_ms-w.now_ms===care.duration_ms&&input.damage.length===0&&w.player.location_id===care.location_id&&w.player.transit===null&&actor.current_hp>0,'invalid resolved treatment');
   ok(actor.injuries.some(i=>i.injury_id===t.injury_id&&i.kind===care.injury_kind&&i.resolved_ms===null),'treatment target unavailable');
   ok(e?.world_id===w.world_id&&e.epoch_id===w.epoch_id&&e.worker?.world_id===w.world_id&&e.worker.epoch_id===w.epoch_id&&e.worker.actor_id===w.player.actor_id&&e.worker.accounts?.worker?.owner_id===w.player.actor_id&&nat(e.shop?.revision)&&e.shop.revision<Number.MAX_SAFE_INTEGER&&Array.isArray(e.shop.inventory),'invalid treatment custody');
   const seenItems=new Set();
   for(const row of e.shop.inventory){ok(exact(row,['item_id','quantity'])&&id(row.item_id)&&nat(row.quantity)&&!seenItems.has(row.item_id),'invalid treatment inventory');seenItems.add(row.item_id);}
   ok(e.shop.inventory.some(i=>i.item_id===care.item_id&&i.quantity>=1),'insufficient treatment supply');
   economy=copy(e);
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
    if(a.current_hp<a.max_hp){
     const budget=a.carry_ms+elapsed;
     const gain=Math.min(a.max_hp-a.current_hp,Math.floor(budget/p.hp_period_ms));
     a.current_hp+=gain;a.carry_ms=a.current_hp===a.max_hp?0:budget%p.hp_period_ms;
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
    a.injuries.push({injury_id,kind:e.injury_kind,onset_ms:e.at_ms,eligible_ms:0,resolved_ms:null,...(care?{treatment_event_id:null}:{})});
    effects.push({kind:'injury_added',actor_id:a.actor_id,at_ms:e.at_ms,injury_id});
   }
  }
  recover(input.end_ms);
  if(treating){
   const t=input.treatment,a=n.actors.find(x=>x.actor_id===w.player.actor_id),i=a.injuries.find(x=>x.injury_id===t.injury_id);
   ok(i.resolved_ms===null&&a.current_hp>0,'treatment target changed');
   i.resolved_ms=input.end_ms;i.treatment_event_id=t.event_id;
   economy.shop.inventory.find(row=>row.item_id===care.item_id).quantity--;
   // Consuming inventory changes the same purchase subject; invalidate stale quotes/facts.
   economy.shop.revision++;
   effects.push({kind:'injury_treated',actor_id:a.actor_id,injury_id:i.injury_id,at_ms:i.resolved_ms,event_id:t.event_id,consent_event_id:t.consent_event_id,item_id:care.item_id,quantity:1});
  }
  n.revision++;n.through_ms=input.end_ms;for(const a of n.actors)a.subject_revision=n.revision;
  validate({...w,revision:n.revision,now_ms:n.through_ms},n);
  // Private effects for host audit; do not publish NPC health or injury internals.
  return {state:n,effects,...(treating?{economy}:{})};
 }
 return Object.freeze({open,advance,ownHealth,ownInjuries});
}
