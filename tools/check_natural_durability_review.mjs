import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveNaturalPhysicalImpact as impact} from './natural_durability_review.mjs';
test('baseline, repeated impacts and heavy impact have distinct mitigation',()=>{
 assert.deepEqual(impact(5,1),{raw_hp_loss:5,mitigation:0,hp_loss:5});
 assert.equal(Array.from({length:5},()=>impact(5,9).hp_loss).reduce((a,b)=>a+b),15);
 assert.equal(impact(25,9).hp_loss,23);
 assert.equal(impact(1,20).hp_loss,1);
});
test('all 20 natural ranks and 100 positive damage values are bounded and monotonic',()=>{
 for(let d=1;d<=100;d++)for(let v=1;v<=20;v++){
  const x=impact(d,v);assert.ok(x.hp_loss>=1&&x.hp_loss<=d);assert.equal(x.hp_loss+x.mitigation,d);
  if(v>1)assert.ok(x.hp_loss<=impact(d,v-1).hp_loss);
  if(d>1)assert.ok(x.hp_loss>=impact(d-1,v).hp_loss);
 }
 assert.equal(impact(Number.MAX_SAFE_INTEGER,20).hp_loss,Number.MAX_SAFE_INTEGER-4);
});
test('invalid and nonnumeric raw losses or natural ranks fail closed',()=>{
 for(const x of [0,-1,1.5,NaN,Infinity,'5',null,Number.MAX_SAFE_INTEGER+1])assert.throws(()=>impact(x,1),RangeError);
 for(const x of [0,21,1.5,NaN,Infinity,'9',null])assert.throws(()=>impact(5,x),RangeError);
});
