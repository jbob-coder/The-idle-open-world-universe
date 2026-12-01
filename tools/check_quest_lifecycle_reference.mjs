import test from 'node:test';
import assert from 'node:assert/strict';
import {projectQuestLifecycle as project} from './quest_lifecycle_reference.mjs';
import {MAX_TICK} from './world_calendar.mjs';
const scope={world_id:'FIX-WORLD',epoch_id:'E1',actor_id:'FIX-P',instance_id:'Q-1'};
const offer={...scope,definition_id:'MEETING',offer_event_id:'OFFER-1',offered_ms:100,accept_by_ms:200,prior_instance_id:null};
const accept={...scope,event_id:'ACCEPT-1',kind:'accept',at_ms:199,evidence_id:'ADMITTED-1',complete_by_ms:300};
const resolve={...scope,event_id:'DONE-1',kind:'resolve',at_ms:299,evidence_id:'ACTUAL-1',outcome:'completed'};
const close={...scope,event_id:'CLOSE-1',kind:'close',at_ms:150,evidence_id:'LOSS-1',reason:'eligibility_lost'};
test('available deadline is exclusive; repeated read never mutates offer',()=>{
 const before=JSON.stringify(offer);
 assert.equal(project(offer,[],199).status,'available');
 const end=project(offer,[],200);
 assert.equal(end.status,'expired');assert.equal(end.terminal_ms,200);
 assert.equal(end.active_deadline_ms,null);assert.equal(JSON.stringify(offer),before);
 assert.deepEqual(project(offer,[],1000),end);
});
test('accept at or after deadline fails; one tick before is admitted',()=>{
 for(const t of [200,201])assert.throws(()=>project(offer,[{...accept,at_ms:t}],t),/terminal/);
 assert.equal(project(offer,[accept],199).status,'accepted');
});
test('acceptance has independent completion deadline',()=>{
 assert.equal(project(offer,[accept],200).status,'accepted');
 assert.equal(project(offer,[accept],299).active_deadline_ms,300);
 const expired=project(offer,[accept],400);
 assert.equal(expired.status,'expired');assert.equal(expired.terminal_ms,300);
 assert.throws(()=>project(offer,[accept,{...resolve,at_ms:300}],300),/terminal/);
 assert.equal(project(offer,[accept,resolve],1000).status,'completed');
});
test('nonexpiring offer may close on actual loss of eligibility',()=>{
 const o={...offer,accept_by_ms:null};
 assert.equal(project(o,[],MAX_TICK).status,'available');
 const ended=project(o,[close],MAX_TICK);
 assert.equal(ended.status,'closed');assert.equal(ended.terminal_ms,150);
 assert.equal(ended.terminal_evidence_id,'LOSS-1');
 assert.throws(()=>project(o,[close,accept],300),/terminal/);
});
test('nonexpiring completion is not expired by wall time or long fictional time',()=>{
 const a={...accept,complete_by_ms:null};
 assert.equal(project(offer,[a],MAX_TICK).status,'accepted');
 assert.equal(project(offer,[a,resolve],MAX_TICK).status,'completed');
});
test('resolution requires accepted opportunity and actual evidence identity',()=>{
 assert.throws(()=>project(offer,[{...resolve,at_ms:150}],150),/resolution/);
 assert.throws(()=>project(offer,[accept,{...resolve,evidence_id:''}],300),/scope/);
 for(const outcome of ['refused','failed_actual']){
  const ended=project(offer,[accept,{...resolve,outcome}],300);
  assert.equal(ended.status,'closed');assert.equal(ended.terminal_reason,outcome);
 }
});
test('exact event replay is idempotent even after terminal result; divergent ID rejected',()=>{
 assert.deepEqual(project(offer,[accept,resolve,accept,resolve],300),project(offer,[accept,resolve],300));
 assert.throws(()=>project(offer,[accept,{...accept,evidence_id:'OTHER'}],200),/divergent/);
 assert.throws(()=>project(offer,[accept,{...resolve,event_id:accept.event_id}],300),/divergent/);
});
test('foreign instance and future or reversed facts rejected',()=>{
 for(const field of Object.keys(scope))assert.throws(()=>project(offer,[{...accept,[field]:'FOREIGN'}],200),/scope/);
 assert.throws(()=>project(offer,[accept],198),/scope/);
 assert.throws(()=>project(offer,[accept,{...close,at_ms:198}],300),/order/);
});
test('recurrence is a distinct admission, never reopening an expired instance',()=>{
 const expired=project(offer,[],300);
 const next={...offer,instance_id:'Q-2',prior_instance_id:'Q-1',offer_event_id:'OFFER-2',offered_ms:400,accept_by_ms:500};
 assert.equal(expired.status,'expired');assert.equal(project(next,[],400).status,'available');
 assert.throws(()=>project(next,[accept],450),/scope/);
 assert.throws(()=>project({...next,prior_instance_id:'Q-2'},[],400),/offer/);
});
test('invalid deadlines, unsafe clocks and malformed or unknown events fail closed',()=>{
 for(const deadline of [100,99,-1,MAX_TICK+1,'200'])assert.throws(()=>project({...offer,accept_by_ms:deadline},[],100),/offer/);
 assert.throws(()=>project(offer,[],99),/offer/);
 assert.throws(()=>project(offer,[{...accept,complete_by_ms:199}],199),/acceptance/);
 assert.throws(()=>project(offer,[{...accept,kind:'reward'}],199),/kind/);
 assert.throws(()=>project(offer,[{...accept,coins:10}],199),/scope/);
 assert.throws(()=>project(offer,[{...accept,event_id:'OFFER-1'}],199),/scope/);
});
test('acceptance and terminal provenance are retained; inferred expiry never invents an event',()=>{
 const ended=project(offer,[accept,resolve],400);
 assert.equal(ended.accepted_event_id,'ACCEPT-1');
 assert.equal(ended.acceptance_evidence_id,'ADMITTED-1');
 assert.equal(ended.terminal_event_id,'DONE-1');
 assert.equal(ended.terminal_evidence_id,'ACTUAL-1');
 const expired=project(offer,[accept],400);
 assert.equal(expired.accepted_event_id,'ACCEPT-1');
 assert.equal(expired.terminal_event_id,null);
 assert.equal(expired.terminal_evidence_id,null);
 assert.equal(project(offer,[close],200).terminal_event_id,'CLOSE-1');
});
