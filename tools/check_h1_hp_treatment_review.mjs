import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createH1HealthReview} from './h1_health_review.mjs';
import {MAX_TICK} from './world_calendar.mjs';
const old=JSON.parse(readFileSync(new URL('../data/health/h1_synthetic_policy.review.json',import.meta.url),'utf8'));
const rule={service_id:'FIX-HP-SERVICE',provider_id:'FIX-CLINICIAN',location_id:'LOC-0009',duration_ms:30000,fee_minor:25,hp_restore:3};
const policy={...old,version:'H1-synthetic-treatment-policy-v1',hp_treatment_rule:rule};
const H=createH1HealthReview(policy);
const W={world_id:'M1A-FIX',epoch_id:'E-CLINIC-TREAT',revision:0,now_ms:1000,player:{actor_id:'FIX-P',location_id:'LOC-0009',transit:null}};
const subjects=[{actor_id:'FIX-P',current_hp:10,max_hp:10,initialization_id:'INIT-P'},{actor_id:'FIX-W',current_hp:7,max_hp:10,initialization_id:'INIT-W'}];
const eligible=[{actor_id:'FIX-P',allowed:true},{actor_id:'FIX-W',allowed:true}];
function start(loss=5,kind='fixture-leg-severe'){
 const before=H.open(W,subjects),end_ms=W.now_ms+1000;
 const r=H.advance(W,before,{end_ms,eligible,damage:[{event_id:'H1-1-0',actor_id:'FIX-P',at_ms:end_ms,hp_loss:loss,injury_kind:kind}]});
 return {w:{...W,revision:1,now_ms:end_ms},s:r.state};
}
function command(w){
 const end_ms=w.now_ms+rule.duration_ms;
 return {end_ms,eligible,service:{world_id:w.world_id,epoch_id:w.epoch_id,actor_id:w.player.actor_id,revision:w.revision,service_id:rule.service_id,provider_id:rule.provider_id,location_id:rule.location_id,start_ms:w.now_ms,end_ms,service_event_id:'H1-TREAT-'+(w.revision+1),provider_present:true,provider_authorized:true,settlement_confirmed:true,payment_event_id:'PAY-'+(w.revision+1),paid_minor:rule.fee_minor}};
}
const head=(w,r)=>({...w,revision:r.state.revision,now_ms:r.state.through_ms});
test('actual H1 applies only a scoped resolved paid service, preserves injury and natural time',()=>{
 const x=start(),before=JSON.stringify(x),c=command(x.w);
 assert.equal(H.treatmentEligible(x.w,x.s),true);
 const r=H.advanceTreatment(x.w,x.s,c),w=head(x.w,r);
 assert.equal(JSON.stringify(x),before);
 assert.deepEqual(H.ownHealth(w,r.state),{health:{current:8,max:10},limits:['jump','sprint'],health_dependent_actions:true});
 assert.equal(r.state.actors[0].injuries[0].resolved_ms,null);
 assert.equal(r.state.actors[0].carry_ms,30000);
 assert.equal(r.state.actors[1].current_hp,7);assert.equal(r.state.actors[1].carry_ms,31000);
 assert.deepEqual(r.effects.at(-1),{kind:'hp_treated',actor_id:'FIX-P',at_ms:c.end_ms,service_event_id:'H1-TREAT-2',payment_event_id:'PAY-2',amount:3});
 assert.deepEqual(H.advanceTreatment(JSON.parse(JSON.stringify(x.w)),JSON.parse(JSON.stringify(x.s)),c),r);
 assert.throws(()=>H.advanceTreatment(w,r.state,c));
 const next=H.advanceTreatment(w,r.state,command(w)),after=head(w,next);
 assert.equal(H.ownHealth(after,next.state).health.current,10);assert.equal(next.effects.at(-1).amount,1);
 assert.equal(next.state.actors[0].carry_ms,0);
 assert.equal(next.state.actors[1].current_hp,8);
 assert.equal(H.treatmentEligible(after,next.state),false);
 assert.throws(()=>H.advanceTreatment(after,next.state,command(after)));
});
test('scope, payment, provider, access, incapacitation and useless service deny without mutation',()=>{
 const x=start(),before=JSON.stringify(x),c=command(x.w);
 for(const patch of [{world_id:'OTHER'},{epoch_id:'OTHER'},{actor_id:'FIX-W'},{revision:0},{service_id:'OTHER'},{provider_id:'OTHER'},{location_id:'LOC-0003'},{start_ms:x.w.now_ms+1},{end_ms:c.end_ms+1},{service_event_id:'OTHER'},{provider_present:false},{provider_authorized:false},{settlement_confirmed:false},{payment_event_id:''},{paid_minor:24},{paid_minor:26},{extra:true}]){
  assert.throws(()=>H.advanceTreatment(x.w,x.s,{...c,service:{...c.service,...patch}}));assert.equal(JSON.stringify(x),before);
 }
 for(const player of [{...x.w.player,location_id:'LOC-0003'},{...x.w.player,transit:{}},{...x.w.player,location_id:null}]){
  const w={...x.w,player};assert.equal(H.treatmentEligible(w,x.s),false);assert.throws(()=>H.advanceTreatment(w,x.s,c));
 }
 assert.throws(()=>H.advanceTreatment(x.w,x.s,{...c,end_ms:c.end_ms+1}));assert.throws(()=>H.advanceTreatment(x.w,x.s,{...c,eligible:eligible.slice(0,1)}));
 const zero=start(10,null);assert.equal(H.treatmentEligible(zero.w,zero.s),false);assert.throws(()=>H.advanceTreatment(zero.w,zero.s,command(zero.w)));
 const almost=start(1,null),partial=H.advance(almost.w,almost.s,{end_ms:almost.w.now_ms+30000,eligible,damage:[]}),w=head(almost.w,partial),bytes=JSON.stringify(partial.state);
 assert.equal(H.treatmentEligible(w,partial.state),true);assert.throws(()=>H.advanceTreatment(w,partial.state,command(w)),/no HP treatment effect/);assert.equal(JSON.stringify(partial.state),bytes);
 const invalid={...x.w,now_ms:MAX_TICK-rule.duration_ms+1};assert.throws(()=>H.treatmentEligible(invalid,x.s));
});
test('explicit rule only, legacy behavior preserved and inputs detached',()=>{
 const legacy=createH1HealthReview(old);assert.equal(Object.hasOwn(legacy,'advanceTreatment'),false);
 const p={...policy,hp_treatment_rule:{...rule}},stage=createH1HealthReview(p);p.hp_treatment_rule.hp_restore=999;
 const x=start();assert.equal(stage.advanceTreatment(x.w,x.s,command(x.w)).effects.at(-1).amount,3);
 for(const bad of [{...old,hp_treatment_rule:rule},{...policy,hp_treatment_rule:null},{...policy,hp_treatment_rule:{...rule,location_id:'LOC-0003'}},{...policy,hp_treatment_rule:{...rule,fee_minor:0}},{...policy,hp_treatment_rule:{...rule,hp_restore:0}},{...policy,hp_treatment_rule:{...rule,duration_ms:86400001}},{...policy,hp_treatment_rule:{...rule,extra:true}}])assert.throws(()=>createH1HealthReview(bad));
 assert.throws(()=>legacy.ownHealth(x.w,x.s));
 const legacyState=legacy.open(W,subjects);assert.throws(()=>H.ownHealth(W,legacyState));
});
