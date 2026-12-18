import test from 'node:test';
import assert from 'node:assert/strict';
import {projectBalanceEvidence} from './balance_status_evidence.mjs';
function frame(basic=3,control=1){
 const sessions=basic+control,total_ms=sessions*60000,foundation_sessions=Math.min(basic,3);
 return {actor:'FIX-P',revision:sessions,practice:{total_ms,sessions,foundation_sessions,control_sessions:control,today_ms:total_ms,last_seven_days_ms:total_ms,distinct_days:sessions?1:0},activity:{balance_practice_ms:total_ms,balance_sessions:sessions,balance_foundation_sessions:foundation_sessions,balance_control_sessions:control}};
}
test('verified empty history is zero, not unavailable',()=>{assert.deepEqual(projectBalanceEvidence(frame(0,0)),{sessions:0,totalMs:0,todayMs:0,foundationSessions:0,foundationRequired:3,controlSessions:0,course:null});});
test('verified completed practice remains separate from growth',()=>{const f=frame(),before=JSON.stringify(f),r=projectBalanceEvidence(f);assert.deepEqual(r,{sessions:4,totalMs:240000,todayMs:240000,foundationSessions:3,foundationRequired:3,controlSessions:1,course:null});assert.ok(Object.isFrozen(r));assert.equal(JSON.stringify(f),before);assert.equal(Object.hasOwn(r,'value'),false);assert.equal(Object.hasOwn(r,'xp'),false);});
test('pending and busy state never publish stale practice evidence',()=>{for(const state of [{busy:true},{pending:true},{busy:true,pending:true}])assert.equal(projectBalanceEvidence(frame(),state),null);});
test('foreign, absent or inconsistent projections fail closed',()=>{for(const f of [null,{...frame(),actor:'OTHER'},{...frame(),revision:3},{...frame(),practice:null},{...frame(),activity:null},{...frame(),activity:{...frame().activity,balance_sessions:99}}])assert.equal(projectBalanceEvidence(f),null);});
test('impossible counts, times and early controlled practice rejected',()=>{for(const patch of [{total_ms:1},{sessions:Infinity},{today_ms:-1},{last_seven_days_ms:0},{distinct_days:0},{foundation_sessions:2},{control_sessions:5}]){const f=frame();Object.assign(f.practice,patch);assert.equal(projectBalanceEvidence(f),null);}assert.equal(projectBalanceEvidence(frame(2,1)),null);});

test('foundation, control spacing and actual choice admission remain separate',()=>{
 const f=frame(2,0);
 f.activity.control_spacing_remaining_ms=0;
 f.choices=[{id:'TRAIN_BALANCE-2',label:'Practise balance for one minute'}];
 const before=JSON.stringify(f);
 assert.deepEqual(projectBalanceEvidence(f).course,{foundationComplete:false,remainingMs:0,nextAction:f.choices[0].label});
 assert.equal(JSON.stringify(f),before);
 const g=frame(3,1);g.activity.control_spacing_remaining_ms=30000;g.choices=[{id:'TRAIN_CONTROL-4',label:'Practise controlled weight shifts for one minute'}];
 assert.deepEqual(projectBalanceEvidence(g).course,{foundationComplete:true,remainingMs:30000,nextAction:null});
 g.activity.control_spacing_remaining_ms=0;
 assert.equal(projectBalanceEvidence(g).course.nextAction,g.choices[0].label);
 for(const choices of [[],[{...g.choices[0],id:'TRAIN_CONTROL-3'}],[g.choices[0],g.choices[0]],[{id:'TRAIN_BALANCE-4',label:'Basic practice'}]])assert.equal(projectBalanceEvidence({...g,choices}).course.nextAction,null);
 for(const remaining of [-1,60001,Infinity,null])assert.equal(projectBalanceEvidence({...g,activity:{...g.activity,control_spacing_remaining_ms:remaining}}).course,null);
 assert.equal(projectBalanceEvidence({...f,activity:{...f.activity,control_spacing_remaining_ms:1}}).course,null);
 assert.equal(projectBalanceEvidence(g,{pending:true}),null);
});
