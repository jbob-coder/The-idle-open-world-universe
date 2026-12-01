import test from 'node:test';
import assert from 'node:assert/strict';
import {MAP_REGISTRATION,projectMapPins} from './approved_map_pins.mjs';
import {APPROVED_MAP} from './approved_map_reference.mjs';
test('prior six building markers have nine distinct stable anchor IDs within approved raster',()=>{
 assert.equal(MAP_REGISTRATION.length,6);const ids=MAP_REGISTRATION.flatMap(b=>b.locations);
 assert.equal(ids.length,9);assert.equal(new Set(ids).size,9);
 for(const b of MAP_REGISTRATION)assert.ok(b.x>0&&b.x<APPROVED_MAP.width&&b.y>0&&b.y<APPROVED_MAP.height);
});
test('opening B2 displays one registered building and no undiscovered labels',()=>{
 const pins=projectMapPins({locations:[{id:'LOC-0001',label:'Apartment B2',current:true}]});
 assert.deepEqual(pins,[{id:'BLD-0001',x:425/1536,y:527/1024,current:true,labels:['Apartment B2'],currentLabel:'Apartment B2'}]);
});
test('landing and lobby remain co-located; current label follows public discovery',()=>{
 const locations=[{id:'LOC-0001',label:'Apartment B2',current:false},{id:'LOC-0002',label:'Upper-floor landing',current:false},{id:'LOC-0003',label:'Building lobby',current:true}];
 const p=projectMapPins({locations});assert.equal(p.length,1);assert.equal(p[0].currentLabel,'Building lobby');assert.equal(p[0].labels.length,3);
 assert.equal(projectMapPins({locations:locations.map(x=>({...x,current:false}))})[0].current,false);
});
test('unregistered anchors receive no guessed pin and inconsistent projections fail closed',()=>{
 assert.deepEqual(projectMapPins({locations:[{id:'LOC-0004',label:'Entrance',current:true}]}),[]);
 const a={id:'LOC-0001',label:'B2',current:true};assert.deepEqual(projectMapPins({locations:[a,a]}),[]);
 assert.deepEqual(projectMapPins({locations:[a,{id:'LOC-0003',label:'Lobby',current:true}]}),[]);
 assert.deepEqual(projectMapPins(null),[]);
});
