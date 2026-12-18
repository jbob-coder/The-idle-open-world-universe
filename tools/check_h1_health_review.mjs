import test from 'node:test';
import assert from 'node:assert/strict';
import {createH1HealthReview} from './h1_health_review.mjs';
import {validateH1ClockReview} from './h1_clock_binding_review.mjs';
import {drillRows} from './b2_m2_receipt_contract.mjs';
import {MAX_TICK} from './world_calendar.mjs';
import {readFileSync} from 'node:fs';
const policy=JSON.parse(readFileSync(new URL('../data/health/h1_synthetic_policy.review.json',import.meta.url),'utf8'));
const H=createH1HealthReview(policy);
const W={world_id:'W',epoch_id:'E',revision:0,now_ms:0,player:{actor_id:'P'}};
const subjects=[{actor_id:'P',current_hp:10,max_hp:10,initialization_id:'INIT-P'},{actor_id:'N',current_hp:7,max_hp:10,initialization_id:'INIT-N'}];
const initial=()=>({w:W,s:H.open(W,subjects)});
const eligible=(p=true,n=true)=>[{actor_id:'P',allowed:p},{actor_id:'N',allowed:n}];
const hit=(x,i,at,loss,kind,actor='P')=>({event_id:'H1-'+(x.w.revision+1)+'-'+i,actor_id:actor,at_ms:at,hp_loss:loss,injury_kind:kind});
function advance(x,end,damage=[],allowed=eligible()){
 const r=H.advance(x.w,x.s,{end_ms:end,eligible:allowed,damage});
 return {w:{...x.w,revision:x.w.revision+1,now_ms:end},s:r.state,effects:r.effects};
}
const own=x=>H.ownHealth(x.w,x.s);
test('elapsed coverage before damage does not bank health; NPC recovers independently',()=>{
 const x=initial(),a=advance(x,60000,[hit(x,0,60000,4,'fixture-leg-bruise')]);
 assert.deepEqual(own(a),{health:{current:6,max:10},limits:['sprint'],health_dependent_actions:true});
 assert.equal(a.s.actors[1].current_hp,8);assert.equal(a.s.actors[0].carry_ms,0);
 assert.equal(a.s.through_ms,60000);assert.equal(x.s.actors[0].current_hp,10);assert.equal(x.s.actors[0].injuries.length,0);
});
test('HP and local injury recovery are independent; severe limits survive natural recovery',()=>{
 let x=initial();x=advance(x,1000,[hit(x,0,1000,1,'fixture-leg-bruise'),hit(x,1,1000,1,'fixture-leg-severe')]);
 x=advance(x,61000);assert.equal(own(x).health.current,9);assert.deepEqual(own(x).limits,['jump','sprint']);
 x=advance(x,121000);assert.equal(own(x).health.current,10);assert.deepEqual(own(x).limits,['jump','sprint']);assert.equal(x.s.actors[0].injuries[0].resolved_ms,121000);assert.equal(x.s.actors[0].injuries[1].resolved_ms,null);
 x=advance(x,301000);assert.deepEqual(own(x).limits,['jump','sprint']);
});
test('partitioned recovery has same health and injury outcome, rest is not a second stream',()=>{
 const x=initial(),a=advance(x,1000,[hit(x,0,1000,4,'fixture-arm-bruise')]);
 const one=advance(a,181000),two=advance(advance(a,30500),181000);
 assert.deepEqual(own(one),own(two));assert.deepEqual(one.s.actors[0].injuries,two.s.actors[0].injuries);assert.equal(one.s.actors[0].carry_ms,two.s.actors[0].carry_ms);assert.equal(own(one).health.current,9);assert.deepEqual(own(one).limits,[]);
});
test('ineligible time advances cursor without credit, but retains earned partial time',()=>{
 const x=initial(),a=advance(x,1000,[hit(x,0,1000,2,'fixture-leg-bruise')]),b=advance(a,31000),c=advance(b,91000,[],eligible(false,true)),d=advance(c,121000);
 assert.equal(own(b).health.current,8);assert.equal(own(c).health.current,8);assert.equal(c.s.through_ms,91000);assert.equal(own(d).health.current,9);assert.equal(d.s.actors[0].injuries[0].eligible_ms,60000);
});
test('zero health disables health-dependent actions but does not assert death or automatic revival',()=>{
 const x=initial(),a=advance(x,1000,[hit(x,0,1000,999,null)]),b=advance(a,181000);
 assert.equal(own(b).health.current,0);assert.equal(own(b).health_dependent_actions,false);assert.equal(Object.hasOwn(own(b),'dead'),false);assert.equal(a.effects[0].amount,10);
});
test('scope, stale revision, unsupported effects and invalid chronology reject without mutation',()=>{
 const x=initial(),before=JSON.stringify(x.s),e=hit(x,0,1000,1,'fixture-leg-bruise');
 for(const bad of [{...e,actor_id:'foreign'},{...e,at_ms:1001},{...e,event_id:'other'},{...e,injury_kind:'unknown'},{...e,hp_loss:0}]){
  assert.throws(()=>advance(x,1000,[bad]));assert.equal(JSON.stringify(x.s),before);
 }
 assert.throws(()=>advance(x,0));assert.throws(()=>advance(x,MAX_TICK+1));assert.throws(()=>advance(x,1000,[],eligible().slice(0,1)));
 assert.throws(()=>H.advance({...x.w,epoch_id:'OTHER'},x.s,{end_ms:1000,eligible:eligible(),damage:[]}));
 const a=advance(x,1000,[e]);assert.throws(()=>H.advance(a.w,x.s,{end_ms:2000,eligible:eligible(),damage:[]}));
 assert.throws(()=>advance(a,2000,[e]));
});
test('detached replay and own projection preserve state and do not disclose NPC internals',()=>{
 const x=initial(),e=hit(x,0,500,2,'fixture-leg-bruise','N'),a=advance(x,1000,[e]);
 assert.deepEqual(advance(JSON.parse(JSON.stringify(x)),1000,[e]),a);
 assert.deepEqual(own(a),{health:{current:10,max:10},limits:[],health_dependent_actions:true});
 assert.equal(a.s.actors[1].current_hp,5);assert.equal(a.s.actors[1].injuries.length,1);assert.equal(Object.hasOwn(own(a),'actors'),false);
 assert.throws(()=>H.open(W,subjects.slice(1)));
});

test('Clock contact drill admission respects own grip impairment until actual recovery',()=>{
 const config={policy,subjects,eligible:eligible()};
 const binding=validateH1ClockReview(config),w={...W,npc:{actor_id:'N'}},h=binding.open(w);
 const injured=(kind,actor='P',loss=1)=>binding.domainStage.advance(w,h,{end_ms:1000,eligible:config.eligible,damage:[{event_id:'H1-1-0',actor_id:actor,at_ms:1000,hp_loss:loss,injury_kind:kind}]}).state;
 const w1={...w,revision:1,now_ms:1000},arm=injured('fixture-arm-bruise'),leg=injured('fixture-leg-bruise'),npc=injured('fixture-arm-bruise','N'),zero=injured(null,'P',10);
 const restored=binding.advance(w1,arm,181000).state,w2={...w1,revision:2,now_ms:181000};
 for(const row of drillRows){
  assert.equal(binding.allows(w,h,row),true);
  assert.equal(binding.allows(w1,arm,row),false);
  assert.equal(binding.allows(w1,leg,row),true);
  assert.equal(binding.allows(w1,npc,row),true);
  assert.equal(binding.allows(w2,restored,row),true);
  assert.equal(binding.allows(w1,zero,row),false);
 }
 for(const row of ['WAIT','WAIT_MINUTE','REST_HOME','TRAVEL'])assert.equal(binding.allows(w1,arm,row),true);
 assert.equal(binding.allows(w1,zero,'TRAVEL'),false);
 for(const row of ['WAIT','WAIT_MINUTE','REST_HOME'])assert.equal(binding.allows(w1,zero,row),true);
});
