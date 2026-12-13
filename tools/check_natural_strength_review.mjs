import test from 'node:test';
import assert from 'node:assert/strict';
import {NATURAL_ATTRIBUTE_IDS,STRENGTH_PRACTICE_ROW,STRENGTH_PRACTICE_VERSION,validNaturalBalancePolicy,openNaturalBalance,advanceNaturalBalance,projectNaturalBalance,canPracticeStrength,controlledStrikeRequirement,naturalRecoveryPeriod,naturalWalkingRate} from './b2_training.mjs';
const values=Object.fromEntries(NATURAL_ATTRIBUTE_IDS.map(id=>[id,8]));values.strength=7;
const policy={version:8,policy_id:'NATURAL-STRENGTH-PRACTICE-REVIEW',initial_value:8,sessions_per_point:2,initial_values:values,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:600+i*50),controlled_strike_min:{quick_agility:9,heavy_balance:9},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500)),endurance_conditioning_ms_per_point:60000,strength_sessions_per_point:2};
const player={actor_id:'FIX-P',location_id:'LOC-0001',transit:null};
const w={world_id:'M1A-FIX',epoch_id:'STRENGTH-TEST',player,revision:0,now_ms:0};
const view=s=>projectNaturalBalance(s).values;
function receipt(s,row=STRENGTH_PRACTICE_ROW,patch={}){return {world_id:s.world_id,epoch_id:s.epoch_id,actor_id:s.actor_id,source_choice_id:row+'-'+s.revision,source_row_id:row,content_version:row===STRENGTH_PRACTICE_ROW?STRENGTH_PRACTICE_VERSION:'m1a-demo-v1',start_ms:s.through_ms,end_ms:s.through_ms+60000,outcome:'completed',own_effects:[],visible_counterparty_response:null,observed_facts:[],activity_view:null,resulting_public_head:{actor_visible_revision:s.revision+1},...patch};}
test('V8 scoped strength progression: spacing, cap, and independent other stats',()=>{
 assert.equal(validNaturalBalancePolicy(policy),true);
 for(const n of [0,1,121,2.5,null])assert.equal(validNaturalBalancePolicy({...policy,strength_sessions_per_point:n}),false);
 let s=openNaturalBalance(w,policy);assert.deepEqual(view(s),values);assert.equal(canPracticeStrength(player,true,s,0),true);
 assert.equal(canPracticeStrength({...player,location_id:'LOC-0003'},true,s,0),false);assert.equal(canPracticeStrength(player,false,s,0),false);
 assert.throws(()=>advanceNaturalBalance(s,receipt(s,STRENGTH_PRACTICE_ROW,{outcome:'refused'})));
 assert.throws(()=>advanceNaturalBalance(s,receipt(s,STRENGTH_PRACTICE_ROW,{content_version:'m1a-demo-v1'})));
 s=advanceNaturalBalance(s,receipt(s));assert.equal(view(s).strength,7);assert.equal(s.strength_toward_next,1);
 assert.equal(canPracticeStrength(player,true,s,s.through_ms),false);assert.throws(()=>advanceNaturalBalance(s,receipt(s)));
 s=advanceNaturalBalance(s,receipt(s,'WAIT_MINUTE'));assert.equal(s.strength_toward_next,1);
 s=advanceNaturalBalance(s,receipt(s));assert.deepEqual(view(s),{...values,strength:8});assert.equal(s.strength_toward_next,0);
 assert.equal(naturalWalkingRate(s),1000);assert.equal(naturalRecoveryPeriod({...w,revision:s.revision,now_ms:s.through_ms,natural_balance:s},1,true),60000);
 assert.deepEqual(controlledStrikeRequirement({...w,revision:s.revision,now_ms:s.through_ms,natural_balance:s},'light'),{attribute:'Agility',minimum:9});
 let cap=openNaturalBalance(w,{...policy,initial_values:{...values,strength:19}});cap=advanceNaturalBalance(cap,receipt(cap));cap=advanceNaturalBalance(cap,receipt(cap,'WAIT_MINUTE'));cap=advanceNaturalBalance(cap,receipt(cap));assert.equal(view(cap).strength,20);assert.equal(cap.strength_toward_next,0);assert.equal(canPracticeStrength(player,true,cap,cap.through_ms),false);
});
test('V7 state remains exact and new receipt is not admitted',()=>{
 const {strength_sessions_per_point,...rest}=policy;const v7={...rest,version:7,policy_id:'NATURAL-WALK-CONDITIONING-REVIEW'};
 const s=openNaturalBalance(w,v7);assert.equal(Object.hasOwn(s,'strength_value'),false);assert.equal(canPracticeStrength(player,true,s,0),false);assert.throws(()=>advanceNaturalBalance(s,receipt(s)));
 const n=advanceNaturalBalance(s,receipt(s,'WAIT_MINUTE'));assert.deepEqual(view(n),values);
 let v8=openNaturalBalance(w,policy);v8=advanceNaturalBalance(v8,receipt(v8,'TRAVEL',{end_ms:3000,outcome:'interrupted',own_effects:[{kind:'travel_progress',traversed_mm:3000,remaining_mm:3000}],activity_view:{remaining_mm:3000}}));assert.equal(v8.endurance_toward_next_ms,3000);assert.equal(v8.strength_toward_next,0);
});
