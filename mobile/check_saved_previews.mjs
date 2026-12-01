import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectSavedPreview,readySummary,pendingSummary,saveExists,continueTarget,savedPreviewLabel,canCreatePreview,inspectCreationAdmission} from './saved_previews.mjs';
const absent={state:'absent',profile:null},unavailable={state:'unavailable',profile:null};
import {createPendingActionJournal} from './pending_action_journal.mjs';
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

const identities={legacy:{name:'godseed-b2-preview-v1.db',appId:0x47535031,seed:'M1A-FIXTURE-v1'},clock:{name:'godseed-b2-clock-preview-v1.db',appId:0x47535032,seed:'M1A-FIXTURE-clock-v1'}};
function localJournals(){
 const bytes=new Map();let writes=0;
 const storage={getItemSync:k=>bytes.get(k)??null,setItemSync:(k,v)=>{writes++;bytes.set(k,v);},removeItemSync:k=>{writes++;bytes.delete(k);}};
 const journal=mode=>createPendingActionJournal(storage,{worldMode:mode,identity:identities[mode]});
 return {bytes,journal,writes:()=>writes};
}
const snapshot=id=>{const view={world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P',actor_visible_revision:0},selected={...view,choice_id:'WAIT-0',row_id:'WAIT',prepared_ms:0};return {view,selected,pending:{...selected,command_id:id}};};
test('cold menu detects scoped journal without submitting, exposing or clearing it',()=>{
 const j=localJournals();j.journal('clock').write(snapshot('COLD'));
 const prior=[...j.bytes],writes=j.writes();let opened=0,closed=0;
 const access={exists:()=>true,open:()=>{opened++;return {readProfile:()=>profile,close:()=>closed++};},readPending:mode=>j.journal(mode).read()};
 const saves=Object.fromEntries(['legacy','clock'].map(mode=>[mode,inspectSavedPreview(mode,access)]));
 assert.deepEqual(saves.legacy,readySummary(profile));assert.deepEqual(saves.clock,readySummary(profile,true));
 assert.equal(continueTarget(saves),'clock');assert.equal(opened,2);assert.equal(closed,2);
 assert.doesNotMatch(JSON.stringify(saves),/COLD|WAIT-0|command_id/);assert.deepEqual([...j.bytes],prior);assert.equal(j.writes(),writes);
});
test('two cold recovery journals require explicit world selection, active host still takes precedence',()=>{
 const j=localJournals();j.journal('legacy').write(snapshot('L'));j.journal('clock').write(snapshot('C'));
 const access={exists:()=>true,open:()=>({readProfile:()=>profile,close:()=>{}}),readPending:mode=>j.journal(mode).read()};
 const saves=Object.fromEntries(['legacy','clock'].map(mode=>[mode,inspectSavedPreview(mode,access)]));
 assert.equal(continueTarget(saves),'choose');assert.equal(continueTarget(saves,'legacy',true),'legacy');
});
test('orphan or corrupt pending journal is unavailable, never a new slot',()=>{
 const j=localJournals();j.journal('clock').write(snapshot('ORPHAN'));const before=[...j.bytes],writes=j.writes();
 const access={exists:()=>false,open:()=>assert.fail('must not open absent world'),readPending:mode=>j.journal(mode).read()};
 assert.deepEqual(inspectSavedPreview('clock',access),unavailable);assert.equal(saveExists(inspectSavedPreview('clock',access)),null);
 assert.deepEqual([...j.bytes],before);assert.equal(j.writes(),writes);
 const key=before[0][0];j.bytes.set(key,'{corrupt');assert.deepEqual(inspectSavedPreview('clock',access),unavailable);assert.equal(j.bytes.get(key),'{corrupt');
 assert.deepEqual(inspectSavedPreview('legacy',access),absent);
});
test('resolved journal restores ordinary Continue selection',()=>{
 const j=localJournals();j.journal('clock').write(snapshot('RESOLVED'));
 const access={exists:()=>true,open:()=>({readProfile:()=>profile,close:()=>{}}),readPending:mode=>j.journal(mode).read()};
 assert.equal(continueTarget({legacy:readySummary(profile),clock:inspectSavedPreview('clock',access)}),'clock');
 j.journal('clock').write(null);
 assert.equal(continueTarget({legacy:readySummary(profile),clock:inspectSavedPreview('clock',access)}),'choose');
});

test('cold menu refuses a journal bound to a different actor even when all snapshot fields agree',()=>{
 const j=localJournals();j.journal('legacy').write(snapshot('VALID'));const [[key,raw]]=[...j.bytes];
 const envelope=JSON.parse(raw);for(const part of ['view','selected','pending'])envelope.snapshot[part].actor_id='OTHER';
 const foreign=JSON.stringify(envelope);j.bytes.set(key,foreign);const writes=j.writes();
 const result=inspectSavedPreview('legacy',{exists:()=>true,open:()=>assert.fail('foreign journal must not open store'),readPending:m=>j.journal(m).read()});
 assert.deepEqual(result,unavailable);assert.equal(saveExists(result),null);assert.equal(j.bytes.get(key),foreign);assert.equal(j.writes(),writes);
});

test('primary clock creation preserves legacy saves, and legacy remains explicitly creatable',()=>{
 const ready=readySummary(profile);
 assert.equal(canCreatePreview({legacy:ready,clock:absent},'clock'),true);
 assert.equal(canCreatePreview({legacy:absent,clock:ready},'legacy'),true);
 assert.equal(canCreatePreview({legacy:absent,clock:absent},'clock'),true);
 assert.equal(canCreatePreview({legacy:ready,clock:ready},'clock'),false);
});
test('creation cannot bypass active or cold recovery, unknown or checking storage',()=>{
 for(const other of [readySummary(profile,true),unavailable,pendingSummary(),undefined,{state:'ready'}]){
  assert.equal(canCreatePreview({legacy:other,clock:absent},'clock'),false);
  assert.equal(canCreatePreview({legacy:absent,clock:other},'legacy'),false);
 }
 assert.equal(canCreatePreview({legacy:absent,clock:absent},'clock',true),false);
 assert.equal(canCreatePreview({legacy:absent,clock:absent},'other'),false);
 assert.equal(canCreatePreview(null,'clock'),false);
});


test('final admission rechecks storage after the wizard was opened',()=>{
 const j=localJournals();let existing=false,opened=0,closed=0;
 const access={exists:m=>m==='legacy'&&existing,open:()=>{opened++;return {readProfile:()=>profile,close:()=>closed++};},readPending:m=>j.journal(m).read()};
 assert.equal(inspectCreationAdmission(access,'clock',false).allowed,true);
 existing=true;j.journal('legacy').write(snapshot('LATE'));const writes=j.writes(),prior=[...j.bytes];
 const result=inspectCreationAdmission(access,'clock',false);
 assert.equal(result.allowed,false);assert.equal(result.saves.legacy.recovery,true);assert.equal(result.saves.clock.state,'absent');
 assert.equal(opened,1);assert.equal(closed,1);assert.equal(j.writes(),writes);assert.deepEqual([...j.bytes],prior);
 j.journal('legacy').write(null);assert.equal(inspectCreationAdmission(access,'clock',false).allowed,true);
 assert.equal(inspectCreationAdmission(access,'clock',true).allowed,false);
});
test('final admission rejects newly occupied target and unreadable other world',()=>{
 const access={exists:m=>m==='clock',open:()=>({readProfile:()=>profile,close:()=>{}})};
 assert.equal(inspectCreationAdmission(access,'clock',false).allowed,false);
 const corrupt={...access,exists:m=>{if(m==='legacy')throw Error('unreadable');return false;}};
 const result=inspectCreationAdmission(corrupt,'clock',false);assert.equal(result.allowed,false);assert.equal(result.saves.legacy.state,'unavailable');
});
