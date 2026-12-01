import test from 'node:test';
import assert from 'node:assert/strict';
import {newDraft,validStage,changeAllocation,spent,draftSummary} from './character_draft.mjs';
test('identity required name and approved age limits, optional alias',()=>{
 const d=newDraft();assert.equal(validStage(d,'name'),false);assert.equal(validStage({...d,name:'  A  '},'name'),true);
 for(const age of ['4','19','5.5','05',''])assert.equal(validStage({...d,age},'age'),false);
 for(const age of ['5','18'])assert.equal(validStage({...d,age},'age'),true);
 assert.equal(validStage(d,'alias'),true);
});
test('background validation and no automatic mastery grants',()=>{
 let d={...newDraft(),background:'custom'};assert.equal(validStage(d,'background'),false);
 d={...d,custom:'My story'};assert.equal(validStage(d,'background'),true);assert.equal(spent(d),0);
});
test('allocation is reversible, shared and cannot exceed six',()=>{
 let d=newDraft();assert.equal(changeAllocation(d,'0:0',-1),d);
 for(let i=0;i<6;i++)d=changeAllocation(d,i%2===0?'0:0':'1:0',1);
 assert.equal(spent(d),6);assert.equal(validStage(d,'mastery'),true);
 assert.equal(changeAllocation(d,'1:1',1),d);assert.equal(changeAllocation(d,'invalid',-1),d);
 const prior=d;d=changeAllocation(d,'0:0',-1);assert.equal(spent(d),5);assert.equal(spent(prior),6);
 d=changeAllocation(d,'7:3',1);assert.equal(validStage(d,'mastery'),true);
});
test('review requires every stage, preserves inputs and copies allocation',()=>{
 let d={...newDraft(),name:' Ada ',age:'12',background:'family',alignment:'Undefined'};
 assert.equal(validStage(d,'review'),false);
 for(let i=0;i<6;i++)d=changeAllocation(d,'2:0',1);
 assert.equal(validStage(d,'review'),true);const p=draftSummary(d);assert.equal(p.name,'Ada');assert.equal(p.age,12);assert.equal(p.alias,null);assert.equal(p.allocation['2:0'],6);
 p.allocation['2:0']=0;assert.equal(spent(d),6);
});
