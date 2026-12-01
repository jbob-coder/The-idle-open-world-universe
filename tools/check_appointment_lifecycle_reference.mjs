import test from 'node:test';
import assert from 'node:assert/strict';
import {projectAppointmentLifecycle} from './appointment_lifecycle_reference.mjs';
const scope={world_id:'W',epoch_id:'E'};
const appointment={...scope,appointment_id:'A',agreement_event_id:'AGREE',agreed_ms:10,start_ms:100,end_ms:120,location_id:'LOBBY',participants:[{actor_id:'P',consent_evidence_id:'CP'},{actor_id:'N',consent_evidence_id:'CN'}]};
const act=(id,start,end,people=['N','P'],kind='conversation')=>({...scope,activity_id:id,event_id:'EV-'+id,kind,start_ms:start,end_ms:end,participants:people.map(actor_id=>({actor_id,authority_evidence_id:'AUTH-'+id+'-'+actor_id}))});
const attend=a=>({...scope,appointment_id:'A',kind:'attend',event_id:a.event_id,activity_id:a.activity_id,location_id:'LOBBY',at_ms:a.end_ms});
const cancel=(at_ms=80)=>({...scope,appointment_id:'A',kind:'cancel',event_id:'CANCEL',at_ms,actor_id:'N',authority_evidence_id:'WITHDRAW'});
const p=(now,facts=[],activities=[],a=appointment)=>projectAppointmentLifecycle(a,facts,activities,now);
test('one fictional clock controls scheduled, due and missed; no invented event',()=>{
 assert.equal(p(99).status,'scheduled');assert.equal(p(100).status,'due');assert.equal(p(119).status,'due');
 const missed=p(120);assert.equal(missed.status,'missed');assert.equal(missed.terminal_ms,120);assert.equal(missed.terminal_event_id,null);
});
test('early completed encounter is retained without fulfilling appointment',()=>{
 const early=act('EARLY',50,55);const v=p(55,[attend(early)],[early]);assert.equal(v.status,'scheduled');
 assert.deepEqual(v.early_activity_ids,['EARLY']);assert.equal(v.fulfillment_activity_id,null);
 assert.equal(p(120,[attend(early)],[early]).status,'missed');
});
test('early encounter and later actual attendance coexist; exact replay is idempotent',()=>{
 const early=act('EARLY',50,55),later=act('MEET',100,105),f=[attend(early),attend(later)];
 const v=p(130,f,[early,later]);assert.equal(v.status,'completed');assert.equal(v.fulfillment_activity_id,'MEET');
 assert.deepEqual(v.early_activity_ids,['EARLY']);assert.equal(v.terminal_event_id,'EV-MEET');
 assert.deepEqual(p(130,[...f,f[0],f[1]],[early,later,early]),v);
});
test('half-open attendance permits ending at deadline, but not starting at deadline or crossing window',()=>{
 const at=act('MEET',115,120);assert.equal(p(120,[attend(at)],[at]).status,'completed');
 for(const a of [act('LATE',120,125),act('CROSS',99,105),act('OVER',118,121)])assert.throws(()=>p(130,[attend(a)],[a]),/outside appointment window/);
});
test('actual completed occupancy is necessary; other participants, location and work cannot fulfill',()=>{
 const a=act('MEET',100,105);assert.throws(()=>p(110,[attend(a)],[]),/matching conversation/);
 for(const bad of [act('MEET',100,105,['P','X']),act('MEET',100,105,['P'],'work')])assert.throws(()=>p(110,[attend(bad)],[bad]),/matching conversation/);
 assert.throws(()=>p(110,[{...attend(a),location_id:'OTHER'}],[a]),/matching conversation/);
 assert.throws(()=>p(110,[{...attend(a),at_ms:106}],[a]),/matching conversation/);
});
test('overlapping exclusive work rejects the appointment projection atomically',()=>{
 const a=act('MEET',100,105),w=act('WORK',101,104,['N'],'work'),before=JSON.stringify([a,w]);
 assert.throws(()=>p(110,[attend(a)],[a,w]),/overlapping exclusive/);assert.equal(JSON.stringify([a,w]),before);
});
test('actual cancellation by either participant prevents later fulfillment without penalty',()=>{
 const c=cancel();const v=p(130,[c,c]);assert.equal(v.status,'cancelled');assert.equal(v.terminal_ms,80);
 const a=act('MEET',100,105);assert.throws(()=>p(130,[c,attend(a)],[a]),/after terminal/);
 assert.throws(()=>p(130,[cancel(120)]),/invalid appointment cancellation/);
 assert.throws(()=>p(100,[{...c,actor_id:'X'}]),/invalid appointment cancellation/);
});
test('no consent inference, foreign scope or future facts',()=>{
 for(const a of [{...appointment,participants:[appointment.participants[0],appointment.participants[0]]},{...appointment,participants:[appointment.participants[0],{actor_id:'N',consent_evidence_id:'CP'}]},{...appointment,start_ms:10}])assert.throws(()=>p(100,[],[],a));
 assert.throws(()=>p(70,[cancel(80)]),/scope or time/);
 assert.throws(()=>p(100,[{...cancel(),epoch_id:'E2'}]),/scope or time/);
});
test('reject divergent replay, out-of-order facts and event aliases',()=>{
 const a=act('EARLY',50,55),f=attend(a);
 assert.throws(()=>p(90,[f,{...f,location_id:'OTHER'}],[a]),/divergent appointment event/);
 assert.throws(()=>p(90,[cancel(80),f],[a]),/after terminal/);
 assert.throws(()=>p(90,[{...cancel(),event_id:a.event_id}],[a]),/invalid appointment cancellation/);
 assert.throws(()=>p(90,[],[a],{...appointment,agreement_event_id:a.event_id}),/aliases activity/);
});
test('projection is immutable and does not disclose unadmitted events',()=>{
 const a=act('EARLY',50,55),unrelated=act('OTHER',70,75,['X','Y']);
 const v=p(90,[attend(a)],[a,unrelated]);assert.deepEqual(v.early_activity_ids,['EARLY']);
 assert.ok(Object.isFrozen(v)&&Object.isFrozen(v.participants)&&Object.isFrozen(v.participants[0]));
 assert.ok(!JSON.stringify(v).includes('OTHER'));assert.deepEqual(p(90,[attend(a)],[a]),v);
});
