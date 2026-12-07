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

// These cases execute actual draft/profile validation and the submission router;
// host callbacks are synthetic and do not establish admission or persistence.
async function submission(){
 const m=await load(),draft=completed(m.newAgeFreeDraft),profile=m.ageFreeProfileFromDraft(draft),calls=[];
 const host={state:()=>({status:'needs-profile'})};
 const args={profile,draft,operation:'create',mode:'clock',screen:'preview',busy:false,pending:false,activeMode:null,host:null,canCreate:mode=>mode==='clock',openFresh:p=>{calls.push(['fresh',p]);return 'fresh';},completeExisting:(h,p)=>{calls.push(['attach',h,p]);return 'attach';}};
 return {m,args,host,calls};
}
test('fresh Clock submits a validated detached V2 profile exactly once',async()=>{
 const {m,args,calls}=await submission();const before=JSON.stringify(args.draft);
 assert.equal(m.submitAgeFreeCreation(args),'fresh');assert.equal(calls.length,1);assert.deepEqual(calls[0],['fresh',args.profile]);
 assert.notEqual(calls[0][1],args.profile);assert.notEqual(calls[0][1].allocation,args.draft.allocation);assert.equal(JSON.stringify(args.draft),before);
});
test('missing-profile completion selects the same admitted host in either existing mode',async()=>{
 for(const mode of ['clock','legacy']){const {m,args,host,calls}=await submission();assert.equal(m.submitAgeFreeCreation({...args,operation:'attach',mode,activeMode:mode,host}),'attach');assert.deepEqual(calls,[['attach',host,args.profile]]);}
});
test('unavailable creation and stale or tampered profiles never call a host',async()=>{
 const {m,args,calls}=await submission();
 for(const change of [{screen:'menu'},{busy:true},{pending:true},{mode:'legacy'},{operation:'unknown'},{canCreate:()=>false},{profile:{...args.profile,age:18}},{profile:{...args.profile,name:'Other'}},{profile:{...args.profile,allocation:{'0:1':6}}},{draft:{...args.draft,allocation:{}}}]){
  assert.throws(()=>m.submitAgeFreeCreation({...args,...change}));assert.equal(calls.length,0);
 }
});
test('completion rejects wrong mode, absent host, completed profile and unresolved admission',async()=>{
 const {m,args,host,calls}=await submission();const attach={...args,operation:'attach',activeMode:'clock',host};
 for(const change of [{activeMode:'legacy'},{mode:'other'},{host:null},{host:{state:()=>({status:'ready'})}},{host:{state:()=>({status:'admission-unresolved'})}},{host:{state:()=>{throw Error('authority lost')}}}]){
  assert.throws(()=>m.submitAgeFreeCreation({...attach,...change}));assert.equal(calls.length,0);
 }
});
test('uncertain storage callback failure is propagated without retry or alternate writer',async()=>{
 const {m,args,calls}=await submission();const before=JSON.stringify(args.draft);let attempts=0;
 await assert.rejects(async()=>m.submitAgeFreeCreation({...args,openFresh:async()=>{attempts++;throw Error('uncertain commit')}}),/uncertain commit/);
 assert.equal(attempts,1);assert.equal(calls.length,0);assert.equal(JSON.stringify(args.draft),before);
});
