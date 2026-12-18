import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NATURAL_ATTRIBUTE_IDS,validNaturalBalancePolicy,openNaturalBalance,advanceNaturalBalance,naturalWalkingRate,controlledStrikeRequirement} from './b2_training.mjs';
import {createH1HealthReview} from './h1_health_review.mjs';
import {createM3EncounterReview,validTacticalEffect} from './m3_encounter_review.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const H=createH1HealthReview(read('../data/health/h1_synthetic_policy.review.json')),definition=read('../data/combat/m3_tactical_fixture.review.json');
const people=[{actor_id:'FIX-P',current_hp:10,max_hp:10,initialization_id:'INIT-P'},{actor_id:'FIX-W',current_hp:10,max_hp:10,initialization_id:'INIT-W'}],eligible=people.map(s=>({actor_id:s.actor_id,allowed:true}));
const values=Object.fromEntries(NATURAL_ATTRIBUTE_IDS.map(id=>[id,8]));
const policy=(balance=7,agility=7)=>({version:4,policy_id:'NATURAL-TACTICAL-REVIEW',initial_value:balance,sessions_per_point:2,initial_values:{...values,balance,agility},walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:600+i*50),controlled_strike_min:{quick_agility:8,heavy_balance:8}});
const w={world_id:'M1A-FIX',epoch_id:'M3-TACTICAL-A',revision:0,now_ms:86400000,player:{actor_id:'FIX-P',location_id:'LOC-0003',transit:null}};
const receipt=(s,row,ms=5000)=>({world_id:s.world_id,epoch_id:s.epoch_id,actor_id:s.actor_id,source_row_id:row,source_choice_id:row+'-'+s.revision,start_ms:s.through_ms,end_ms:s.through_ms+ms,outcome:'completed',own_effects:[],visible_counterparty_response:null,observed_facts:[],activity_view:null,resulting_public_head:{actor_visible_revision:s.revision+1}});
function scenario(p,train=false){
 const M=createM3EncounterReview(definition,H),x={world:{...w},encounter:M.open(w),health:H.open(w,people)};
 if(p)x.world.natural_balance=openNaturalBalance(w,p);
 const availability=()=>({world_id:x.world.world_id,epoch_id:x.world.epoch_id,revision:x.world.revision,actor_id:'FIX-P',partner_id:'FIX-W',location_id:'LOC-0003',present:true,consented:true,contact_available:true});
 const choices=()=>M.choices(x.world,x.encounter,x.health,availability());
 const act=(row,ms=5000)=>{const prior=x.world,before=JSON.stringify(x),end=prior.now_ms+ms;
  const out=M.advance(prior,x.encounter,x.health,{row_id:row,end_ms:end,availability:availability(),eligible});assert.equal(JSON.stringify(x),before);
  x.world={...prior,revision:prior.revision+1,now_ms:end,...(prior.natural_balance?{natural_balance:advanceNaturalBalance(prior.natural_balance,receipt(prior.natural_balance,row,ms))}:{})};x.encounter=out.encounter;x.health=out.health;return out;};
 if(train){for(const row of ['TRAIN_BALANCE','TRAIN_BALANCE','TRAIN_BALANCE','TRAIN_CONTROL','WAIT_MINUTE','TRAIN_CONTROL'])act(row,60000);}
 return {choices,act,state:()=>x};
}
const ENTER='M3_TACTICAL_ENTER',STRIKE='M3_TACTICAL_STRIKE',GUARD='M3_TACTICAL_GUARD',WITHDRAW='M3_TACTICAL_WITHDRAW';
const offered=s=>s.choices().some(c=>c.row_id===STRIKE);
test('explicit tactical calibration, scope, version and detached policy',()=>{
 const p=policy();assert.equal(validNaturalBalancePolicy(p),true);
 for(const bad of [{...p,controlled_strike_min:{quick_agility:21,heavy_balance:8}},{...p,controlled_strike_min:{quick_agility:8,heavy_balance:-1}},{...p,controlled_strike_min:{quick_agility:8,heavy_balance:8,extra:1}},{...p,controlled_strike_min:null}])assert.equal(validNaturalBalancePolicy(bad),false);
 const s=openNaturalBalance(w,p),world={...w,natural_balance:s};assert.deepEqual(controlledStrikeRequirement(world,'light'),{attribute:'Agility',minimum:8});assert.deepEqual(controlledStrikeRequirement(world,'heavy'),{attribute:'Balance',minimum:8});assert.equal(controlledStrikeRequirement(world,'opening'),null);
 assert.equal(naturalWalkingRate(s),1000);p.controlled_strike_min.heavy_balance=0;assert.equal(s.policy.controlled_strike_min.heavy_balance,8);
 for(const patch of [{revision:1},{now_ms:w.now_ms+1},{epoch_id:'OTHER'},{player:{actor_id:'OTHER'}}])assert.throws(()=>controlledStrikeRequirement({...world,...patch},'heavy'));
});
test('actual H1/M3 choices consume Agility and trained Balance; guard and withdrawal remain',()=>{
 const low=scenario(policy()),trained=scenario(policy(),true),agile=scenario(policy(7,8)),old=scenario(null);
 for(const s of [low,trained,agile,old])s.act(ENTER);
 assert.equal(offered(low),false);assert.equal(offered(trained),false);assert.equal(offered(agile),true);assert.equal(offered(old),true);
 assert.ok(low.choices().find(c=>c.row_id===GUARD).label.includes('Agility 8'));assert.throws(()=>low.act(STRIKE));assert.ok(low.choices().some(c=>c.row_id===WITHDRAW));
 low.act(GUARD);trained.act(GUARD);agile.act(STRIKE);old.act(GUARD);
 assert.equal(offered(low),false);assert.equal(offered(trained),true);assert.equal(offered(agile),false);assert.equal(offered(old),true);
 assert.equal(trained.state().world.natural_balance.value,8);assert.throws(()=>low.act(STRIKE));
 const hit=trained.act(STRIKE);assert.equal(hit.outcome.own_hp_lost,3);assert.equal(hit.outcome.own_injury_added,true);assert.equal(validTacticalEffect(hit.outcome),true);
 low.act(GUARD);assert.equal(offered(low),true);assert.equal(low.act(STRIKE).outcome.ending,'completed');assert.equal(trained.act(WITHDRAW).outcome.ending,'withdrawn');
});
