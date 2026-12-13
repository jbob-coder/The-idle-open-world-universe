import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileLocalRouteDesign} from './local_route_design.mjs';
import {stageLocalTravelInterval,clockWalkSliceMs} from './local_travel_interval.mjs';
import {isClinicApproachRoute,verifyClinicApproachGraph,clinicApproachLeg,clinicApproachSliceMs} from './clinic_approach_review.mjs';
const raw=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const graph=compileLocalRouteDesign(raw);
test('pinned reversible route and no unrelated services',()=>{
 verifyClinicApproachGraph(graph);
 for(const [from,row,id,to] of [['LOC-0004','TRAVEL','RTE-0004','LOC-0005'],['LOC-0005','TRAVEL','RTE-0005','LOC-0006'],['LOC-0006','TRAVEL','RTE-0008','LOC-0009'],['LOC-0009','RETURN','RTE-0008','LOC-0006'],['LOC-0006','RETURN','RTE-0005','LOC-0005'],['LOC-0005','RETURN','RTE-0004','LOC-0004']])assert.deepEqual(clinicApproachLeg(from,row),[id,to]);
 for(const [l,row] of [['LOC-0009','TRAVEL'],['LOC-0004','RETURN'],['LOC-0003','TRAVEL'],['LOC-0008','RETURN'],['LOC-0006','RESUME']])assert.equal(clinicApproachLeg(l,row),null);
 for(const id of ['RTE-0004','RTE-0005','RTE-0008'])assert.equal(isClinicApproachRoute(id),true);
 for(const id of ['RTE-0003','RTE-0006','RTE-0007','RTE-0009'])assert.equal(isClinicApproachRoute(id),false);
 const changed=JSON.parse(JSON.stringify(raw));changed.routes.find(r=>r.id==='RTE-0008').distance_m=79;assert.throws(()=>verifyClinicApproachGraph(compileLocalRouteDesign(changed)));
 const renamed=JSON.parse(JSON.stringify(raw));renamed.locations.find(l=>l.id==='LOC-0009').name='Other place';assert.throws(()=>verifyClinicApproachGraph(compileLocalRouteDesign(renamed)));
});
test('actual travel reducer traverses 760m without teleportation or overshoot',()=>{
 for(const rate of [800,1000,1400,3000]){
  let loc='LOC-0004',now=1000,steps=0,distance=0,arrivals=[];
  for(const row of ['TRAVEL','TRAVEL','TRAVEL','RETURN','RETURN','RETURN']){
   const [id,to]=clinicApproachLeg(loc,row),route=graph.route(id);
   let t={calendar_version:'gregorian-ms-v1',route_id:id,from:loc,to,mode:'walk',started_ms:now,last_ms:now,progress_mm:0,carry:0,paused:false};
   while(t){const ms=clinicApproachSliceMs(route.distance_m*1000-t.progress_mm,t.carry,rate);
    const result=stageLocalTravelInterval(graph,t,{calendar_version:t.calendar_version,start_ms:now,end_ms:now+ms,rate_mm_per_s:rate,can_traverse:true,resume:t.paused,interrupt_at_end:true});
    assert.ok(ms>0&&ms<=30000);assert.ok(result.advanced_mm>0);distance+=result.advanced_mm;now+=ms;steps++;t=result.transit;
    if(!t){assert.equal(result.location_id,to);loc=to;arrivals.push(to);}if(steps>100)throw Error('nonterminating route');
   }
  }
  assert.equal(loc,'LOC-0004');assert.equal(distance,760000);assert.deepEqual(arrivals,['LOC-0005','LOC-0006','LOC-0009','LOC-0006','LOC-0005','LOC-0004']);
  assert.equal(now-1000,2*[100,200,80].reduce((n,m)=>n+Math.ceil(m*1000000/rate),0));if(rate===1000)assert.equal(steps,28);
 }
 assert.equal(clockWalkSliceMs(100000,0,1000),3000);assert.equal(clinicApproachSliceMs(100000,0,1000),30000);
 for(const args of [[0,0,1000],[1000,1000,1000],[1000,0,0],[1000,0,3001]])assert.throws(()=>clinicApproachSliceMs(...args));
});

test('V7 conditioning retains existing three-second receipt bound until reviewed',()=>{
 for(const version of [0,1,2,3,4,5,6])assert.equal(clinicApproachSliceMs(100000,0,1000,version),30000);
 for(const version of [7,8])assert.equal(clinicApproachSliceMs(100000,0,1000,version),3000);
 assert.equal(clinicApproachSliceMs(1000,0,1000,7),1000);
 assert.throws(()=>clinicApproachSliceMs(1000,0,1000,-1));
});
