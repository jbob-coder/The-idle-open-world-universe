import test from 'node:test';
import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import {changeAllocation,newDraft,profileFromDraft,validatePreviewProfile} from './character_draft.mjs';
import {validateAgeFreeProfile} from './age_free_profile_candidate.mjs';

const source=new URL('./age_free_creation.mjs',import.meta.url);
const load=async()=>{await assert.doesNotReject(access(source),'the app needs a distinct age-free creation adapter');return import(source)};
const fields={name:'  Rowan  ',alias:'',background:'family',alignment:'Undefined'};
const completed=make=>{let d={...make(),...fields};for(let i=0;i<6;i++)d=changeAllocation(d,'0:0',1);return d;};

test('age-free creation skips the legacy stage and can proceed without an alias',async()=>{
 const m=await load();
 assert.deepEqual(m.ageFreeStages,['name','alias','background','mastery','alignment','review']);
 assert.equal(m.validAgeFreeStage(m.newAgeFreeDraft(),'alias'),true);
 assert.equal(m.validAgeFreeStage(m.newAgeFreeDraft(),'age'),false);
 assert.equal(Object.hasOwn(m.newAgeFreeDraft(),'age'),false);
});

test('review emits profile V2 with no age, preserving creation choices',async()=>{
 const m=await load(), d=completed(m.newAgeFreeDraft),p=m.ageFreeProfileFromDraft(d);
 assert.equal(m.validAgeFreeStage(d,'review'),true);
 assert.deepEqual(p,{version:2,name:'Rowan',alias:null,background:'family',custom:null,allocation:{'0:0':6},alignment:'Undefined'});
 assert.equal(validateAgeFreeProfile(p),true);
 assert.equal(validatePreviewProfile(p),false);
 p.allocation['0:0']=1;
 assert.equal(d.allocation['0:0'],6);
});

test('invalid and legacy drafts fail closed; legacy creation remains unchanged',async()=>{
 const m=await load(),d=completed(m.newAgeFreeDraft);
 for(const bad of [{...d,age:'18'},{...d,birthYear:2000},{...d,allocation:{}},{...d,background:'custom'}]){
  assert.equal(m.validAgeFreeStage(bad,'review'),false);
  assert.throws(()=>m.ageFreeProfileFromDraft(bad),/Incomplete age-free/);
 }
 const v1=profileFromDraft({...completed(newDraft),age:'18'});
 assert.equal(v1.age,18);
 assert.equal(validatePreviewProfile(v1),true);
});
