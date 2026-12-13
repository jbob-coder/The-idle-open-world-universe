import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileLocalRouteDesign} from './local_route_design.mjs';
import {stageLocalTravelInterval} from './local_travel_interval.mjs';
import {clinicApproachLeg,clinicApproachSliceMs,verifyClinicApproachGraph} from './clinic_approach_review.mjs';
import {NATURAL_ATTRIBUTE_IDS,openNaturalBalance,advanceNaturalBalance,projectNaturalBalance,naturalWalkingRate} from './b2_training.mjs';
const graph=compileLocalRouteDesign(JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8')));
test('V7 clinic round trip: actual authored routes and travel effects feed the same conditioning reducer',()=>{
 verifyClinicApproachGraph(graph);
 for(const speed of [4,8,16]){
  const initial_values=Object.fromEntries(NATURAL_ATTRIBUTE_IDS.map(id=>[id,8]));initial_values.endurance=7;initial_values.movement_speed=speed;
  const policy={version:7,policy_id:'NATURAL-WALK-CONDITIONING-REVIEW',initial_value:8,sessions_per_point:2,initial_values,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:600+i*50),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500)),endurance_conditioning_ms_per_point:120000};
  let s=openNaturalBalance({world_id:'M1A-FIX',epoch_id:'E-CLINIC-COND',revision:0,now_ms:1000,player:{actor_id:'FIX-P'}},policy),loc='LOC-0004',distance=0,elapsed=0,arrivals=[];
  const rate=naturalWalkingRate(s);
  const receipt=(row,ms,effects,outcome,activity)=>({world_id:s.world_id,epoch_id:s.epoch_id,actor_id:s.actor_id,source_row_id:row,source_choice_id:row+'-'+s.revision,start_ms:s.through_ms,end_ms:s.through_ms+ms,outcome,own_effects:effects,visible_counterparty_response:null,observed_facts:[],activity_view:activity,resulting_public_head:{actor_visible_revision:s.revision+1}});
  for(const row of ['TRAVEL','TRAVEL','TRAVEL','RETURN','RETURN','RETURN']){
   const [id,to]=clinicApproachLeg(loc,row),route=graph.route(id);
   let t={calendar_version:'gregorian-ms-v1',route_id:id,from:loc,to,mode:'walk',started_ms:s.through_ms,last_ms:s.through_ms,progress_mm:0,carry:0,paused:false},action=row;
   while(t){
    const ms=clinicApproachSliceMs(route.distance_m*1000-t.progress_mm,t.carry,rate,policy.version);
    const moved=stageLocalTravelInterval(graph,t,{calendar_version:t.calendar_version,start_ms:s.through_ms,end_ms:s.through_ms+ms,rate_mm_per_s:rate,can_traverse:true,resume:t.paused,interrupt_at_end:true});
    assert.ok(ms>0&&ms<=3000);assert.ok(moved.advanced_mm>0);
    const remaining=moved.transit?route.distance_m*1000-moved.transit.progress_mm:0;
    const effects=moved.transit?[{kind:'travel_progress',traversed_mm:moved.advanced_mm,remaining_mm:remaining}]:[{kind:'arrival',location_label:graph.location(to).name}];
    const prev=s;
    s=advanceNaturalBalance(s,receipt(action,ms,effects,moved.transit?'interrupted':'completed',moved.transit?{remaining_mm:remaining}:null));
    distance+=moved.advanced_mm;elapsed+=ms;
    const expected=Math.min(20,7+Math.floor(elapsed/120000));
    assert.equal(s.endurance_value,expected);assert.equal(s.endurance_toward_next_ms,expected===20?0:elapsed%120000);
    assert.equal(prev.through_ms+ms,s.through_ms);
    t=moved.transit;action='RESUME';
    if(!t){assert.equal(moved.location_id,to);loc=to;arrivals.push(loc);}
   }
   const before=s.endurance_value,carry=s.endurance_toward_next_ms;
   s=advanceNaturalBalance(s,receipt('WAIT',5000,[],'completed',null));assert.equal(s.endurance_value,before);assert.equal(s.endurance_toward_next_ms,carry);
   s=JSON.parse(JSON.stringify(s));assert.equal(projectNaturalBalance(s).values.endurance,before);
  }
  assert.equal(loc,'LOC-0004');assert.equal(distance,760000);
  assert.deepEqual(arrivals,['LOC-0005','LOC-0006','LOC-0009','LOC-0006','LOC-0005','LOC-0004']);
  assert.equal(elapsed,2*[100,200,80].reduce((sum,m)=>sum+Math.ceil(m*1000000/rate),0));
  assert.equal(s.through_ms-1000,elapsed+30000);
  const expected=Math.min(20,7+Math.floor(elapsed/120000));
  assert.deepEqual(projectNaturalBalance(s).values,{...initial_values,endurance:expected});
  assert.throws(()=>advanceNaturalBalance(s,receipt('TRAVEL',30000,[{kind:'travel_progress',traversed_mm:rate*30,remaining_mm:70000}],'interrupted',{remaining_mm:70000})));
 }
});
