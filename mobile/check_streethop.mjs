import test from 'node:test';
import assert from 'node:assert/strict';
import {projectStreetHop as project,streetHopChoices,stageStreetHopChoice} from './streethop.mjs';
const view={revision:7,location:'Building lobby',choices:[{id:'RETURN-7',label:'Return toward Upper-floor landing'},{id:'WAIT-7',label:'Wait here'}]};
const map={current:'Building lobby',remaining_mm:null,movement:['Return toward Upper-floor landing']};
test('current admitted movement only; unrelated choices and private data omitted',()=>{
 const v=project({...view,secret:'hidden'},{...map,secret:'hidden'});
 assert.deepEqual(v,{location:'Building lobby',remaining_mm:null,actions:map.movement});
 assert.ok(Object.isFrozen(v)&&Object.isFrozen(v.actions));
});
test('transit uses committed remaining distance and resume only',()=>{
 const v={revision:8,location:'In transit',choices:[{id:'RESUME-8',label:'Resume toward Apartment B2'}]};
 assert.deepEqual(project(v,{current:'In transit',remaining_mm:3500,movement:[v.choices[0].label]}),
 {location:'In transit',remaining_mm:3500,actions:[v.choices[0].label]});
 assert.equal(project(v,{current:'In transit',remaining_mm:0,movement:[]}),null);
});
test('no movement is valid, never fabricate a route',()=>{
 assert.deepEqual(project({...view,choices:[]},{...map,movement:[]}).actions,[]);
 assert.deepEqual(project({revision:8,location:'In transit',choices:[]},{current:'In transit',remaining_mm:1000,movement:[]}).actions,[]);
});
test('stale revisions, location mismatch, duplicate choices and inconsistent labels fail closed',()=>{
 assert.equal(project({...view,revision:8},map),null);
 assert.equal(project({...view,location:'Apartment B2'},map),null);
 assert.equal(project({...view,choices:[view.choices[0],view.choices[0]]},map),null);
 assert.equal(project(view,{...map,movement:['Invented route']}),null);
 assert.equal(project(view,{...map,remaining_mm:1000}),null);
});
test('malformed or absent input does not claim readiness; input unchanged',()=>{
 const before=JSON.stringify([view,map]);project(view,map);assert.equal(JSON.stringify([view,map]),before);
 for(const bad of [null,{}, {...map,movement:null},{...map,remaining_mm:-1}])assert.equal(project(view,bad),null);
 assert.equal(project(null,map),null);
});

test('stale or malformed movement rows cannot look like a valid empty walking list',()=>{
 const empty={...map,movement:[]};
 for(const id of ['RETURN-6','TRAVEL-8','RESUME-','RETURN-07']){
  assert.equal(project({...view,choices:[{id,label:'Old route'}]},empty),null);
 }
 assert.equal(project({...view,choices:[view.choices[0],{id:'RETURN-6',label:'Old route'}]},map),null);
 assert.deepEqual(project({...view,choices:[{id:'WAIT-6',label:'Wait here'}]},empty).actions,[]);
});

test('walking options retain exact prepared choice IDs and omit unrelated actions',()=>{
 const rows=streetHopChoices(view,map);
 assert.deepEqual(rows,[{id:'RETURN-7',label:map.movement[0]}]);
 assert.ok(Object.isFrozen(rows)&&Object.isFrozen(rows[0]));
 assert.equal(streetHopChoices({...view,revision:8},map),null);
 assert.deepEqual(streetHopChoices({...view,choices:[]},{...map,movement:[]}),[]);
});
test('phone walking selection stages once without submitting or changing input',()=>{
 let calls=0;
 const state={view,map,busy:false,pending:false,selected:'WAIT-7'};
 const before=JSON.stringify(state),session={state:()=>state,select:id=>{calls++;return {...state,selected:id}},continue:()=>assert.fail('must not commit')};
 assert.equal(stageStreetHopChoice(session,'RETURN-7').selected,'RETURN-7');
 assert.equal(calls,1);assert.equal(JSON.stringify(state),before);
 for(const id of ['WAIT-7','RETURN-6','RESUME-7'])assert.equal(stageStreetHopChoice(session,id),null);
 assert.equal(calls,1);
});
test('fresh session rejects blocked, stale, unavailable and rejected selections',()=>{
 const state={view,map,busy:false,pending:false,selected:null};
 for(const patch of [{busy:true},{pending:true},{view:null},{view:{...view,revision:8}}]){
  const session={state:()=>({...state,...patch}),select:()=>assert.fail('must not stage')};
  assert.equal(stageStreetHopChoice(session,'RETURN-7'),null);
 }
 assert.equal(stageStreetHopChoice({state:()=>state,select:()=>state},'RETURN-7'),null);
});
