import test from 'node:test';
import assert from 'node:assert/strict';
import {newDraft,profileFromDraft,validatePreviewProfile} from './character_draft.mjs';
import {initialHumanAttributes} from './initial_human_attributes.mjs';
import {candidateAgeFreeProfile,validateAgeFreeProfile} from './age_free_profile_candidate.mjs';
const fixture=(age='12')=>profileFromDraft({...newDraft(),name:' José 李 ',age,alias:' 星 ',background:'custom',custom:' First line\nSecond line. ',allocation:{'0:0':2,'1:0':4},alignment:'Undefined'});
test('baseline confirms old profile requires age and derives attributes using age',()=>{
 const p=fixture(),{age,...without}=p;
 assert.equal(validatePreviewProfile(p),true);
 assert.equal(validatePreviewProfile(without),false);
 assert.equal(initialHumanAttributes(without),null);
 assert.notDeepEqual(initialHumanAttributes(fixture('5')).values,initialHumanAttributes(fixture('18')).values);
});
test('conversion preserves every non-age field; no mutation or aliased allocation',()=>{
 const p=fixture(),before=JSON.stringify(p),{age,version,...rest}=p;
 const q=candidateAgeFreeProfile(p);
 assert.deepEqual(q,{version:2,...rest});
 assert.equal(validateAgeFreeProfile(q),true);
 assert.equal(Object.hasOwn(q,'age'),false);
 assert.equal(JSON.stringify(p),before);
 q.allocation['0:0']=1;
 assert.equal(p.allocation['0:0'],2);
});
test('all old starting ages yield identical new profile; no age-derived stat is carried',()=>{
 const expected=candidateAgeFreeProfile(fixture('5'));
 for(let age=5;age<=18;age++)assert.deepEqual(candidateAgeFreeProfile(fixture(String(age))),expected);
 assert.equal(initialHumanAttributes(expected),null);
 assert.equal(Object.hasOwn(expected,'values'),false);
});
test('idempotent conversion, absence remains absent and v1 stays independently readable',()=>{
 const p=fixture(),q=candidateAgeFreeProfile(p);
 assert.deepEqual(candidateAgeFreeProfile(q),q);
 assert.notEqual(candidateAgeFreeProfile(q),q);
 assert.equal(candidateAgeFreeProfile(null),null);
 assert.equal(validatePreviewProfile(p),true);
 assert.equal(validatePreviewProfile(q),false);
});
test('fail closed for malformed old/new or injected age fields',()=>{
 const p=fixture(),q=candidateAgeFreeProfile(p);
 for(const bad of [undefined,[],{}, {...p,age:19},{...p,age:undefined},{...q,age:12},{...q,birth_civil:{}},{...q,age_band:'adult'},{...q,allocation:{'0:0':7}},{...q,name:' A '},{...q,custom:'  '},{...q,alias:''},{...q,version:3}]){
  assert.equal(validateAgeFreeProfile(bad),false);
  assert.throws(()=>candidateAgeFreeProfile(bad),/Invalid source profile/);
 }
});
