// Recovery-integrity regression against actual #79 domain reducer; no runtime edits.
// Native: node docs/qa/check_m1a_recovery_integrity.mjs /path/to/exact-79-checkout
// Trusted journal is an independent fixture, not extracted from the untrusted snapshot.
// Sequential commits only; no same-boundary batch/revision solution or real world recovery.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {canonicalWorldJson} from '../../tools/world_persistence_reference.mjs';
const ok=(v,m='assertion failed')=>{if(!v)throw Error(m)};
const clone=x=>JSON.parse(JSON.stringify(x));
const rejects=f=>{try{f();return false}catch{return true}};
const fields=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
// QA comparator: existing reducer supplies all financial math and transition rules.
// Input fixture/admission/records must already be authorized and independently trusted.
// A missing or divergent journal cannot be reconstructed from candidate bytes alone.
function verifyRecovery(api,fixture,admission,records,candidate,canon){
  ok(Array.isArray(records)&&Object.keys(records).length===records.length,'invalid journal');
  let s=api.openM1aNpc(clone(fixture),clone(admission));
  const handlers={work:api.stageM1aWork,refusal:api.stageM1aRefusal,payment:api.stageM1aPayment};
  for(const entry of records){
    ok(fields(entry,['kind','fact'])&&Object.hasOwn(handlers,entry.kind),'invalid journal entry');
    const next=handlers[entry.kind](s,clone(entry.fact));
    ok(!next.replayed,'repeated committed event in journal');
    s=next.state;
  }
  ok(canon(s)===canon(candidate),'recovered state disagrees with trusted replay');
  return s;
}
function runReview(api,fixture,canon){
  const admission={world_id:'M1A-FIX',epoch_id:'E1',region_id:'FIX-REGION',reservation_id:'FIX-RESERVATION',generation_version:'g1',opening_key:'FIX-W-OPEN-1',opening_ms:63924365100000,opening_event_id:'FIX-OPEN-ENDOW'};
  const t=admission.opening_ms, initial=()=>api.openM1aNpc(clone(fixture),admission);
  const common=(s,event)=>({world_id:s.world_id,epoch_id:s.epoch_id,causal_event_id:event,actor_id:s.actor_id,expected_subject_revision:s.revision});
  const work=(s,event,start,end)=>({...common(s,event),activity_id:'ACT-WORK-1',agreement_id:s.agreement.id,agreement_version:s.agreement.version,employer_entity_id:s.agreement.employer_entity_id,employer_account_id:s.agreement.employer_account_id,worksite_id:s.agreement.worksite_id,start_ms:t+start,end_ms:t+end,eligible_elapsed_ms:end-start,authorization_evidence_id:'FIX-H-AGREE',task_evidence_id:'FIX-TASK-MAINTENANCE'});
  const pay=(s,event,amount)=>({...common(s,event),agreement_id:s.agreement.id,employer_account_id:s.accounts.employer.id,worker_account_id:s.accounts.worker.id,source_lot_id:'FIX-LOT-ORG-OPEN',transfer_lot_id:'LOT-'+event,amount_minor:amount});
  const refuse=(s,event)=>({...common(s,event),at_ms:t+60000,opportunity_id:'OP-WORK',decision_id:'DEC-REST'});
  const s0=initial(),w=work(s0,'WORK-60',0,60000),s1=api.stageM1aWork(s0,w).state,p=pay(s1,'PAY-20',20),s2=api.stageM1aPayment(s1,p).state,d=refuse(s2,'REF-1'),s3=api.stageM1aRefusal(s2,d).state;
  const j1=[{kind:'work',fact:w}],j3=[...j1,{kind:'payment',fact:p},{kind:'refusal',fact:d}];
  const verify=(journal,state)=>verifyRecovery(api,fixture,admission,journal,state,canon);
  const bad=(state,mutate,journal=j1)=>{const c=clone(state);mutate(c);const before=canon(c);ok(rejects(()=>verify(journal,c))&&canon(c)===before,'expected rejection without mutation')};
  let n=0;
  const test=(name,f)=>{f();n++;console.log('PASS '+name)};
  test('valid opening reconstructs without reposting funds',()=>{const z=verify([],clone(s0));ok(z.revision===0&&z.accounts.employer.lots[0].amount_minor===100&&z.accounts.worker.lots.length===0)});
  test('valid work and settlement and refusal reconstruct exactly',()=>{const z=verify(j3,JSON.parse(canon(s3)));ok(z.revision===3&&z.agreement.earned_minor===30&&z.agreement.payable_minor===10&&z.agreement.paid_minor===20&&z.decisions.length===1)});
  test('valid recovered fact retry is no additional entitlement',()=>{const z=verify(j1,clone(s1)),again=api.stageM1aWork(z,w);ok(again.replayed&&again.earned_minor===0&&canon(again.state)===canon(z))});
  test('split 2/1/6s valid fractional state reconstructs',()=>{let s=initial();const j=[];for(const [i,a,b] of [[1,0,2000],[2,2000,3000],[3,3000,9000]]){const f=work(s,'SPLIT-'+i,a,b);j.push({kind:'work',fact:f});s=api.stageM1aWork(s,f).state}const z=verify(j,JSON.parse(canon(s)));ok(z.agreement.earned_minor===4&&z.agreement.carry_numerator===1800000)});
  test('baseline duplicate lot counterexample, recovery comparator rejects',()=>{const c=clone(s1);c.accounts.employer.lots.push(clone(c.accounts.employer.lots[0]));const z=api.stageM1aPayment(c,pay(c,'PAY-DUP',20)).state;ok(z.accounts.employer.lots.reduce((a,l)=>a+l.amount_minor,0)+z.accounts.worker.lots.reduce((a,l)=>a+l.amount_minor,0)===200);bad(s1,x=>x.accounts.employer.lots.push(clone(x.accounts.employer.lots[0])))});
  test('baseline inflated entitlement counterexample, recovery comparator rejects',()=>{const c=clone(s1);c.agreement.earned_minor=1000;c.agreement.payable_minor=1000;const z=api.stageM1aPayment(c,pay(c,'PAY-HIGH',100)).state;ok(z.agreement.payable_minor===900);bad(s1,x=>{x.agreement.earned_minor=1000;x.agreement.payable_minor=1000})});
  test('baseline deleted proof index allows repeat accrual, comparator rejects',()=>{const c=clone(s1);c.allocations=[];c.processed={};const z=api.stageM1aWork(c,work(c,'WORK-60',0,60000)).state;ok(z.agreement.earned_minor===60);bad(s1,x=>{x.allocations=[];x.processed={}})});
  test('missing allocation alone rejected',()=>bad(s1,x=>{x.allocations=[]}));
  test('missing processed key alone rejected',()=>bad(s1,x=>{delete x.processed['WORK-60']}));
  test('changed carry with correct whole units rejected',()=>bad(s1,x=>{x.agreement.carry_numerator=1}));
  test('conserved total but changed lot attribution rejected',()=>bad(s3,x=>{x.accounts.worker.lots[0].origin_event_id='OTHER-ORIGIN'},j3));
  test('equal aggregate paid but changed recipient lot rejected',()=>bad(s3,x=>{x.accounts.worker.owner_id='OTHER'},j3));
  test('changed allocation activity or elapsed evidence rejected',()=>bad(s1,x=>{x.allocations[0].activity_id='OTHER-ACT'}));
  test('foreign epoch or world candidate rejected',()=>{bad(s1,x=>{x.epoch_id='E2'});bad(s1,x=>{x.world_id='OTHER'})});
  test('journal duplicate exact fact must not be treated as committed again',()=>ok(rejects(()=>verify([...j1,...j1],clone(s1)))));
  test('journal missing or reordered transition cannot validate final state',()=>{ok(rejects(()=>verify(j1,clone(s3))));ok(rejects(()=>verify([j3[1],j3[0],j3[2]],clone(s3))))});
  test('wrong journal scope or altered causal amount rejected',()=>{const j=clone(j3);j[1].fact.amount_minor=19;ok(rejects(()=>verify(j,clone(s3))));j[1].fact.world_id='OTHER';ok(rejects(()=>verify(j,clone(s3))))});
  test('verification never mutates candidate or trusted inputs',()=>{const state=clone(s3),j=clone(j3),before=canon({state,j});verify(j,state);ok(canon({state,j})===before)});
  console.log(n+'/'+n+' PASS (3 reproduced baseline limitations + recovery comparator controls)');
  return n;
}
// NODE_ENTRY
const root=process.argv[2];
ok(root,'supply exact #79 checkout path');
const read=(name,expected)=>{const b=readFileSync(resolve(root,name));const hash=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');ok(hash===expected,'pinned Git blob mismatch: '+name);return b.toString('utf8')};
const source=read('tools/npc_life_m1a.mjs','3c80f17a521cc2a76b3c04b413ff86bae7087b45');
const fixture=JSON.parse(read('data/npcs/m1a_synthetic.json','b26c80dc296bbb6821b511a49d97a2e076ad08e5'));
const api=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
runReview(api,fixture,canonicalWorldJson);
// The authoritative outer journal, authentic admission, replay order, versioning,
// save/epoch transition and complete multi-domain state validation remain 01/02 duties.
// This linear full replay is a recovery oracle, not an ordinary action hot path.
