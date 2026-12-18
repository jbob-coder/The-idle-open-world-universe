import test from 'node:test';
import assert from 'node:assert/strict';
import {previewOpenDecision,previewGatewayOptions} from './preview_modes.mjs';
const decide=(patch={})=>previewOpenDecision({activeMode:null,pending:false,targetMode:'clock',operation:'create',exists:false,...patch});
test('explicit mode uses matching seed and scheduler setting',()=>{
 assert.deepEqual(previewGatewayOptions('legacy'),{seed:'M1A-FIXTURE-v1',npcClock:false});
 assert.deepEqual(previewGatewayOptions('clock'),{seed:'M1A-FIXTURE-clock-v1',npcClock:true});
 assert.throws(()=>previewGatewayOptions('invalid'));
});
test('creation never replaces existing or unknown saves',()=>{
 assert.equal(decide(),'create');for(const exists of [true,null,undefined])assert.equal(decide({exists}),'deny');
 assert.equal(decide({activeMode:'clock'}),'deny');
});
test('open requires existing target or same active host',()=>{
 assert.equal(decide({operation:'open',exists:true}),'open');
 assert.equal(decide({operation:'open',exists:false}),'deny');
 assert.equal(decide({operation:'open',activeMode:'clock',pending:true,exists:true}),'resume');
});
test('pending action fences switching but permits resuming same host',()=>{
 assert.equal(decide({activeMode:'legacy',pending:true}),'deny');
 assert.equal(decide({activeMode:'legacy',pending:true,operation:'open',exists:true}),'deny');
 assert.equal(decide({activeMode:'clock',pending:true,targetMode:'legacy',operation:'open',exists:true}),'deny');
 assert.equal(decide({activeMode:'clock',targetMode:'legacy',operation:'open',exists:true}),'open');
});
