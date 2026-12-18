import test from 'node:test';
import assert from 'node:assert/strict';
import {NATURAL_ATTRIBUTE_IDS,AGILITY_PRACTICE_ROW,AGILITY_PRACTICE_VERSION,STRENGTH_PRACTICE_ROW,STRENGTH_PRACTICE_VERSION,validNaturalBalancePolicy,openNaturalBalance,advanceNaturalBalance,projectNaturalBalance,canPracticeAgility,canPracticeStrength,controlledStrikeRequirement,naturalRecoveryPeriod,naturalWalkingRate} from './b2_training.mjs';
const values=Object.fromEntries(NATURAL_ATTRIBUTE_IDS.map(id=>[id,1]));
const policy={version:9,policy_id:'NATURAL-AGILITY-PRACTICE-REVIEW',initial_value:1,sessions_per_point:2,initial_values:values,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:600+i*50),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500)),endurance_conditioning_ms_per_point:600000,strength_sessions_per_point:2,agility_sessions_per_point:2};
const player={actor_id:'FIX-P',location_id:'LOC-0001',transit:null},w={world_id:'M1A-FIX',epoch_id:'AGILITY-TEST',player,revision:0,now_ms:0};
const view=s=>projectNaturalBalance(s).values;
const world=s=>({...w,revision:s.revision,now_ms:s.through_ms,natural_balance:s});
function receipt(s,row=AGILITY_PRACTICE_ROW,patch={}){return {world_id:s.world_id,epoch_id:s.epoch_id,actor_id:s.actor_id,source_choice_id:row+'-'+s.revision,source_row_id:row,content_version:row===AGILITY_PRACTICE_ROW?AGILITY_PRACTICE_VERSION:row===STRENGTH_PRACTICE_ROW?STRENGTH_PRACTICE_VERSION:'m1a-demo-v1',start_ms:s.through_ms,end_ms:s.through_ms+60000,outcome:'completed',own_effects:[],visible_counterparty_response:null,observed_facts:[],activity_view:null,resulting_public_head:{actor_visible_revision:s.revision+1},...patch};}
test('all-one V9: independent Agility grows and existing tactical gate reads current value',()=>{
 assert.equal(validNaturalBalancePolicy(policy),true);
 for(const n of [0,1,121,2.5,null])assert.equal(validNaturalBalancePolicy({...policy,agility_sessions_per_point:n}),false);
 let s=openNaturalBalance(w,policy);assert.deepEqual(view(s),values);
 assert.equal(canPracticeAgility(player,true,s,0),true);
 assert.equal(canPracticeAgility({...player,location_id:'LOC-0003'},true,s,0),false);
 assert.equal(canPracticeAgility({...player,transit:{}},true,s,0),false);
 assert.equal(canPracticeAgility(player,false,s,0),false);
 assert.deepEqual(controlledStrikeRequirement(world(s),'light'),{attribute:'Agility',minimum:8});
 assert.throws(()=>advanceNaturalBalance(s,receipt(s,AGILITY_PRACTICE_ROW,{outcome:'refused'})));
 assert.throws(()=>advanceNaturalBalance(s,receipt(s,AGILITY_PRACTICE_ROW,{content_version:'m1a-demo-v1'})));
 assert.throws(()=>advanceNaturalBalance(s,receipt(s,AGILITY_PRACTICE_ROW,{epoch_id:'OTHER'})));
 const before=JSON.stringify(s),first=receipt(s);s=advanceNaturalBalance(s,first);
 assert.equal(view(s).agility,1);assert.equal(s.agility_toward_next,1);
 assert.equal(canPracticeAgility(player,true,s,s.through_ms),false);assert.throws(()=>advanceNaturalBalance(s,receipt(s)));assert.throws(()=>advanceNaturalBalance(s,first));
 assert.equal(JSON.stringify(openNaturalBalance(w,policy)),before);
 s=advanceNaturalBalance(s,receipt(s,STRENGTH_PRACTICE_ROW));assert.equal(s.strength_toward_next,1);
 s=advanceNaturalBalance(s,receipt(s));assert.deepEqual(view(s),{...values,agility:2});
 for(let i=0;i<12;i++){s=advanceNaturalBalance(s,receipt(s,'WAIT_MINUTE'));s=advanceNaturalBalance(s,receipt(s));}
 assert.equal(view(s).agility,8);assert.equal(controlledStrikeRequirement(world(s),'light'),null);assert.deepEqual(controlledStrikeRequirement(world(s),'heavy'),{attribute:'Balance',minimum:8});
 assert.equal(naturalWalkingRate(s),650);assert.equal(naturalRecoveryPeriod(world(s),1,true),112500);
 assert.deepEqual(projectNaturalBalance(JSON.parse(JSON.stringify(s))),projectNaturalBalance(s));
 assert.throws(()=>projectNaturalBalance({...s,agility_value:21}));
});
test('V8 old schema, no Agility action, independent strength, V9 cap and walking',()=>{
 const {agility_sessions_per_point,...rest}=policy,v8={...rest,version:8,policy_id:'NATURAL-STRENGTH-PRACTICE-REVIEW'};
 const s=openNaturalBalance(w,v8);assert.equal(Object.hasOwn(s,'agility_value'),false);assert.equal(canPracticeAgility(player,true,s,0),false);assert.throws(()=>advanceNaturalBalance(s,receipt(s)));
 let cap=openNaturalBalance(w,{...policy,initial_values:{...values,agility:19}});cap=advanceNaturalBalance(cap,receipt(cap));cap=advanceNaturalBalance(cap,receipt(cap,'WAIT_MINUTE'));cap=advanceNaturalBalance(cap,receipt(cap));assert.equal(view(cap).agility,20);assert.equal(cap.agility_toward_next,0);assert.equal(canPracticeAgility(player,true,cap,cap.through_ms),false);
 let n=openNaturalBalance(w,policy);assert.equal(canPracticeStrength(player,true,n,0),true);
 n=advanceNaturalBalance(n,receipt(n,'TRAVEL',{end_ms:30000,outcome:'interrupted',own_effects:[{kind:'travel_progress',traversed_mm:19500,remaining_mm:80500}],activity_view:{remaining_mm:80500}}),{route_id:'RTE-0004',duration_ms:30000});assert.equal(n.endurance_toward_next_ms,30000);assert.equal(n.agility_toward_next,0);
});
