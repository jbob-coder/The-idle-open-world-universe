import test from 'node:test';
import assert from 'node:assert/strict';
import {initialHumanAttributes} from './initial_human_attributes.mjs';
const profile=(age=12,name='Ada')=>({version:1,name,age,alias:null,background:'family',custom:null,allocation:{'0:0':2,'1:0':4},alignment:'Undefined'});
test('28 distinct approved human attribute labels are populated, bounded and varied',()=>{
 for(let age=5;age<=18;age++){
  const x=initialHumanAttributes(profile(age));assert.equal(Object.keys(x.values).length,28);
  assert.ok(Object.values(x.values).every(v=>Number.isInteger(v)&&v>=0&&v<=20));
  assert.ok(new Set(Object.values(x.values)).size>1);
  assert.equal(Object.hasOwn(x.values,'Stamina'),false);
  assert.equal(Object.hasOwn(x.values,'Power output'),false);
 }
});
test('documented starting strength bands and explicit provisional age five',()=>{
 for(const [age,min,max] of [[5,1,3],[6,2,4],[9,2,4],[10,4,7],[12,4,7],[13,6,10],[17,6,10],[18,6,11]]){
  const x=initialHumanAttributes(profile(age));assert.ok(x.values.Strength>=min&&x.values.Strength<=max);assert.equal(x.provisionalAgeFive,age===5);
 }
});
test('saved profile produces identical initial values irrespective of property ordering or replay',()=>{
 const p=profile(),q={...p,allocation:{'1:0':4,'0:0':2}},before=JSON.stringify(p);
 assert.deepEqual(initialHumanAttributes(p),initialHumanAttributes(q));assert.equal(JSON.stringify(p),before);
 assert.ok(Object.isFrozen(initialHumanAttributes(p).values));assert.ok(JSON.stringify(initialHumanAttributes(p))!==JSON.stringify(initialHumanAttributes(profile(12,'Other'))));
});
test('missing or invalid profiles never fabricate stats',()=>{
 for(const p of [null,{},profile(19),{...profile(),allocation:{}},{...profile(),name:''}])assert.equal(initialHumanAttributes(p),null);
});
