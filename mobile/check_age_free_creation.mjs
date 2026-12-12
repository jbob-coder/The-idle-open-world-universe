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
 const platform={state:()=> 'open',hostState:()=>({status:'needs-profile',profile:null}),completeProfile:p=>{calls.push(['attach',p]);return 'attach';}};
 const activeRef={current:{mode:'clock',session:null,initialRefreshPending:true}};
 const args={profile,draft,operation:'create',mode:'clock',screen:'preview',busy:false,pending:false,activeRef,platform,canCreate:mode=>mode==='clock',openFresh:p=>{calls.push(['fresh',p]);return 'fresh';}};
 return {m,args,platform,activeRef,calls};
}
test('fresh Clock submits a validated detached V2 profile exactly once',async()=>{
 const {m,args,calls}=await submission();const before=JSON.stringify(args.draft);
 assert.equal(m.submitAgeFreeCreation(args),'fresh');assert.equal(calls.length,1);assert.deepEqual(calls[0],['fresh',args.profile]);
 assert.notEqual(calls[0][1],args.profile);assert.notEqual(calls[0][1].allocation,args.draft.allocation);assert.equal(JSON.stringify(args.draft),before);
});
test('missing-profile completion selects the same admitted host in either existing mode',async()=>{
 for(const mode of ['clock','legacy']){const {m,args,activeRef,calls}=await submission();activeRef.current.mode=mode;assert.equal(m.submitAgeFreeCreation({...args,operation:'attach',mode}),'attach');assert.deepEqual(calls,[['attach',args.profile]]);}
});
test('unavailable creation and stale or tampered profiles never call a host',async()=>{
 const {m,args,calls}=await submission();
 for(const change of [{screen:'menu'},{busy:true},{pending:true},{mode:'legacy'},{operation:'unknown'},{canCreate:()=>false},{profile:{...args.profile,age:18}},{profile:{...args.profile,name:'Other'}},{profile:{...args.profile,allocation:{'0:1':6}}},{draft:{...args.draft,allocation:{}}}]){
  assert.throws(()=>m.submitAgeFreeCreation({...args,...change}));assert.equal(calls.length,0);
 }
});
test('completion rejects wrong mode, absent host, completed profile and unresolved admission',async()=>{
 const {m,args,platform,calls}=await submission();const attach={...args,operation:'attach'};
 for(const change of [{activeRef:{current:{mode:'legacy',session:null,initialRefreshPending:true}}},{mode:'other'},{platform:null},{platform:{...platform,hostState:()=>({status:'ready',profile:{name:'Rowan'}})}},{platform:{...platform,hostState:()=>({status:'admission-unresolved',profile:null})}},{platform:{...platform,hostState:()=>{throw Error('authority lost')}}}]){
  assert.throws(()=>m.submitAgeFreeCreation({...attach,...change}));assert.equal(calls.length,0);
 }
});
test('uncertain storage callback failure is propagated without retry or alternate writer',async()=>{
 const {m,args,calls}=await submission();const before=JSON.stringify(args.draft);let attempts=0;
 await assert.rejects(async()=>m.submitAgeFreeCreation({...args,openFresh:async()=>{attempts++;throw Error('uncertain commit')}}),/uncertain commit/);
 assert.equal(attempts,1);assert.equal(calls.length,0);assert.equal(JSON.stringify(args.draft),before);
});

test('profile completion refuses stale or lost retained platform admission',async()=>{
 const {m,args,platform,activeRef,calls}=await submission();const attach={...args,operation:'attach'};
 for(const change of [
  {activeRef:{current:null}},
  {activeRef:{current:{mode:'clock',session:{},initialRefreshPending:true}}},
  {activeRef:{current:{mode:'clock',session:null,initialRefreshPending:false}}},
  {platform:{...platform,state:()=> 'quarantined'}},
  {platform:{...platform,hostState:()=>({status:'needs-profile',profile:{name:'Rowan'}})}},
  {platform:{...platform,hostState:()=>{activeRef.current={mode:'clock',session:null,initialRefreshPending:true};return {status:'needs-profile',profile:null};}}},
  {platform:{...platform,state:(()=>{let count=0;return ()=>++count===1?'open':'quarantined';})()}}
 ]){assert.throws(()=>m.submitAgeFreeCreation({...attach,...change}));assert.equal(calls.length,0);}
});
test('uncertain completion is not retried or sent to an alternate writer',async()=>{
 const {m,args,platform,calls}=await submission();let attempts=0;
 await assert.rejects(async()=>m.submitAgeFreeCreation({...args,operation:'attach',platform:{...platform,completeProfile:async()=>{attempts++;throw Error('completion acknowledgement lost')}}}),/completion acknowledgement lost/);
 assert.equal(attempts,1);assert.equal(calls.length,0);
});

test('explicit random preset choice covers every authored preset without generating custom history',async()=>{
 const m=await load(),d={...completed(m.newAgeFreeDraft),background:'custom',custom:'My own history.'},before=JSON.stringify(d);
 const ids=['machinery','hardship','family','healthcare','moving'];
 for(const [i,id] of ids.entries()){
  const sample=(i+0.5)/ids.length,next=m.randomizeAgeFreeBackground(d,sample),p=m.ageFreeProfileFromDraft(next);
  assert.equal(next.background,id);assert.equal(p.background,id);assert.equal(p.custom,null);assert.equal(validateAgeFreeProfile(p),true);
  assert.equal(next.custom,d.custom);assert.equal(next.allocation,d.allocation);assert.deepEqual(m.randomizeAgeFreeBackground(d,sample),next);
 }
 assert.equal(JSON.stringify(d),before);assert.equal(m.randomizeAgeFreeBackground(d,0).background,'machinery');
 assert.equal(m.randomizeAgeFreeBackground(d,1-Number.EPSILON).background,'moving');
 assert.equal(m.randomizeAgeFreeBackground({...d,background:'family'},0.5).background,'family');
});
test('random preset rejects invalid samples and legacy drafts without mutation',async()=>{
 const m=await load(),d=completed(m.newAgeFreeDraft);
 for(const sample of [-1,1,NaN,Infinity,'0.5',null,undefined])assert.equal(m.randomizeAgeFreeBackground(d,sample),d);
 const legacy={...d,age:'18'};assert.equal(m.randomizeAgeFreeBackground(legacy,0),legacy);
 assert.equal(m.randomizeAgeFreeBackground(null,0),null);
});
test('random preset can be reviewed, manually overridden, or submitted without new authority',async()=>{
 const {m,args,calls}=await submission(),draft=m.randomizeAgeFreeBackground(args.draft,0.9),profile=m.ageFreeProfileFromDraft(draft);
 assert.equal(profile.background,'moving');assert.equal(profile.version,2);assert.equal(Object.hasOwn(profile,'age'),false);
 assert.throws(()=>m.submitAgeFreeCreation({...args,draft}),/creation profile changed/);assert.equal(calls.length,0);
 assert.equal(m.submitAgeFreeCreation({...args,draft,profile}),'fresh');assert.deepEqual(calls,[['fresh',profile]]);
 const manual={...draft,background:'custom',custom:'My own history.'};
 assert.equal(m.ageFreeProfileFromDraft(manual).custom,'My own history.');
});
