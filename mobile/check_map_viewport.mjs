import test from 'node:test';
import assert from 'node:assert/strict';
import {mapCamera,zoomMap,panMap,focusMap,mapViewport,visibleMapPins} from './map_viewport.mjs';
const aspect=2/3;
test('fit shows the whole map with no empty space',()=>{
 assert.deepEqual(mapCamera(1,{x:0,y:1}),{zoom:1,x:.5,y:.5});
 assert.deepEqual(mapViewport(300,aspect,mapCamera()),{width:300,height:200,imageWidth:300,imageHeight:200,left:0,top:0});
});
test('zoom preserves selected focus and does not enlarge the viewport',()=>{
 const pin={id:'B2',x:.28,y:.51};let camera=mapCamera();
 for(let i=0;i<3;i++)camera=zoomMap(camera,1,pin);
 assert.equal(camera.zoom,8);const v=mapViewport(300,aspect,camera);
 assert.equal(v.width,300);assert.equal(v.height,200);assert.equal(v.imageWidth,2400);
 const [p]=visibleMapPins([pin],v);assert.ok(Math.abs(p.screenX-150)<1e-9);assert.ok(Math.abs(p.screenY-100)<1e-9);
 assert.equal(zoomMap(camera,1).zoom,8);
});
test('pan and focus are bounded at every edge and zoom',()=>{
 for(const zoom of [1,2,4,8])for(const point of [{x:0,y:0},{x:1,y:1},{x:0,y:1},{x:1,y:0}]){
  const camera=focusMap(mapCamera(zoom),point);
  for(const [dx,dy] of [[0,0],[-1,-1],[1,1],[-1,1],[1,-1]]){
   const v=mapViewport(321,aspect,panMap(camera,dx,dy));
   assert.ok(v.left<=1e-9&&v.top<=1e-9);assert.ok(v.left+v.imageWidth>=v.width-1e-9&&v.top+v.imageHeight>=v.height-1e-9);
  }
 }
});
test('only visible supplied pins are projected; no mutation or invented locations',()=>{
 const pins=Object.freeze([Object.freeze({id:'B2',x:.28,y:.51,current:true}),Object.freeze({id:'other',x:.9,y:.9})]);const old=JSON.stringify(pins);
 const v=mapViewport(300,aspect,mapCamera(8,pins[0]));assert.deepEqual(visibleMapPins(pins,v).map(p=>p.id),['B2']);
 assert.equal(JSON.stringify(pins),old);assert.deepEqual(visibleMapPins([],v),[]);
 assert.equal(visibleMapPins([{id:'bad',x:NaN,y:0}],v).length,0);
});
test('zoom out to fit and resize maintain the same map point',()=>{
 let c=mapCamera(8,{x:.28,y:.51});for(let i=0;i<3;i++)c=zoomMap(c,-1);
 assert.deepEqual(c,mapCamera());assert.equal(zoomMap(c,-1).zoom,1);
 const pin={id:'B2',x:.28,y:.51},camera=mapCamera(4,pin);
 for(const width of [240,320,480]){const v=mapViewport(width,aspect,camera),[p]=visibleMapPins([pin],v);assert.ok(Math.abs(p.screenX-width/2)<1e-9);assert.ok(Math.abs(p.screenY-v.height/2)<1e-9);}
});
test('invalid camera and geometry fail closed',()=>{
 for(const zoom of [0,3,16,NaN])assert.throws(()=>mapCamera(zoom));
 assert.throws(()=>mapCamera(2,{x:-1,y:0}));assert.throws(()=>mapViewport(0,aspect,mapCamera()));assert.throws(()=>panMap(mapCamera(),2,0));assert.throws(()=>zoomMap(mapCamera(),0));
});
