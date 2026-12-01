import test from 'node:test';
import assert from 'node:assert/strict';
import {projectActorOccupancy as project} from './actor_occupancy_reference.mjs';
import {MAX_TICK} from './world_calendar.mjs';
const scope={world_id:'W',epoch_id:'E1'};
const activity=(key,kind,start,end,ids)=>({...scope,activity_id:key,event_id:'EV-'+key,kind,start_ms:start,end_ms:end,
 participants:ids.map(actor_id=>({actor_id,authority_evidence_id:'AUTH-'+key+'-'+actor_id}))});
test('work travel and conversation may meet at exact boundaries',()=>{
 const a=activity('A','work',0,5,['NPC']),b=activity('B','travel',0,5,['P']),c=activity('C','conversation',5,10,['P','NPC']);
 const result=project(scope,[c,b,a],10);
 assert.equal(result.actor_count,2);assert.deepEqual(result.activities.map(x=>x.activity_id),['A','B','C']);
 assert.deepEqual(project(scope,[a,c,b],10),result);
});
test('exclusive conversation rejects any overlapping work on either participant',()=>{
 const c=activity('C','conversation',5,10,['P','NPC']);
 for(const actor of ['P','NPC'])for(const [start,end] of [[0,6],[5,6],[9,11],[4,12],[5,10]]){
  const w=activity('W','work',start,end,[actor]);
  assert.throws(()=>project(scope,[c,w],12),/overlapping/);
 }
});
test('independent actors can work concurrently, disjoint conversation is valid',()=>{
 const a=activity('A','work',0,10,['X']),b=activity('B','conversation',0,10,['P','NPC']);
 assert.equal(project(scope,[a,b],10).actor_count,3);
});
test('same actor cannot occupy two simultaneous conversations or travel and work',()=>{
 assert.throws(()=>project(scope,[activity('A','conversation',0,5,['P','N']),activity('B','conversation',1,5,['N','X'])],5),/overlap/);
 assert.throws(()=>project(scope,[activity('A','travel',0,5,['P']),activity('B','work',1,5,['P'])],5),/overlap/);
});
test('conversation requires two distinct participants with distinct authority references',()=>{
 const a=activity('A','conversation',0,5,['P','N']);
 assert.throws(()=>project(scope,[{...a,participants:[a.participants[0]]}],5),/activity/);
 assert.throws(()=>project(scope,[{...a,participants:[a.participants[0],{...a.participants[1],actor_id:'P'}]}],5),/duplicate/);
 assert.throws(()=>project(scope,[{...a,participants:[a.participants[0],{...a.participants[1],authority_evidence_id:a.participants[0].authority_evidence_id}]}],5),/shared/);
 assert.throws(()=>project(scope,[{...a,participants:[a.participants[0],{actor_id:'N'}]}],5),/authority/);
});
test('retry same event is idempotent independent of participant order',()=>{
 const a=activity('A','conversation',0,5,['P','N']);
 assert.deepEqual(project(scope,[a,{...a,participants:[...a.participants].reverse()}],5),project(scope,[a],5));
 assert.throws(()=>project(scope,[a,{...a,end_ms:6}],6),/divergent/);
 assert.throws(()=>project(scope,[a,{...a,event_id:'OTHER'}],5),/duplicate activity/);
});
test('foreign and future activities are refused, no inferred consent or reservations',()=>{
 const a=activity('A','work',0,5,['P']);
 for(const field of ['world_id','epoch_id'])assert.throws(()=>project(scope,[{...a,[field]:'OTHER'}],5),/activity/);
 assert.throws(()=>project(scope,[a],4),/activity/);
 assert.throws(()=>project(scope,[{...a,kind:'appointment'}],5),/activity/);
 assert.throws(()=>project(scope,[{...a,extra:true}],5),/activity/);
});
test('time validation and upper calendar boundary',()=>{
 assert.deepEqual(project(scope,[],MAX_TICK),{activities:[],actor_count:0});
 assert.throws(()=>project(scope,[],MAX_TICK+1),/clock/);
 for(const [start,end] of [[-1,5],[5,5],[6,5],[0,1.5],[MAX_TICK,MAX_TICK+1]])assert.throws(()=>project(scope,[activity('A','travel',start,end,['P'])],MAX_TICK),/activity/);
 assert.equal(project(scope,[activity('A','travel',MAX_TICK-1,MAX_TICK,['P'])],MAX_TICK).activities.length,1);
});
test('detached frozen projection and unchanged inputs even on conflict',()=>{
 const a=activity('A','conversation',0,5,['P','N']),b=activity('B','work',0,5,['N']);
 const before=JSON.stringify([a,b]);
 assert.throws(()=>project(scope,[a,b],5),/overlap/);assert.equal(JSON.stringify([a,b]),before);
 const result=project(scope,[a],5);
 assert.equal(Object.isFrozen(result.activities[0].participants[0]),true);
 assert.equal(Object.isFrozen(result.activities),true);
 a.participants[0].authority_evidence_id='EDITED';
 assert.equal(result.activities[0].participants.find(p=>p.actor_id==='P').authority_evidence_id,'AUTH-A-P');
});
test('long ordered histories and one late conflict',()=>{
 const rows=Array.from({length:3000},(_,i)=>activity('A-'+i,'work',i*5,(i+1)*5,['NPC']));
 assert.equal(project(scope,rows,15000).activities.length,3000);
 assert.throws(()=>project(scope,[...rows,activity('CONFLICT','conversation',14999,15000,['NPC','P'])],15000),/overlap/);
});
