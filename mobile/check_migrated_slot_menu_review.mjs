// Review-only native regression, no Expo or SQLite dependency.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as menu from './saved_previews.mjs';
// Raw substitution is the intentionally unadapted baseline.
const project=menu.projectMigratedSlotSummary??(x=>x);
const canOpen=menu.canOpenMigratedPreview??((s,m)=>menu.saveExists(s[m])===true);
const {savedPreviewLabel:label,saveExists:exists,canCreatePreview:create,continueTarget:resume,readySummary}=menu;
const absent={state:'absent',profile:null};
const pair=(legacy,clock)=>({legacy,clock});
const ready=project({state:'ready',name:'Jack',profileMissing:false});
const pending=project({state:'pending',name:'Jack',profileMissing:false});
const occupied=project({state:'occupied',name:'Jack',profileMissing:false});
const missing=project({state:'ready',name:null,profileMissing:true});
test('ready label',()=>assert.equal(label(ready),'Jack'));
test('ready no full profile',()=>assert.equal(ready.profile,null));
test('ready false recovery',()=>assert.equal(ready.recovery,false));
test('ready cold open',()=>assert.equal(canOpen(pair(absent,ready),'clock'),true));
test('pending descriptive',()=>assert.equal(label(pending),'Pending action requires verified recovery.'));
test('occupied descriptive',()=>assert.equal(label(occupied),'Save is owned by a gameplay session.'));
test('missing profile blocks',()=>assert.equal(exists(missing),null));
test('missing profile label',()=>assert.equal(label(missing),'Profile completion is not available for this save. Existing data preserved.'));
for(const [name,x] of [['pending',pending],['occupied',occupied],['profile missing',missing]]){
 test(name+' blocks other create',()=>assert.equal(create(pair(x,absent),'clock'),false));
 test(name+' blocks other cold admission',()=>assert.equal(canOpen(pair(x,ready),'clock'),false));
 test(name+' blocks menu Continue',()=>assert.equal(resume(pair(x,ready)),null));
}
for(const [i,v] of [null,{}, {state:'ready',name:'',profileMissing:false},{state:'ready',name:'Jack',profileMissing:true},{state:'ready',name:null,profileMissing:false},{state:'ready',name:'Jack',profileMissing:false,owner:'PRIVATE'},{state:'bogus',name:'Jack',profileMissing:false}].entries()){
 test('invalid '+i,()=>assert.equal(project(v)?.state,'unavailable'));
}
test('two valid saves choose',()=>assert.equal(resume(pair(ready,ready)),'choose'));
test('existing active pending route unchanged',()=>assert.equal(resume(pair(pending,ready),'legacy',true),'legacy'));
test('legacy summary name unchanged',()=>assert.equal(label(readySummary({name:'Old'},false)),'Old'));
test('legacy summary creation unchanged',()=>assert.equal(create(pair(readySummary({name:'Old'},false),absent),'clock'),true));
test('unknown other world blocks cold open',()=>assert.equal(canOpen(pair({state:'unavailable',profile:null},ready),'clock'),false));
