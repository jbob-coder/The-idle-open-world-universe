import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {replayH1PrivateCheckpoint,verifyH1PrivateCheckpoint} from './h1_private_replay_review.mjs';

const scope={world_id:'W',epoch_id:'E1',actor_id:'P',policy_version:'fixture-v1'};
const trustedOrigin={...scope,initialization_id:'origin',activation_ms:0,current_hp:8,max_hp:10};
const event=(id,revision,x)=>({...scope,event_id:id,expected_revision:revision,...x});
const admittedEffects=[
 event('blocked',0,{kind:'coverage',from_ms:0,to_ms:3,gain:0}),
 event('damage',1,{kind:'damage',at_ms:3,loss:4}),
 event('rest',2,{kind:'coverage',from_ms:3,to_ms:5,gain:2}),
];
const args={trustedOrigin,admittedEffects};
test('private replay reconstructs scope, HP and watermark without applying policy',()=>{
 const checkpoint=replayH1PrivateCheckpoint(args);
 assert.deepEqual(checkpoint.origin,trustedOrigin);
 assert.deepEqual(checkpoint.state,{current_hp:6,max_hp:10,through_ms:5,revision:3,last_event_id:'rest'});
 assert.deepEqual(verifyH1PrivateCheckpoint({...args,checkpoint:JSON.parse(JSON.stringify(checkpoint))}),checkpoint);
 assert.notEqual(checkpoint.private_effects[0],admittedEffects[0]);
});
test('validly encoded but inconsistent snapshot or altered historical event is rejected',()=>{
 const checkpoint=replayH1PrivateCheckpoint(args);
 const bad=structuredClone(checkpoint);
 bad.state.current_hp=7;
 const bytes=JSON.stringify(bad),digest=createHash('sha256').update(bytes).digest('hex');
 const persisted=JSON.parse(JSON.stringify({bytes,digest}));
 assert.equal(createHash('sha256').update(persisted.bytes).digest('hex'),persisted.digest);
 assert.throws(()=>verifyH1PrivateCheckpoint({...args,checkpoint:JSON.parse(persisted.bytes)}),/checkpoint diverges/);
 const sameSummary=structuredClone(checkpoint);
 sameSummary.private_effects[0].event_id='forged-origin-event';
 assert.deepEqual(sameSummary.state,checkpoint.state);
 assert.throws(()=>verifyH1PrivateCheckpoint({...args,checkpoint:sameSummary}),/history diverges/);
 assert.equal(verifyH1PrivateCheckpoint({...args,checkpoint}).state.current_hp,6);
});
test('uncovered-time damage, duplicates and foreign scope fail closed',()=>{
 const checks=[
  [admittedEffects[0],{...admittedEffects[1],at_ms:4}],
  [admittedEffects[0],{...admittedEffects[1],event_id:'blocked'}],
  [admittedEffects[0],{...admittedEffects[1],actor_id:'NPC'}],
 ];
 for(const effects of checks)assert.throws(()=>replayH1PrivateCheckpoint({trustedOrigin,admittedEffects:effects}),/invalid/);
 assert.deepEqual(admittedEffects[1],event('damage',1,{kind:'damage',at_ms:3,loss:4}));
});
