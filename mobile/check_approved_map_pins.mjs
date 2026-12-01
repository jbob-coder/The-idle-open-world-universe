import test from 'node:test';
import assert from 'node:assert/strict';
import {MAP_REGISTRATION,projectMapPins,projectMapSelection} from './approved_map_pins.mjs';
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

test('inspection of another building does not hide or change current location',()=>{
 const map={locations:[{id:'LOC-0001',label:'Apartment B2',current:true},{id:'LOC-0016',label:'Other residence',current:false}]};
 const before=JSON.stringify(map),v=projectMapSelection(map,'BLD-0002');
 assert.equal(v.currentPin.currentLabel,'Apartment B2');assert.deepEqual(v.selectedPin.labels,['Other residence']);
 assert.equal(v.selectedPin.current,false);assert.equal(JSON.stringify(map),before);
});
test('selection and current marker track new committed discovery, not stale labels',()=>{
 const map={locations:[{id:'LOC-0001',label:'Apartment B2',current:false},{id:'LOC-0003',label:'Building lobby',current:true}]};
 const v=projectMapSelection(map,'BLD-0001');assert.equal(v.currentPin.currentLabel,'Building lobby');assert.deepEqual(v.selectedPin.labels,['Apartment B2','Building lobby']);
 assert.equal(projectMapSelection(map,'BLD-0002').selectedPin,null);
 assert.equal(projectMapSelection({locations:map.locations.map(p=>({...p,current:false}))},'BLD-0001').currentPin,null);
});
test('unregistered current location and invalid discovery never invent a current pin',()=>{
 const map={locations:[{id:'LOC-0004',label:'Entrance',current:true},{id:'LOC-0001',label:'Apartment B2',current:false}]};
 const v=projectMapSelection(map,'BLD-0001');assert.equal(v.currentPin,null);assert.equal(v.selectedPin.current,false);
 assert.deepEqual(projectMapSelection(null,'BLD-0001'),{pins:[],currentPin:null,selectedPin:null});
 assert.deepEqual(projectMapSelection({locations:[map.locations[0],map.locations[0]]},'BLD-0001'),{pins:[],currentPin:null,selectedPin:null});
});
