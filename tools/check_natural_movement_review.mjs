import test from 'node:test';
import assert from 'node:assert/strict';
import {NATURAL_ATTRIBUTE_IDS,validNaturalBalancePolicy,openNaturalBalance,naturalWalkingRate,projectNaturalBalance,validNaturalBalanceStatus} from './b2_training.mjs';
import {clockWalkSliceMs,stageLocalTravelInterval} from './local_travel_interval.mjs';
const initial=Object.fromEntries(NATURAL_ATTRIBUTE_IDS.map(id=>[id,8]));
const rates=Array.from({length:21},(_,i)=>i===0?0:600+i*50);
const policy=speed=>({version:3,policy_id:'NATURAL-MOVEMENT-REVIEW',initial_value:8,sessions_per_point:2,initial_values:{...initial,movement_speed:speed},walking_rates_mm_per_s:[...rates]});
const w={world_id:'M1A-FIX',epoch_id:'E-WALK',revision:0,now_ms:1000,player:{actor_id:'FIX-P'}};
test('explicit versioned walking policy, legacy unchanged, zero mobility and scope',()=>{
 for(const [v,rate] of [[0,0],[4,800],[8,1000],[16,1400],[20,1600]]){const s=openNaturalBalance(w,policy(v));assert.equal(naturalWalkingRate(s),rate);const p=projectNaturalBalance(s);assert.equal(p.version,2);assert.equal(p.values.movement_speed,v);assert.equal(validNaturalBalanceStatus(p,{world_id:w.world_id,epoch_id:w.epoch_id,actor_id:w.player.actor_id,actor_visible_revision:0}),true);}
 assert.equal(naturalWalkingRate(undefined),1000);
 const old={version:2,policy_id:'NATURAL-SHEET-REVIEW',initial_value:8,sessions_per_point:2,initial_values:{...initial,movement_speed:16}};
 assert.equal(naturalWalkingRate(openNaturalBalance(w,old)),1000);
 assert.equal(naturalWalkingRate(openNaturalBalance(w,{version:1,policy_id:'BALANCE-VERTICAL-REVIEW',initial_value:8,sessions_per_point:2})),1000);
 for(const p of [{...policy(8),walking_rates_mm_per_s:[0,1]},{...policy(8),walking_rates_mm_per_s:rates.map((x,i)=>i===0?1:x)},{...policy(8),walking_rates_mm_per_s:rates.map((x,i)=>i===2?1:x)},{...policy(8),walking_rates_mm_per_s:rates.map((x,i)=>i===20?3001:x)},policy(21)])assert.equal(validNaturalBalancePolicy(p),false);
 const sparse=policy(8);delete sparse.walking_rates_mm_per_s[8];sparse.walking_rates_mm_per_s.extra=1000;assert.equal(validNaturalBalancePolicy(sparse),false);
 const input=policy(8),s=openNaturalBalance(w,input);input.walking_rates_mm_per_s[8]=999;input.initial_values.movement_speed=20;assert.equal(naturalWalkingRate(s),1000);
});
test('same travel reducer: actual distance, exact arrival with fractional carry, no motion at zero',()=>{
 const route={id:'R',from:'A',to:'B',distance_m:6,modes:['walk']},graph={route:id=>id==='R'?route:null};
 const transit={calendar_version:'gregorian-ms-v1',route_id:'R',from:'A',to:'B',mode:'walk',started_ms:1000,last_ms:1000,progress_mm:0,carry:0,paused:false};
 function leg(rate){let t={...transit},now=1000,steps=0,first=null;while(t){const dur=clockWalkSliceMs(6000-t.progress_mm,t.carry,rate);const moved=stageLocalTravelInterval(graph,t,{calendar_version:t.calendar_version,start_ms:now,end_ms:now+dur,rate_mm_per_s:rate,can_traverse:true,resume:t.paused,interrupt_at_end:true});if(first===null)first=moved.advanced_mm;now+=dur;t=moved.transit;steps++;if(steps>30)throw Error('nonterminating travel');}return {elapsed:now-1000,steps,first};}
 assert.deepEqual(leg(800),{elapsed:7500,steps:3,first:2400});
 assert.deepEqual(leg(1000),{elapsed:6000,steps:2,first:3000});
 assert.deepEqual(leg(1400),{elapsed:4286,steps:2,first:4200});
 assert.equal(leg(877).elapsed,Math.ceil(6000000/877));
 assert.equal(clockWalkSliceMs(1,999,877),1);
 for(const args of [[6000,0,0],[0,0,1000],[1,1000,1000],[1,0,3001]])assert.throws(()=>clockWalkSliceMs(...args));
});
