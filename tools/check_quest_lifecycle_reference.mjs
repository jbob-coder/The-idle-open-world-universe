import test from 'node:test';
import assert from 'node:assert/strict';
import {projectQuestLifecycle as project,reviewAppointmentCompletion as attend} from './quest_lifecycle_reference.mjs';
import {MAX_TICK,toTick} from './world_calendar.mjs';
import {readFileSync} from 'node:fs';
import {conversationWindow} from './m1a_conversation.mjs';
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


// Existing synthetic NPC/greeting fixture, not a canonical appointment.
const fx=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic_agefree.review.json',import.meta.url),'utf8'));
const opening=toTick(fx.opening_civil),start=opening+60000,end=opening+120000;
const npc={opening_ms:opening,actor_id:fx.actor.id,world_id:scope.world_id,epoch_id:scope.epoch_id,location_id:fx.actor.initial_location_id,condition:fx.actor.condition,goals:fx.actor.goals,allocations:[]};
const greeting={world_id:npc.world_id,epoch_id:npc.epoch_id,recipient_id:npc.actor_id,visitor:'LOBBY-VISITOR',heard_action:'greeting',acquired_ms:opening};
const meetingOffer={...offer,offered_ms:opening,accept_by_ms:opening+30000};
const consent={...accept,kind:'appointment_accept',version:'appointment-review-v1',at_ms:opening+10000,complete_by_ms:end,counterparty_id:npc.actor_id,location_id:npc.location_id,starts_ms:start};
const schedule={...scope,version:'appointment-review-v1',accept_event_id:consent.event_id,consent_evidence_id:consent.evidence_id,counterparty_id:npc.actor_id,location_id:npc.location_id,starts_ms:start,ends_ms:end};
const attemptAt=t=>({...scope,kind:'appointment-attend',event_id:'ATTEND-1',evidence_id:'ACTUAL-MEETING-1',counterparty_id:npc.actor_id,location_id:npc.location_id,request_ms:t,resolution_ms:conversationWindow(opening,t).end});
const run=(attempt,subject=npc,prior=greeting,s=schedule,facts=[consent])=>attend(meetingOffer,facts,s,attempt,subject,prior);
test('appointment uses actual aligned occupancy and completion strictly before deadline',()=>{
 const a=run(attemptAt(start));assert.equal(a.projection.status,'completed');assert.equal(a.fact.at_ms,start+5000);
 assert.equal(a.conversation.occupied.start_ms,start);assert.equal(a.conversation.occupied.end_ms,start+5000);
 assert.deepEqual(project(meetingOffer,[consent,a.fact,a.fact],end+1000),project(meetingOffer,[consent,a.fact],end+1000));
 const b=run(attemptAt(end-10000));assert.equal(b.fact.at_ms,end-5000);
 for(const t of [start-1,end-9999,end-5000])assert.throws(()=>run(attemptAt(t)),/attendance window/);
 assert.throws(()=>run(attemptAt(end)),/lifecycle mismatch/);
 assert.equal(project(meetingOffer,[consent],end).status,'expired');
});
test('ordinary talk, fabricated schedule, wrong actor and unaligned end cannot complete',()=>{
 const a=attemptAt(start),snapshot=JSON.stringify([meetingOffer,consent,schedule,a,npc,greeting]);
 for(const patch of [{kind:'TALK'},{actor_id:'OTHER'},{world_id:'OTHER'},{epoch_id:'OTHER'},{instance_id:'OTHER'},{counterparty_id:'OTHER'},{location_id:'OTHER'},{evidence_id:''},{coins:10}])assert.throws(()=>run({...a,...patch}),/attempt/);
 for(const patch of [{consent_evidence_id:'OTHER'},{accept_event_id:'OTHER'},{ends_ms:end+1},{starts_ms:opening}])assert.throws(()=>run(a,npc,greeting,{...schedule,...patch}),/lifecycle mismatch/);
 assert.throws(()=>run({...a,resolution_ms:a.resolution_ms+1}),/attendance window/);
 assert.throws(()=>run(a,{...npc,epoch_id:'OTHER'}),/NPC scope/);
 assert.throws(()=>run(a,npc,{...greeting,recipient_id:'OTHER'}),/conversation authority/);
 assert.throws(()=>run({...a,event_id:consent.event_id}),/already used/);
 assert.equal(JSON.stringify([meetingOffer,consent,schedule,a,npc,greeting]),snapshot);
});
test('NPC work reservation refuses without completing or closing the appointment',()=>{
 const a=attemptAt(start),working={...npc,allocations:[{start_ms:start,end_ms:a.resolution_ms}]};
 const result=run(a,working);
 assert.equal(result.conversation.outcome,'refused');assert.equal(result.fact,null);assert.equal(result.projection.status,'accepted');
 assert.equal(result.projection.active_deadline_ms,end);assert.equal(project(meetingOffer,[consent],end).status,'expired');
 const later=run(attemptAt(start+10000));assert.equal(later.projection.status,'completed');
});

test('accepted schedule is reconstructed from consent; unapproved changes fail closed',()=>{
 const a=attemptAt(start),p=project(meetingOffer,[consent],start);
 assert.deepEqual(p.appointment,schedule);assert.ok(Object.isFrozen(p.appointment));
 assert.throws(()=>run(attemptAt(start-5000),npc,greeting,{...schedule,starts_ms:start-5000}),/consent/);
 assert.throws(()=>run(attemptAt(start+5000),npc,greeting,{...schedule,starts_ms:start+5000}),/consent/);
 for(const field of ['counterparty_id','location_id']){
  const other='OTHER',s={...schedule,[field]:other},at={...a,[field]:other},n={...npc,[field==='counterparty_id'?'actor_id':'location_id']:other};
  assert.throws(()=>run(at,n,greeting,s),/consent/);
 }
 const legacy={...accept,at_ms:consent.at_ms,complete_by_ms:end};
 assert.throws(()=>run(a,npc,greeting,schedule,[legacy]),/consent/);
 assert.throws(()=>project(meetingOffer,[consent,{...consent,starts_ms:start+1}],start),/divergent/);
 assert.throws(()=>project(meetingOffer,[{...consent,starts_ms:consent.at_ms-1}],start),/appointment acceptance/);
 assert.throws(()=>project(meetingOffer,[{...consent,version:'OTHER'}],start),/appointment acceptance/);
 assert.deepEqual(project(meetingOffer,[consent,consent],start),p);
 assert.equal(project(meetingOffer,[legacy],start).appointment,undefined);
});
test('generic resolution cannot bypass versioned appointment attendance',()=>{
 const a=run(attemptAt(start)),fact=a.fact;
 assert.equal(fact.kind,'appointment_resolve');assert.equal(a.projection.status,'completed');
 const generic={...scope,event_id:'BYPASS-1',kind:'resolve',at_ms:start+5000,evidence_id:'OTHER',outcome:'completed'};
 assert.throws(()=>project(meetingOffer,[consent,generic],start+5000),/appointment resolution/);
 for(const patch of [{accept_event_id:'OTHER'},{location_id:'OTHER'},{counterparty_id:'OTHER'},{request_ms:start-1},{occupied_start_ms:start-1},{version:'OTHER'},{outcome:'refused'}])
  assert.throws(()=>project(meetingOffer,[consent,{...fact,...patch}],start+5000),/appointment resolution/);
 assert.throws(()=>project(meetingOffer,[consent,{...fact,at_ms:end}],end),/terminal/);
 assert.deepEqual(project(meetingOffer,[consent,fact,fact],end),project(meetingOffer,[consent,fact],end));
 const cancelled={...scope,event_id:'CANCEL-1',kind:'close',at_ms:start,evidence_id:'NPC-CANCEL',reason:'cancelled'};
 assert.equal(project(meetingOffer,[consent,cancelled],end).status,'closed');
 assert.deepEqual(project(meetingOffer,[consent,cancelled],end).appointment,schedule);
});
