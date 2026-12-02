import test from 'node:test';
import assert from 'node:assert/strict';
import {bindH1ToCommittedWorldWindow} from './h1_committed_world_window_review.mjs';
const scope={world_id:'W',epoch_id:'E1',actor_id:'P',policy_version:'fixture'};
const origin={...scope,initialization_id:'origin',activation_ms:0,current_hp:8,max_hp:10};
const event=(event_id,expected_revision,details)=>({...scope,event_id,expected_revision,...details});
const cover=(id,rev,from_ms,to_ms,gain)=>event(id,rev,{kind:'coverage',from_ms,to_ms,gain});
const prefix=[cover('opening',0,0,3,0)];
const verifiedCommit={world_id:'W',epoch_id:'E1',command_id:'world-9',before_revision:8,after_revision:9,start_ms:3,end_ms:8};
const sameTickDamage=event('damage',2,{kind:'damage',at_ms:5,loss:3});
const batch={world_id:'W',epoch_id:'E1',command_id:'world-9',before_revision:8,after_revision:9,effects:[
 cover('pre-effect',1,3,5,0),sameTickDamage,cover('post-effect',3,5,8,2),
]};
const run=(changes={})=>bindH1ToCommittedWorldWindow({verifiedCommit,trustedOrigin:origin,admittedPrefix:prefix,admittedBatch:batch,...changes});
test('complete admitted coverage binds to exact commit while subject and world revisions stay separate',()=>{
 const out=run();
 assert.equal(out.command_id,'world-9');
 assert.equal(out.world_revision,9);
 assert.deepEqual(out.checkpoint.state,{current_hp:7,max_hp:10,through_ms:8,revision:4,last_event_id:'post-effect'});
 assert.deepEqual(run(),out);
});
test('cannot omit no-recovery coverage, overrun the window or start with an unadvanced prefix',()=>{
 const effects=batch.effects;
 assert.throws(()=>run({admittedBatch:{...batch,effects:effects.slice(0,2)}}),/differs from committed world window/);
 assert.throws(()=>run({admittedBatch:{...batch,effects:[...effects.slice(0,2),{...effects[2],to_ms:9}]}}),/differs from committed world window/);
 assert.throws(()=>run({admittedPrefix:[]}),/does not cover world start/);
});
test('adjacent time and same actor are not enough to admit a different world commit',()=>{
 for(const admittedBatch of [{...batch,command_id:'other'},{...batch,epoch_id:'E2'},{...batch,after_revision:10}]){
  assert.throws(()=>run({admittedBatch}),/not bound/);
 }
 assert.throws(()=>run({verifiedCommit:{...verifiedCommit,before_revision:7}}),/invalid verified world commit/);
 assert.throws(()=>run({admittedBatch:{...batch,effects:[batch.effects[0],{...sameTickDamage,at_ms:6},batch.effects[2]]}}),/invalid instantaneous effect/);
});
