import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {openPreviewStore,previewIdentity} from './preview_store.mjs';
import {openFencedPendingJournal,PENDING_JOURNAL_SCHEMA} from './fenced_pending_journal_candidate.mjs';
import {canonicalWorldJson as canon} from '../tools/world_persistence_reference.mjs';
const digest=b=>createHash('sha256').update(b).digest('hex');
const wrap=d=>({exec:s=>d.exec(s),get:(s,...p)=>d.prepare(s).get(...p),run:(s,...p)=>d.prepare(s).run(...p),inTransaction:()=>d.isTransaction,close:()=>d.close()});
const snap=command_id=>{const view={world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P',actor_visible_revision:0},selected={...view,choice_id:'WAIT-0',row_id:'WAIT',prepared_ms:0};return {view,selected,pending:{...selected,command_id}};};
const expected=r=>({revision:r.revision,bytes:r.bytes});
function fixture(mode,fn){
 const dir=mkdtempSync(join(tmpdir(),'gs-fenced-journal-')),path=join(dir,'world.db');let old,d1,d2;
 try{
  const id=previewIdentity(mode);
  old=openPreviewStore(wrap(new DatabaseSync(path)),{mode:'create',digest,worldMode:mode});
  const raw=canon({format:'m1a-demo-gateway-v1',world_id:'M1A-FIX',seed:id.seed,revision:0,world:{world_id:'M1A-FIX',epoch_id:'E1',player:{actor_id:'FIX-P'},revision:0,...mode==='clock'?{version:'m1a-clock-review-v1',npc_clock:{version:'m1a-npc-clock-v1'}}:{}},receipts:[]});
  assert.equal(old.compareAndSwap(null,raw),true);
  d1=new DatabaseSync(path);d2=new DatabaseSync(path);
  // Test-only transition, NOT a real profile or world migration.
  d1.exec('BEGIN IMMEDIATE; PRAGMA user_version=3;'+PENDING_JOURNAL_SCHEMA+'COMMIT;');
  const a=openFencedPendingJournal(wrap(d1),{worldMode:mode}),b=openFencedPendingJournal(wrap(d2),{worldMode:mode});
  const row=()=>d1.prepare('SELECT * FROM preview_pending_v3').get();
  const world=()=>d1.prepare('SELECT * FROM preview_record').get();
  fn({a,b,d1,d2,old,row,world,raw,id,path});
 }finally{d2?.close();d1?.close();old?.close();rmSync(dir,{recursive:true,force:true});}
}
for(const mode of ['legacy','clock']){
 test(mode+' exclusive claim, persistent generation, stale owner rejection',()=>fixture(mode,({a,b,row,old,raw})=>{
  const l=a.claim('A',0);assert.equal(l.generation,1);
  assert.throws(()=>b.claim('B',0),/owned|stale/);
  assert.throws(()=>old.compareAndSwap(raw,raw),/incompatible preview database/);
  a.release(l);const m=b.claim('B',1);assert.equal(m.generation,2);
  assert.throws(()=>a.read(l),/stale journal owner/);
  assert.throws(()=>a.release(l),/stale journal owner/);
  assert.equal(row().owner,'B');b.release(m);
 }));
 test(mode+' transactional append, exact retry, no competing overwrite',()=>fixture(mode,({a,b,world})=>{
  const before=world(),l=a.claim('A',0),e=expected(a.read(l));
  const saved=a.append(l,e,snap('FIRST'));assert.equal(saved.revision,e.revision+1);
  assert.deepEqual(b.read(l).snapshot,snap('FIRST'));
  assert.throws(()=>b.append(l,e,snap('SECOND')),/stale journal revision/);
  assert.throws(()=>b.append(l,expected(saved),snap('SECOND')),/different pending/);
  assert.deepEqual(a.append(l,expected(saved),snap('FIRST')),saved);
  const changed=snap('FIRST');changed.view.extra='changed';
  assert.throws(()=>a.append(l,expected(saved),changed),/snapshot bytes cannot change/);
  assert.deepEqual(world(),before);
 }));
 test(mode+' exact clear prevents stale deletion and ABA',()=>fixture(mode,({a,b,row})=>{
  const l=a.claim('A',0),x=a.append(l,expected(a.read(l)),snap('FIRST'));
  assert.throws(()=>b.clear(l,expected(x),'WRONG'),/command mismatch/);
  assert.throws(()=>a.release(l),/recovered/);
  const empty=b.clear(l,expected(x),'FIRST'),next=a.append(l,expected(empty),snap('FIRST'));
  assert.equal(next.bytes,x.bytes);assert.notEqual(next.revision,x.revision);
  assert.throws(()=>b.clear(l,expected(x),'FIRST'),/stale journal revision/);
  assert.equal(row().bytes,next.bytes);
  a.clear(l,expected(next),'FIRST');a.release(l);
 }));
 test(mode+' failed SQL mutation rolls back and no profile/world change',()=>fixture(mode,({a,d1,row,world})=>{
  const l=a.claim('A',0),before=row(),w=world();
  d1.exec("CREATE TRIGGER fail_pending BEFORE UPDATE ON preview_pending_v3 BEGIN SELECT RAISE(ABORT,'injected failure'); END;");
  assert.throws(()=>a.append(l,expected(a.read(l)),snap('FAIL')),/injected failure/);
  assert.deepEqual(row(),before);assert.deepEqual(world(),w);assert.equal(d1.isTransaction,false);
  d1.exec('DROP TRIGGER fail_pending');a.append(l,expected(a.read(l)),snap('OK'));
 }));
 test(mode+' invalid or foreign journal and incompatible identity fail closed',()=>fixture(mode,({a,d1,row})=>{
  const l=a.claim('A',0);const bad=snap('BAD');bad.pending.actor_id='OTHER';
  const before=row();assert.throws(()=>a.append(l,expected(a.read(l)),bad),/scope/);assert.deepEqual(row(),before);
  d1.prepare('UPDATE preview_pending_v3 SET bytes=?').run('corrupt');
  const damaged=row();assert.throws(()=>a.read(l));assert.throws(()=>a.release(l));assert.deepEqual(row(),damaged);
  d1.exec('PRAGMA user_version=2');assert.throws(()=>a.inspect(),/incompatible journal database/);assert.deepEqual(row(),damaged);
 }));
 test(mode+' pending state survives independent connection close/reopen and blocks takeover',()=>fixture(mode,({a,b,path})=>{
  const l=a.claim('A',0),saved=a.append(l,expected(a.read(l)),snap('RECOVER'));
  const first=new DatabaseSync(path);try{assert.equal(openFencedPendingJournal(wrap(first),{worldMode:mode}).inspect().hasPending,true)}finally{first.close()}
  const reopened=new DatabaseSync(path);try{
   const recovered=openFencedPendingJournal(wrap(reopened),{worldMode:mode});
   assert.deepEqual(recovered.read(l).snapshot,snap('RECOVER'));
   assert.throws(()=>recovered.claim('RECOVERY',l.generation),/owned|stale/);
   assert.deepEqual(expected(recovered.read(l)),saved);
  }finally{reopened.close()}
  // No unsafe automatic takeover after process failure; external ownership recovery is pending.
  assert.equal(b.inspect().hasPending,true);
 }));
}
