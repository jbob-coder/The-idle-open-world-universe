import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NATURAL_ATTRIBUTE_IDS,validNaturalBalancePolicy,openNaturalBalance,advanceNaturalBalance,naturalRecoveryPeriod,naturalWalkingRate,controlledStrikeRequirement} from './b2_training.mjs';
import {createH1HealthReview} from './h1_health_review.mjs';
const H=createH1HealthReview(JSON.parse(readFileSync(new URL('../data/health/h1_synthetic_policy.review.json',import.meta.url),'utf8')));
const initial=Object.fromEntries(NATURAL_ATTRIBUTE_IDS.map(id=>[id,8]));
const rates=Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500));
const policy=recovery=>({version:5,policy_id:'NATURAL-RECOVERY-REVIEW',initial_value:8,sessions_per_point:2,initial_values:{...initial,recovery},walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:600+i*50),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:[...rates]});
const world={world_id:'M1A-FIX',epoch_id:'E-RECOVERY',revision:0,now_ms:86400000,player:{actor_id:'FIX-P'}};
function setup(p,playerHp=5){
 let w={...world};if(p)w.natural_balance=openNaturalBalance(w,p);
 let s=H.open(w,[{actor_id:'FIX-P',current_hp:playerHp,max_hp:10,initialization_id:'P'},{actor_id:'FIX-W',current_hp:5,max_hp:10,initialization_id:'W'}]);
 function advance(ms,allowed=true,damage=[]){
  const end=w.now_ms+ms, before=JSON.stringify({w,s});
  const out=H.advance(w,s,{end_ms:end,eligible:[{actor_id:'FIX-P',allowed},{actor_id:'FIX-W',allowed:true}],damage});
  assert.equal(JSON.stringify({w,s}),before);
  const n=w.natural_balance?advanceNaturalBalance(w.natural_balance,{world_id:w.world_id,epoch_id:w.epoch_id,actor_id:w.player.actor_id,source_row_id:'WAIT',source_choice_id:'WAIT-'+w.revision,start_ms:w.now_ms,end_ms:end,resulting_public_head:{actor_visible_revision:w.revision+1}}):null;
  // H1/M3 may inspect the staged health before natural state has advanced.
  const next={...w,revision:w.revision+1,now_ms:end};
  assert.equal(H.ownHealth(next,out.state).health.current,out.state.actors[0].current_hp);
  w={...next,...(n?{natural_balance:n}:{})};s=out.state;return out;
 }
 return {advance,state:()=>({w,s}),hp:()=>s.actors.map(a=>a.current_hp),carry:()=>s.actors[0].carry_ms};
}
test('V5 recovery calibration is dense, monotone, detached; prior policy and tactical/movement unchanged',()=>{
 const p=policy(8);assert.equal(validNaturalBalancePolicy(p),true);
 for(const arr of [[0],Array(21).fill(1),[...rates.slice(0,20),90000000],[...rates.slice(0,20),16000],Object.assign([...rates.slice(0,20)],{length:21})])assert.equal(validNaturalBalancePolicy({...p,hp_recovery_periods_ms:arr}),false);
 const s=openNaturalBalance(world,p),w={...world,natural_balance:s};p.hp_recovery_periods_ms[8]=1;
 assert.equal(naturalRecoveryPeriod(w,60000,true),60000);assert.equal(naturalWalkingRate(s),1000);assert.equal(controlledStrikeRequirement(w,'heavy'),null);
 assert.throws(()=>naturalRecoveryPeriod({...w,epoch_id:'OTHER'},60000));assert.throws(()=>naturalRecoveryPeriod({...w,revision:1},60000,true));
 const {hp_recovery_periods_ms,...v4}=policy(8);v4.version=4;v4.policy_id='NATURAL-TACTICAL-REVIEW';
 assert.equal(validNaturalBalancePolicy(v4),true);assert.equal(naturalRecoveryPeriod({...world,natural_balance:openNaturalBalance(world,v4)},12345,true),12345);
});
test('actual H1 player HP recovery varies by stat, preserves NPC rate, carry, eligibility, cap and zero HP',()=>{
 const low=setup(policy(4)),normal=setup(policy(8)),high=setup(policy(16)),none=setup(policy(0)),legacy=setup(null);
 for(const x of [low,normal,high,none,legacy])x.advance(60000);
 assert.deepEqual(low.hp(),[5,6]);assert.equal(low.carry(),60000);
 assert.deepEqual(normal.hp(),[6,6]);assert.deepEqual(high.hp(),[9,6]);assert.deepEqual(none.hp(),[5,6]);assert.equal(none.carry(),0);assert.deepEqual(legacy.hp(),[6,6]);
 low.advance(60000,false);assert.deepEqual(low.hp(),[5,7]);assert.equal(low.carry(),60000);
 low.advance(30000);assert.deepEqual(low.hp(),[6,7]);assert.equal(low.carry(),0);
 high.advance(60000);assert.deepEqual(high.hp(),[10,7]);assert.equal(high.carry(),0);
 const zero=setup(policy(16),0);zero.advance(300000);assert.deepEqual(zero.hp(),[0,10]);assert.equal(zero.carry(),0);
 const injured=setup(policy(0));const now=injured.state().w.now_ms;
 injured.advance(60000,true,[{event_id:'H1-1-0',actor_id:'FIX-P',at_ms:now,hp_loss:1,injury_kind:'fixture-leg-bruise'}]);assert.equal(injured.hp()[0],4);
 injured.advance(60000);assert.notEqual(injured.state().s.actors[0].injuries[0].resolved_ms,null);assert.equal(injured.hp()[0],4);
});
