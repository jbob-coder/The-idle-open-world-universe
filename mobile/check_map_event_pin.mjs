import {projectEventPin} from './map_event_pin.mjs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
function runChecks(project){
 const rect=(x,y,X,Y)=>[[x,y],[X,y],[X,Y],[x,Y]];
 const map={status:'geometry_verified',revision:'fixture-1',units:'m',land:[rect(0,0,100,100)],water:[rect(100,0,200,100)],features:[{id:'RTE-1',kind:'road',status:'geometry_verified',geometry:[[10,20],[90,20],[150,20]]},{id:'BLD-1',kind:'building',status:'geometry_verified',geometry:rect(20,30,40,50)},{id:'AREA-W',kind:'water',status:'geometry_verified',geometry:rect(110,10,190,90)},{id:'AREA-L',kind:'land',status:'geometry_verified',geometry:rect(0,0,100,100)}]};
 const e={id:'EVT-1',type:'roadblock',targetId:'RTE-1',mapRevision:'fixture-1',status:'active',start:0,end:10,position:{segment:0,fraction:.5}};
 const visible=new Set(['EVT-1','EVT-2']);const call=(patch={},m=map,t=5,v=visible)=>project(m,{...e,...patch},t,v);
 const cases=[
 ['valid roadblock',()=>call().ok&&call().pin.point.join(',')==='50,20'],
 ['roadblock on water rejected',()=>call({position:{segment:1,fraction:.8}}).reason==='surface_mismatch'],
 ['roadblock targeting water rejected',()=>call({targetId:'AREA-W'}).reason==='target_type_or_geometry'],
 ['forged off-road point rejected',()=>call({position:{segment:0,fraction:.5,point:[50,21]}}).reason==='off_road'],
 ['out-of-range fraction rejected',()=>call({position:{segment:0,fraction:1.1}}).reason==='invalid_road_position'],
 ['missing position rejected',()=>call({position:null}).reason==='invalid_road_position'],
 ['unknown target rejected',()=>call({targetId:'UNKNOWN'}).reason==='invalid_target'],
 ['unreviewed map rejected',()=>call({}, {...map,status:'review_only_not_runtime'}).reason==='unverified_geometry'],
 ['expired event hidden',()=>call({},map,10).reason==='not_active'],
 ['resolved event hidden',()=>call({status:'resolved'}).reason==='not_active'],
 ['private event hidden',()=>call({},map,5,new Set()).reason==='not_visible'],
 ['old revision rejected',()=>call({mapRevision:'old'}).reason==='revision_mismatch'],
 ['valid building fire',()=>call({type:'building_fire',targetId:'BLD-1',position:{point:[30,40]}}).ok],
 ['fire outside building rejected',()=>call({type:'building_fire',targetId:'BLD-1',position:{point:[60,40]}}).reason==='outside_target'],
 ['valid maritime incident',()=>call({type:'maritime_incident',targetId:'AREA-W',position:{point:[150,50]}}).ok],
 ['shore boundary ambiguous rejected',()=>call({position:{segment:1,fraction:1/6}}).reason==='surface_mismatch'],
 ['same target distinct event identities',()=>call().pin.eventId!==call({id:'EVT-2',type:'traffic_accident'}).pin.eventId],
 ['unknown icon type rejected',()=>call({type:'toString'}).reason==='unknown_event_type'],
 ['duplicate target rejected',()=>call({}, {...map,features:[...map.features,map.features[0]]}).reason==='invalid_target'],
 ['no world mutation',()=>{const before=JSON.stringify([map,e]);call();return before===JSON.stringify([map,e]);}]
 ];
 const results=cases.map(([name,fn])=>({name,passed:!!fn()}));return results;
}
for(const result of runChecks(projectEventPin))test(result.name,()=>assert.equal(result.passed,true));
