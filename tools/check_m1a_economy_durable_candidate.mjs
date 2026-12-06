// Test-only M1 economy composition using the existing reference SQLite store.
// Not the active mobile host, a new persistence format, or an approved pay schedule.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openDurableWorldStore} from './durable_world_store.mjs';
import {openM1aNpc,stageM1aWork,stageM1aPayment} from './npc_life_m1a.mjs';
const pins={
  'tools/durable_world_store.mjs':'0e1d09c8ecc9a293725544f16abeccc58c1c1389',
  'tools/npc_life_m1a.mjs':'e43a8b3ee18beb79639627a0e54bd164d10f8606',
  'data/npcs/m1a_synthetic.json':'b26c80dc296bbb6821b511a49d97a2e076ad08e5'
};
for(const [path,sha] of Object.entries(pins)){
  const b=readFileSync(new URL('../'+path,import.meta.url));
  assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,path);
}
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const opening=63924365100000;
const identity={world_id:'M1A-FIX',seed:'economy-durable-test-only'};
const fresh=()=>openM1aNpc(fixture,{world_id:identity.world_id,epoch_id:'E1',region_id:'FIX-REGION',reservation_id:'FIX-RESERVATION',generation_version:'g1',opening_key:fixture.opening_key,opening_ms:opening,opening_event_id:'FIX-OPEN-ENDOW'});
// Outer revision counts committed test records, not domain events. Both facts
// are staged on copies and published together using the existing CAS primitive.
const record=(revision,npc)=>JSON.stringify({format:'world-reference-v1',...identity,revision,npc});
const work=(s,event,start,end)=>({world_id:s.world_id,epoch_id:s.epoch_id,causal_event_id:event,activity_id:'ACT-WORK-1',actor_id:s.actor_id,agreement_id:s.agreement.id,agreement_version:s.agreement.version,employer_entity_id:s.agreement.employer_entity_id,employer_account_id:s.agreement.employer_account_id,worksite_id:s.agreement.worksite_id,start_ms:start,end_ms:end,eligible_elapsed_ms:end-start,authorization_evidence_id:s.agreement.accepted_event_id,task_evidence_id:s.agreement.task_id,expected_subject_revision:s.revision});
const pay=(s,event,amount)=>({world_id:s.world_id,epoch_id:s.epoch_id,causal_event_id:event,actor_id:s.actor_id,agreement_id:s.agreement.id,employer_account_id:s.accounts.employer.id,worker_account_id:s.accounts.worker.id,source_lot_id:'FIX-LOT-ORG-OPEN',transfer_lot_id:'LOT-'+event,amount_minor:amount,expected_subject_revision:s.revision});
const balance=s=>s.accounts.worker.lots.reduce((n,l)=>n+l.amount_minor,0);
function stage(s,start,end,event,limit){
  const wf=work(s,'WORK-'+event,start,end),earned=stageM1aWork(s,wf).state;
  const amount=Math.min(earned.agreement.payable_minor,earned.accounts.employer.lots[0].amount_minor,limit);
  const pf=amount?pay(earned,'PAY-'+event,amount):null;
  return {state:pf?stageM1aPayment(earned,pf).state:earned,wf,pf};
}
function setup(t){
  const dir=mkdtempSync(join(tmpdir(),'godseed-economy-candidate-')),path=join(dir,'world.db');
  const handles=[];
  t.after(()=>{for(const h of handles)h.close();rmSync(dir,{recursive:true,force:true});});
  const open=(mode='open')=>{const h=openDurableWorldStore(path,{mode,identity});handles.push(h);return h;};
  const s=open('create'),initial=record(0,fresh());assert.equal(s.compareAndSwap(null,initial),true);
  return {s,open,initial};
}
const committed=(s,expected,revision,state)=>{const next=record(revision,state);assert.equal(s.compareAndSwap(expected,next),true);return next;};
const reconcile=s=>{assert.equal(s.agreement.earned_minor,s.agreement.paid_minor+s.agreement.payable_minor);assert.equal(balance(s)+s.accounts.employer.lots[0].amount_minor,100);};
test('same CAS publishes work and salary, survives normal close/reopen',t=>{
  const {s,open,initial}=setup(t),p=stage(fresh(),opening,opening+60000,'1',20);
  assert.equal(s.read(),initial);const bytes=committed(s,initial,1,p.state);s.close();const r=open();
  assert.equal(r.read(),bytes);const n=JSON.parse(r.read()).npc;assert.equal(n.revision,2);assert.equal(balance(n),20);assert.equal(n.agreement.payable_minor,10);reconcile(n);
  assert.equal(n.accounts.worker.lots[0].source_lot_id,'FIX-LOT-ORG-OPEN');assert.equal(n.accounts.worker.lots[0].origin_event_id,'FIX-OPEN-ENDOW');
});
test('second connection cannot publish competing payroll from stale bytes',t=>{
  const {s,open,initial}=setup(t),other=open();assert.equal(other.read(),initial);
  const a=stage(fresh(),opening,opening+60000,'A',20),b=stage(fresh(),opening,opening+60000,'B',30);
  const bytes=committed(s,initial,1,a.state);assert.equal(other.compareAndSwap(initial,record(1,b.state)),false);
  assert.equal(other.read(),bytes);assert.equal(JSON.parse(other.read()).npc.settlements.length,1);
});
test('staged work plus invalid payment never publishes half a transaction',t=>{
  const {s,initial}=setup(t),earned=stageM1aWork(fresh(),work(fresh(),'WORK-1',opening,opening+60000)).state;
  assert.throws(()=>stageM1aPayment(earned,pay(earned,'PAY-1',31)),/settlement authority/);
  assert.equal(s.read(),initial);assert.equal(JSON.parse(s.read()).npc.allocations.length,0);
});
test('nonsequential CAS rolls back both domain effects',t=>{
  const {s,initial}=setup(t),p=stage(fresh(),opening,opening+60000,'1',20);
  assert.throws(()=>s.compareAndSwap(initial,record(2,p.state)),/nonsequential/);
  assert.equal(s.read(),initial);committed(s,initial,1,p.state);
});
test('committed but unacknowledged test command recovers without duplicate payment',t=>{
  const {s,open,initial}=setup(t),p=stage(fresh(),opening,opening+60000,'1',20);
  const bytes=committed(s,initial,1,p.state);s.close();const r=open(),recovered=JSON.parse(r.read()).npc;
  // Simulate a caller that did not observe the successful commit result.
  const w=stageM1aWork(recovered,p.wf),payment=stageM1aPayment(w.state,p.pf);
  assert.equal(w.replayed,true);assert.equal(payment.replayed,true);assert.deepEqual(payment.state,recovered);assert.equal(r.read(),bytes);
  assert.throws(()=>stageM1aPayment(recovered,{...p.pf,amount_minor:21}),/divergent/);assert.equal(r.read(),bytes);
});
test('reopen with exhausted payroll retains debt and no invented money',t=>{
  const {s,open,initial}=setup(t),a=stage(fresh(),opening,opening+240000,'1',100);
  const bytes=committed(s,initial,1,a.state);s.close();const r=open(),n=JSON.parse(r.read()).npc;
  const b=stage(n,opening+240000,opening+300000,'2',100);assert.equal(b.pf,null);committed(r,bytes,2,b.state);
  r.close();const final=JSON.parse(open().read()).npc;assert.equal(final.agreement.earned_minor,150);assert.equal(final.agreement.paid_minor,100);assert.equal(final.agreement.payable_minor,50);assert.equal(final.settlements.length,1);reconcile(final);
});
test('split work with fractional carry matches continuous work after reopening',t=>{
  const {s,open,initial}=setup(t),a=stage(fresh(),opening,opening+3000,'1',0),bytes=committed(s,initial,1,a.state);
  s.close();const r=open(),b=stage(JSON.parse(r.read()).npc,opening+3000,opening+9000,'2',100);
  committed(r,bytes,2,b.state);const n=JSON.parse(r.read()).npc,c=stage(fresh(),opening,opening+9000,'C',100).state;
  for(const k of ['earned_minor','paid_minor','payable_minor','carry_numerator'])assert.equal(n.agreement[k],c.agreement[k]);reconcile(n);
});
