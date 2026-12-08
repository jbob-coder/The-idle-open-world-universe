import test from 'node:test';
import assert from 'node:assert/strict';
import {projectBalanceEvidence} from './balance_status_evidence.mjs';
function frame(basic=3,control=1){
 const sessions=basic+control,total_ms=sessions*60000,foundation_sessions=Math.min(basic,3);
 return {actor:'FIX-P',revision:sessions,practice:{total_ms,sessions,foundation_sessions,control_sessions:control,today_ms:total_ms,last_seven_days_ms:total_ms,distinct_days:sessions?1:0},activity:{balance_practice_ms:total_ms,balance_sessions:sessions,balance_foundation_sessions:foundation_sessions,balance_control_sessions:control}};
}
test('verified empty history is zero, not unavailable',()=>{assert.deepEqual(projectBalanceEvidence(frame(0,0)),{sessions:0,totalMs:0,todayMs:0,foundationSessions:0,foundationRequired:3,controlSessions:0});});
test('verified completed practice remains separate from growth',()=>{const f=frame(),before=JSON.stringify(f),r=projectBalanceEvidence(f);assert.deepEqual(r,{sessions:4,totalMs:240000,todayMs:240000,foundationSessions:3,foundationRequired:3,controlSessions:1});assert.ok(Object.isFrozen(r));assert.equal(JSON.stringify(f),before);assert.equal(Object.hasOwn(r,'value'),false);assert.equal(Object.hasOwn(r,'xp'),false);});
test('pending and busy state never publish stale practice evidence',()=>{for(const state of [{busy:true},{pending:true},{busy:true,pending:true}])assert.equal(projectBalanceEvidence(frame(),state),null);});
test('foreign, absent or inconsistent projections fail closed',()=>{for(const f of [null,{...frame(),actor:'OTHER'},{...frame(),revision:3},{...frame(),practice:null},{...frame(),activity:null},{...frame(),activity:{...frame().activity,balance_sessions:99}}])assert.equal(projectBalanceEvidence(f),null);});
test('impossible counts, times and early controlled practice rejected',()=>{for(const patch of [{total_ms:1},{sessions:Infinity},{today_ms:-1},{last_seven_days_ms:0},{distinct_days:0},{foundation_sessions:2},{control_sessions:5}]){const f=frame();Object.assign(f.practice,patch);assert.equal(projectBalanceEvidence(f),null);}assert.equal(projectBalanceEvidence(frame(2,1)),null);});
