import test from 'node:test';
import assert from 'node:assert/strict';
import {projectQuestRegistry as board} from './quest_registry_reference.mjs';
import {MAX_TICK} from './world_calendar.mjs';
const scope={world_id:'W',epoch_id:'E1',actor_id:'P'};
function item(key,{start=100,deadline=200,prior=null,definition='MEETING',facts=[]}={}){
 return {offer:{...scope,instance_id:key,definition_id:definition,offer_event_id:'OFFER-'+key,
   offered_ms:start,accept_by_ms:deadline,prior_instance_id:prior},facts};
}
const event=(q,key,kind,at,extra)=>({...scope,instance_id:q.offer.instance_id,event_id:key,kind,at_ms:at,evidence_id:'EVID-'+key,...extra});
test('empty registry and clock validation',()=>{
 assert.deepEqual(board(scope,[],100),{active:[],history:[],deadlines:[]});
 for(const now of [-1,1.5,MAX_TICK+1])assert.throws(()=>board(scope,[],now),/scope or clock/);
 assert.throws(()=>board({...scope,seed:'private'},[],100),/scope/);
});
test('multiple deadlines ordered by urgency with deterministic ties and phase',()=>{
 const a=item('Q-A',{deadline:300}),b=item('Q-B',{deadline:300}),c=item('Q-C',{deadline:400}),d=item('Q-D',{deadline:null});
 c.facts.push(event(c,'ACCEPT-C','accept',110,{complete_by_ms:250}));
 const b1=board(scope,[b,d,c,a],120);
 assert.deepEqual(b1.deadlines.map(x=>[x.instance_id,x.phase,x.deadline_ms,x.remaining_ms]),
 [['Q-C','completion',250,130],['Q-A','acceptance',300,180],['Q-B','acceptance',300,180]]);
 assert.deepEqual(board(scope,[a,c,b,d],120),b1);
 assert.equal(b1.active.length,4);assert.equal(b1.history.length,0);
});
test('deadlines expire on fictional time boundaries and never produce automatic offers',()=>{
 const a=item('Q-A',{deadline:200}),b=item('Q-B',{deadline:null});
 assert.equal(board(scope,[a,b],199).deadlines[0].remaining_ms,1);
 const at=board(scope,[a,b],200);
 assert.equal(at.deadlines.length,0);assert.equal(at.history[0].status,'expired');
 assert.equal(at.history[0].terminal_ms,200);assert.equal(at.active.length,1);
 assert.deepEqual(board(scope,[a,b],MAX_TICK),at);
});
test('recurrence retains old expired instance and creates only explicitly admitted new instance',()=>{
 const a=item('Q-A'),b=item('Q-B',{start:200,deadline:300,prior:'Q-A'});
 const before=JSON.stringify([a,b]);
 const state=board(scope,[b,a],250);
 assert.equal(state.history[0].instance_id,'Q-A');assert.equal(state.active[0].instance_id,'Q-B');
 assert.equal(state.active[0].prior_instance_id,'Q-A');assert.equal(JSON.stringify([a,b]),before);
});
test('unavailable predecessor, foreign definition, or premature recurrence rejected',()=>{
 const a=item('Q-A'),b=item('Q-B',{start:199,deadline:300,prior:'Q-A'});
 assert.throws(()=>board(scope,[b],250),/lineage/);
 assert.throws(()=>board(scope,[a,b],250),/lineage/);
 const c=item('Q-C',{start:200,deadline:300,prior:'Q-A',definition:'OTHER'});
 assert.throws(()=>board(scope,[a,c],250),/lineage/);
});
test('completed predecessor cannot recur under missed-opportunity reference policy',()=>{
 const a=item('Q-A');
 a.facts=[event(a,'ACCEPT-A','accept',110,{complete_by_ms:null}),event(a,'DONE-A','resolve',120,{outcome:'completed'})];
 const b=item('Q-B',{start:130,deadline:300,prior:'Q-A'});
 assert.throws(()=>board(scope,[a,b],150),/lineage/);
});
test('explicitly closed predecessor may recur at closure; no branching or lost history',()=>{
 const a=item('Q-A',{deadline:null});
 a.facts=[event(a,'CLOSE-A','close',130,{reason:'counterparty_unavailable'})];
 const b=item('Q-B',{start:130,deadline:200,prior:'Q-A'});
 const c=item('Q-C',{start:130,deadline:300,prior:'Q-A'});
 assert.equal(board(scope,[a,b],150).history[0].terminal_evidence_id,'EVID-CLOSE-A');
 assert.throws(()=>board(scope,[a,b,c],150),/multiple successors/);
 const d=item('Q-D',{start:200,deadline:300,prior:'Q-B'});
 const chain=board(scope,[d,b,a],250);
 assert.deepEqual(chain.history.map(s=>s.instance_id),['Q-A','Q-B']);assert.equal(chain.active[0].instance_id,'Q-D');
});
test('equal-time closed lineage cycles rejected explicitly',()=>{
 const a=item('Q-A',{start:100,deadline:null,prior:'Q-B'}),b=item('Q-B',{start:100,deadline:null,prior:'Q-A'});
 a.facts=[event(a,'CLOSE-A','close',100,{reason:'cancelled'})];
 b.facts=[event(b,'CLOSE-B','close',100,{reason:'cancelled'})];
 assert.throws(()=>board(scope,[a,b],100),/cyclic/);
});
test('duplicate instances and cross-instance event IDs cannot alias another quest',()=>{
 const a=item('Q-A'),b=item('Q-B');
 assert.throws(()=>board(scope,[a,a],150),/duplicate quest instance/);
 b.offer.offer_event_id=a.offer.offer_event_id;
 assert.throws(()=>board(scope,[a,b],150),/cross-instance/);
 b.offer.offer_event_id='OFFER-Q-B';
 a.facts=[event(a,'ACCEPT-SAME','accept',110,{complete_by_ms:null})];
 b.facts=[event(b,'ACCEPT-SAME','accept',110,{complete_by_ms:null})];
 assert.throws(()=>board(scope,[a,b],150),/cross-instance/);
});
test('exact event retry remains idempotent within one instance, divergent replay rejected',()=>{
 const a=item('Q-A'),f=event(a,'ACCEPT-A','accept',110,{complete_by_ms:180});
 a.facts=[f];const first=board(scope,[a],150);a.facts.push({...f});
 assert.deepEqual(board(scope,[a],150),first);
 a.facts.push({...f,complete_by_ms:181});assert.throws(()=>board(scope,[a],150),/divergent/);
});
test('foreign scopes and future offers or facts fail without changing input',()=>{
 const a=item('Q-A'),b=item('Q-B',{start:300,deadline:null});
 assert.throws(()=>board(scope,[a,b],200),/offer or clock/);
 for(const field of Object.keys(scope)){
   const alien={...a,offer:{...a.offer,[field]:'ALIEN'}};
   assert.throws(()=>board(scope,[alien],150),/foreign/);
 }
 a.facts=[event(a,'ACCEPT-A','accept',160,{complete_by_ms:null})];
 const bytes=JSON.stringify(a);assert.throws(()=>board(scope,[a],150),/scope/);
 assert.equal(JSON.stringify(a),bytes);
});
test('completion removes notification while preserving actual result provenance',()=>{
 const a=item('Q-A');
 a.facts=[event(a,'ACCEPT-A','accept',110,{complete_by_ms:180}),event(a,'DONE-A','resolve',170,{outcome:'completed'})];
 const state=board(scope,[a],180);
 assert.deepEqual(state.deadlines,[]);assert.equal(state.history[0].terminal_evidence_id,'EVID-DONE-A');
 assert.equal(state.history[0].terminal_event_id,'DONE-A');assert.equal(state.history[0].status,'completed');
 assert.equal(Object.isFrozen(state),true);assert.equal(Object.isFrozen(state.history),true);
});
