// Review-only regression; trusted origin/checkpoint authentication is not implemented.
import test from 'node:test';
import assert from 'node:assert/strict';
import {bindProspectiveBalanceCandidate} from './natural_balance_anchor_candidate.mjs';
import {projectNaturalBalance,NATURAL_BALANCE_POLICY_VERSION} from '../natural_balance_progression.mjs';
import {toTick} from '../world_calendar.mjs';
const scope={world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P'};
const start=toTick({year:2025,month:1,day:1,hour:0,minute:0,second:0,millisecond:0});
const beforeRows=['TRAIN_BALANCE','TRAIN_BALANCE','TRAIN_BALANCE','TRAIN_CONTROL','TRAIN_CONTROL'];
const suffix=['WAIT_MINUTE','TRAIN_CONTROL','WAIT_MINUTE','TRAIN_CONTROL'];
const frame=(rows=beforeRows)=>({
 view:{...scope,actor_visible_revision:rows.length,now_ms:start+rows.length*60000,
  location:{anchor_id:'LOC-0001',label:'Apartment B2'},choices:[]},
 segments:rows.map((row,i)=>({receipt_bytes:JSON.stringify({...scope,
  content_version:'m1a-demo-v1',source_row_id:row,source_choice_id:row+'-'+i,receipt_id:'BAL-'+i,
  start_ms:start+i*60000,end_ms:start+(i+1)*60000,outcome:'completed',own_effects:[],
  observed_facts:[],visible_counterparty_response:null,activity_view:null,
  resulting_public_head:{actor_visible_revision:i+1}})}))});
const origin=(f,balance=8,cost=120000)=>({...scope,start_ms:f.view.now_ms,balance,
 policy:{version:NATURAL_BALANCE_POLICY_VERSION,controlled_ms_per_point:cost}});
const mutate=(f,i,patch)=>{f.segments[i].receipt_bytes=JSON.stringify({
 ...JSON.parse(f.segments[i].receipt_bytes),...patch});return f;};

test('actual old projection cannot use a nonzero anchor; genesis fallback double credits prior practice',()=>{
 const before=frame(),after=frame([...beforeRows,...suffix]),o=origin(before);
 assert.equal(projectNaturalBalance(before.view,before.segments,o),null);
 assert.equal(projectNaturalBalance(after.view,after.segments,o),null);
 assert.equal(projectNaturalBalance(before.view,before.segments,{...o,start_ms:start}).natural_balance,9);
 assert.equal(projectNaturalBalance(after.view,after.segments,{...o,start_ms:start}).natural_balance,10);
});
test('bound origin preserves complete history but awards only prospective control',()=>{
 const before=frame(),bind=bindProspectiveBalanceCandidate(before,origin(before));
 assert.ok(bind);
 const initial=bind.project(before),after=frame([...beforeRows,...suffix]),p=bind.project(after);
 assert.equal(initial.natural_balance,8);assert.equal(initial.eligible_controlled_ms,0);
 assert.equal(p.anchor_revision,5);assert.equal(p.natural_balance,9);assert.equal(p.points_gained,1);
 assert.equal(p.eligible_controlled_ms,120000);assert.equal(p.carry_ms,0);
 assert.deepEqual(bind.project(after),p);assert.equal(after.segments.length,9);
});
test('genesis and nonzero anchors preserve prerequisites and historical spacing',()=>{
 const genesis=frame([]),g=bindProspectiveBalanceCandidate(genesis,origin(genesis));
 assert.equal(g.project(frame(['TRAIN_CONTROL'])),null);
 assert.equal(g.project(frame()).natural_balance,9);
 const foundation=frame(beforeRows.slice(0,2));
 assert.equal(bindProspectiveBalanceCandidate(foundation,origin(foundation)).project(frame()).natural_balance,9);
});
test('mutated origin or anchor input cannot change existing bound projection',()=>{
 const f=frame(),o=origin(f),b=bindProspectiveBalanceCandidate(f,o),full=frame([...beforeRows,...suffix]);
 const expected=b.project(full);o.balance=19;o.policy.controlled_ms_per_point=60000;
 f.segments[0].receipt_bytes='corrupted';f.view.now_ms=0;
 assert.deepEqual(b.project(full),expected);assert.ok(Object.isFrozen(b));assert.ok(Object.isFrozen(expected));
});
test('foreign, truncated and divergent prefixes are rejected',()=>{
 const f=frame(),b=bindProspectiveBalanceCandidate(f,origin(f)),full=frame([...beforeRows,...suffix]);
 assert.equal(b.project(mutate(frame([...beforeRows,...suffix]),0,{receipt_id:'OTHER'})),null);
 assert.equal(b.project({...full,segments:full.segments.slice(5)}),null);
 assert.equal(b.project(frame(beforeRows.slice(0,4))),null);
 assert.equal(b.project({...full,view:{...full.view,epoch_id:'E2'}}),null);
 assert.equal(b.project({...full,view:{...full.view,actor_id:'OTHER'}}),null);
});
test('malformed suffix, duplicate receipt or noncontiguous time gives no credit',()=>{
 const f=frame(),b=bindProspectiveBalanceCandidate(f,origin(f));
 assert.equal(b.project(mutate(frame([...beforeRows,...suffix]),6,{receipt_id:'BAL-3'})),null);
 assert.equal(b.project(mutate(frame([...beforeRows,...suffix]),6,{activity_view:{remaining_mm:5}})),null);
 assert.equal(b.project(mutate(frame([...beforeRows,...suffix]),6,{start_ms:start+360001})),null);
 assert.equal(b.project(frame([...beforeRows,'WAIT_MINUTE'])).eligible_controlled_ms,0);
 assert.equal(b.project(frame([...beforeRows,'WAIT_MINUTE','TRAIN_CONTROL'])).carry_ms,60000);
});
test('natural cap, partial credit and reconstructed binding are deterministic',()=>{
 const before=frame(),full=frame([...beforeRows,...suffix]),o=origin(before,19,60000);
 const a=bindProspectiveBalanceCandidate(before,o),b=bindProspectiveBalanceCandidate(before,o);
 assert.equal(a.project(full).natural_balance,20);assert.equal(a.project(full).carry_ms,0);
 assert.equal(a.project(full).growth_available,false);assert.deepEqual(a.project(full),b.project(full));
 assert.equal(Object.hasOwn(a.project(full),'age'),false);
});
test('unknown or invalid origin and anchor reject rather than invent values',()=>{
 const f=frame(),o=origin(f);
 for(const bad of [null,{...o,age:17},{...o,balance:21},{...o,start_ms:start},
  {...o,actor_id:'OTHER'},{...o,policy:{...o.policy,controlled_ms_per_point:0}},
  {...o,policy:{...o.policy,version:'unknown'}}])assert.equal(bindProspectiveBalanceCandidate(f,bad),null);
 assert.equal(bindProspectiveBalanceCandidate(mutate(frame(),0,{activity_view:{}}),o),null);
 assert.equal(bindProspectiveBalanceCandidate({...f,segments:f.segments.slice(1)},o),null);
});
