import test from 'node:test';
import assert from 'node:assert/strict';
import {newDraft,validStage,changeAllocation,spent,draftSummary,profileFromDraft,validatePreviewProfile,canSkipCreationProfile,profileForNewPreview} from './character_draft.mjs';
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

const complete=()=>({...newDraft(),name:' Ada ',age:'12',alias:' A ',background:'family',alignment:'Undefined',allocation:{'0:0':6}});
test('creation step rejects text that cannot be saved',()=>{
 for(const text of ['A\u0000B','A\u007fB','A\nB','A\ud800B']){
  assert.equal(validStage({...complete(),name:text},'name'),false);
  assert.equal(validStage({...complete(),alias:text},'alias'),false);
  assert.equal(validStage({...complete(),name:text},'review'),false);
 }
 for(const text of ['A\u0000B','A\udfffB']){
  assert.equal(validStage({...complete(),background:'custom',custom:text},'background'),false);
 }
});
test('review and storage agree on normalized multilingual valid profiles',()=>{
 for(const d of [complete(),{...complete(),name:' José 李 ',alias:' 星 ',background:'custom',custom:' First line\nSecond line\twith detail. '},{...complete(),alias:'  '}]){
  assert.equal(validStage(d,'review'),true);
  const p=profileFromDraft(d);assert.equal(validatePreviewProfile(p),true);
  assert.equal(p.name,d.name.trim());assert.equal(p.alias,d.alias.trim()||null);
 }
});
test('invalid drafts fail closed without advancing or editing allocation',()=>{
 for(const d of [null,undefined,[],{}, {...complete(),age:12},{...complete(),age:['12']},{...complete(),background:'custom',custom:null},{...complete(),allocation:null},{...complete(),allocation:[]},{...complete(),allocation:{'0:0':7}},{...complete(),allocation:{'0:0':'6'}}]){
  assert.equal(validStage(d,'review'),false);
 }
 for(const a of [null,[],{'0:0':7},{'0:0':'6'},{bad:1}]){
  const d={...complete(),allocation:a};assert.equal(changeAllocation(d,'0:0',-1),d);
 }
});

test('only explicit legacy developer creation permits skipping the profile',()=>{
 assert.equal(canSkipCreationProfile('legacy'),true);
 for(const mode of ['clock',null,undefined,'unknown'])assert.equal(canSkipCreationProfile(mode),false);
 assert.equal(canSkipCreationProfile('legacy',true),false);
 assert.equal(profileForNewPreview('legacy',false,null),null);
 assert.throws(()=>profileForNewPreview('clock',false,complete()),/Complete the character profile/);
 for(const mode of ['legacy','clock'])assert.deepEqual(profileForNewPreview(mode,true,complete()),profileFromDraft(complete()));
 for(const mode of ['legacy','clock'])assert.throws(()=>profileForNewPreview(mode,true,newDraft()),/Incomplete creation profile/);
 assert.throws(()=>profileForNewPreview('other',false,null),/Invalid creation mode/);
 assert.throws(()=>profileForNewPreview('clock','true',complete()),/Invalid creation mode/);
});
