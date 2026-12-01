import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectSavedPreview,readySummary,pendingSummary,saveExists,continueTarget,savedPreviewLabel} from './saved_previews.mjs';
const absent={state:'absent',profile:null},unavailable={state:'unavailable',profile:null};
const profile={name:'Ada'};
test('inspection only opens an existing world and always closes it',()=>{
 const calls=[];const access={exists:m=>(calls.push(['exists',m]),m==='clock'),open:m=>(calls.push(['open',m]),{readProfile:()=>profile,close:()=>calls.push(['close',m])})};
 assert.deepEqual(inspectSavedPreview('legacy',access),absent);
 assert.deepEqual(inspectSavedPreview('clock',access),readySummary(profile));
 assert.deepEqual(calls,[['exists','legacy'],['exists','clock'],['open','clock'],['close','clock']]);
});
test('corruption or unreadable storage is never classified as absent',()=>{
 let closed=0;const access={exists:()=>true,open:()=>({readProfile:()=>{throw Error('corrupt')},close:()=>closed++})};
 assert.deepEqual(inspectSavedPreview('clock',access),unavailable);assert.equal(closed,1);
 for(const exists of [()=>null,()=>{throw Error('IO')}])assert.deepEqual(inspectSavedPreview('legacy',{exists,open:()=>assert.fail('must not open')}),unavailable);
 assert.deepEqual(inspectSavedPreview('clock',{exists:()=>true,open:()=>{throw Error('IO')}}),unavailable);
 assert.deepEqual(inspectSavedPreview('clock',{exists:()=>true,open:()=>({readProfile:()=>profile,close:()=>{throw Error('close')}})}),unavailable);
});
test('both saves are distinct even with identical names or missing profile',()=>{
 const a=readySummary(profile),b=readySummary(null);
 assert.equal(savedPreviewLabel(a),'Ada');assert.equal(savedPreviewLabel(b),'Unnamed test character');
 assert.equal(continueTarget({legacy:a,clock:a}),'choose');
 assert.equal(continueTarget({legacy:a,clock:b}),'choose');
});
test('Continue resumes the only verified world, including clock-only installs',()=>{
 const ready=readySummary(profile);
 assert.equal(continueTarget({legacy:absent,clock:ready}),'clock');
 assert.equal(continueTarget({legacy:ready,clock:absent}),'legacy');
 assert.equal(continueTarget({legacy:absent,clock:absent}),null);
 assert.equal(continueTarget({legacy:unavailable,clock:ready}),'choose');
 assert.equal(continueTarget({legacy:pendingSummary(),clock:ready}),null);
});
test('pending action routes Continue to its existing host instead of switching',()=>{
 const saves={legacy:readySummary(profile),clock:readySummary(null)};
 assert.equal(continueTarget(saves,'clock',true),'clock');
 assert.equal(continueTarget(saves,'legacy',true),'legacy');
 assert.equal(continueTarget(saves,null,true),null);
 assert.equal(continueTarget(saves,'legacy',false),'choose');
});
test('creation remains disabled for unknown, checking and existing saves',()=>{
 assert.equal(saveExists(absent),false);assert.equal(saveExists(readySummary(null)),true);
 assert.equal(saveExists(unavailable),null);assert.equal(saveExists(pendingSummary()),null);
 assert.match(savedPreviewLabel(unavailable),/preserved/);
});
