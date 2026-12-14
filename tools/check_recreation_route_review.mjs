import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileLocalRouteDesign} from './local_route_design.mjs';
import {stageLocalTravelInterval,clockWalkSliceMs} from './local_travel_interval.mjs';
import {clinicApproachLeg,clinicApproachSliceMs,isClinicApproachRoute} from './clinic_approach_review.mjs';
import {recreationRoute,recreationLocation,recreationOut,recreationBack,recreationLeg,verifyRecreationGraph,validRecreationReceipt,recreationVersion} from './recreation_route_review.mjs';
import {openNaturalBalance,advanceNaturalBalance,projectNaturalBalance,canPracticeAgility,naturalWalkingRate} from './b2_training.mjs';
import {backgroundReviewFixture} from '../mobile/background_natural_review_fixture.mjs';
import {clockContentVersion} from './b2_m2_receipt_contract.mjs';
import {projectB2Exploration} from './b2_chronicle.mjs';
import {projectB2DailyActivity} from './b2_daily_activity_candidate.mjs';
const raw=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8')),graph=compileLocalRouteDesign(raw);
const scope={world_id:'M1A-FIX',epoch_id:'E-RECREATION',actor_id:'FIX-P'};
function policy(){const p=backgroundReviewFixture().base_policy;return {...p,version:9,policy_id:'NATURAL-AGILITY-PRACTICE-REVIEW',initial_value:1,initial_values:Object.fromEntries(Object.keys(p.initial_values).map(id=>[id,1])),agility_sessions_per_point:2};}
test('authored branch geography, direction, exact time, and map plus outdoor growth',()=>{
 verifyRecreationGraph(graph);assert.deepEqual(recreationLeg('LOC-0005',recreationOut),[recreationRoute,recreationLocation]);assert.deepEqual(recreationLeg(recreationLocation,recreationBack),[recreationRoute,'LOC-0005']);assert.equal(recreationLeg('LOC-0006',recreationOut),null);assert.equal(recreationLeg(recreationLocation,'TRAVEL'),null);
 const bad=JSON.parse(JSON.stringify(raw));bad.routes.find(r=>r.id===recreationRoute).distance_m++;assert.throws(()=>verifyRecreationGraph(compileLocalRouteDesign(bad)));
 let now=100000,rev=0,location='LOC-0001',segments=[],natural=openNaturalBalance({...scope,player:{actor_id:scope.actor_id},revision:0,now_ms:now},policy());const rate=naturalWalkingRate(natural);
 assert.equal(rate,650);assert.ok(Object.values(projectNaturalBalance(natural).values).every(v=>v===1));
 const append=(row,duration,effect=null,outcome='completed',context=null,activity=null)=>{
  const r={...scope,source_row_id:row,source_choice_id:row+'-'+rev,receipt_id:'R-'+rev,command_id:'C-'+rev,start_ms:now,end_ms:now+duration,content_version:clockContentVersion(row),outcome,own_effects:effect?[effect]:[],observed_facts:[],visible_counterparty_response:null,activity_view:activity,resulting_public_head:{actor_visible_revision:rev+1},visible_event_ids:['FIX-PLAYER-'+(rev+1)]};
  natural=advanceNaturalBalance(natural,r,context);segments.push({receipt_bytes:JSON.stringify(r)});now+=duration;rev++;return r;
 };
 const view=()=>({...scope,revision:rev,actor_visible_revision:rev,now_ms:now,location:{anchor_id:location,label:graph.location(location).name},choices:[]});
 const leg=(id,to,row)=>{
  const start=now;let t={calendar_version:'gregorian-ms-v1',route_id:id,from:location,to,mode:'walk',started_ms:now,last_ms:now,progress_mm:0,carry:0,paused:false},steps=0;
  while(t){
   const remaining=graph.route(id).distance_m*1000-t.progress_mm,batched=isClinicApproachRoute(id)||id===recreationRoute,duration=batched?clinicApproachSliceMs(remaining,t.carry,rate,9,true):clockWalkSliceMs(remaining,t.carry,rate);
   const result=stageLocalTravelInterval(graph,t,{calendar_version:'gregorian-ms-v1',start_ms:now,end_ms:now+duration,rate_mm_per_s:rate,can_traverse:true,resume:t.paused,interrupt_at_end:true});
   const rest=result.transit?graph.route(id).distance_m*1000-result.transit.progress_mm:null;
   const r=append(steps?'RESUME':row,duration,result.transit?{kind:'travel_progress',traversed_mm:result.advanced_mm,remaining_mm:rest}:{kind:'arrival',location_label:graph.location(to).name},result.transit?'interrupted':'completed',batched?{route_id:id,duration_ms:duration}:null,result.transit?{remaining_mm:rest}:null);
   if(!steps&&id===recreationRoute){assert.ok(validRecreationReceipt(r));assert.equal(r.content_version,recreationVersion);assert.equal(validRecreationReceipt({...r,own_effects:[{...r.own_effects[0],remaining_mm:rest+1}]}),false);}
   t=result.transit;steps++;
  }
  location=to;return {duration:now-start,steps};
 };
 for(const [route,to] of [['RTE-0001','LOC-0002'],['RTE-0002','LOC-0003'],['RTE-0003','LOC-0004'],['RTE-0004','LOC-0005']])leg(route,to,'TRAVEL');
 const before=projectB2Exploration(view(),segments,scope.epoch_id);assert.ok(before);assert.equal(before.map.locations.some(x=>x.id===recreationLocation),false);
 const outward=leg(recreationRoute,recreationLocation,recreationOut);assert.equal(outward.duration,246154);assert.equal(outward.steps,9);
 const at=projectB2Exploration(view(),segments,scope.epoch_id);assert.ok(at);assert.equal(at.map.current,'Community recreation area');assert.deepEqual(at.map.routes.find(x=>x.id===recreationRoute),{id:recreationRoute,from:'LOC-0005',to:recreationLocation});
 const player={actor_id:'FIX-P',location_id:location,transit:null};assert.equal(canPracticeAgility(player,true,natural,now),false);assert.ok(canPracticeAgility(player,true,natural,now,true));
 append('TRAIN_AGILITY',60000);assert.equal(canPracticeAgility(player,true,natural,now,true),false);
 for(let i=0;i<12;i++)append('WAIT',5000);
 append('TRAIN_AGILITY',60000);assert.equal(projectNaturalBalance(natural).values.agility,2);
 assert.equal(projectNaturalBalance(natural).values.strength,1);
 const back=leg(recreationRoute,'LOC-0005',recreationBack);assert.deepEqual(back,outward);
 const final=projectB2Exploration(view(),segments,scope.epoch_id);assert.ok(final);assert.equal(final.map.current,'Residential street junction');assert.equal(final.map.routes.filter(x=>x.id===recreationRoute).length,1);
 const daily=projectB2DailyActivity(view(),segments,scope.epoch_id);assert.ok(daily);assert.equal(daily.total.practice_ms,120000);assert.equal(daily.total.employment_ms,0);assert.equal(daily.total.movement_ms,final.activity.movement_ms);
 const tamper=segments.map(x=>({...x})),index=tamper.findIndex(x=>JSON.parse(x.receipt_bytes).source_row_id===recreationOut);const r=JSON.parse(tamper[index].receipt_bytes);r.source_row_id='TRAVEL';r.source_choice_id='TRAVEL-'+index;r.content_version=clockContentVersion('TRAVEL');tamper[index].receipt_bytes=JSON.stringify(r);assert.equal(projectB2Exploration(view(),tamper,scope.epoch_id),null);
});
