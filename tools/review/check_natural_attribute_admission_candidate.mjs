// Real SQLite transaction tests over an isolated review fixture, not the game DB.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {NATURAL_DEFINITIONS,NATURAL_ORIGIN_FORMAT,NATURAL_ATTRIBUTE_IDS as ids} from './natural_attribute_origin_candidate.mjs';
import {prepareNaturalAdmissionCandidate as prepare,bindCommittedNaturalAdmissionCandidate as bind} from './natural_attribute_admission_candidate.mjs';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
function fixture(actor='FIX-P'){
 const head={world_id:'M1A-FIX',epoch_id:'E1',actor_id:actor,world_revision:7,actor_visible_revision:5,now_ms:1000};
 const root={head,origin_bytes:null,receipt:null};
 const raw=JSON.stringify(root);
 const anchor={origin_id:'ORIGIN-1',world_id:head.world_id,epoch_id:head.epoch_id,actor_id:actor,
  revision:head.world_revision,now_ms:head.now_ms,checkpoint_digest:digest(raw),
  definitions_version:NATURAL_DEFINITIONS,policy_version:'synthetic-only'};
 const attributes=Object.fromEntries(ids.map((k,i)=>[k,{value:i%21,evidence_id:'E-'+i}]));
 const origin={format:NATURAL_ORIGIN_FORMAT,...anchor,attributes};
 const evidence=new Map(ids.map(k=>[attributes[k].evidence_id,{...anchor,...attributes[k],attribute_id:k,
  source_event_id:'SOURCE-1',source_kind:'authored_baseline',source_ms:1000}]));
 return {root,raw,anchor,origin,evidence,resolve:id=>evidence.get(id),context:{admission_id:'ADMIT-1',actor_visible_revision:5}};
}
const stage=f=>prepare(f.anchor,f.origin,f.resolve,f.context,digest);
const open=(f,c)=>bind(f.anchor,f.origin,f.resolve,f.context,c,digest);
function next(f,p=stage(f)){
 return JSON.stringify({head:{...f.root.head,world_revision:f.root.head.world_revision+1},origin_bytes:p.origin_bytes,receipt:p.receipt});
}
function committed(raw){const r=JSON.parse(raw);return {...r,head:{...r.head,checkpoint_digest:digest(raw)}};}
function database(t,f){
 const dir=mkdtempSync(join(tmpdir(),'godseed-natural-admission-')),file=join(dir,'review.db');
 let a=new DatabaseSync(file),b=new DatabaseSync(file);
 t.after(()=>{if(a)a.close();if(b)b.close();rmSync(dir,{recursive:true,force:true});});
 a.exec('CREATE TABLE head(id INTEGER PRIMARY KEY CHECK(id=1), bytes TEXT NOT NULL) STRICT');
 a.prepare('INSERT INTO head VALUES(1,?)').run(f.raw);
 return {get a(){return a},get b(){return b},reopen(){a.close();a=null;b.close();b=null;a=new DatabaseSync(file);b=new DatabaseSync(file);}};
}
const read=db=>db.prepare('SELECT bytes FROM head WHERE id=1').get().bytes;
function cas(db,old,bytes){
 db.exec('BEGIN IMMEDIATE');
 try{const result=db.prepare('UPDATE head SET bytes=? WHERE id=1 AND bytes=?').run(bytes,old);db.exec('COMMIT');return result.changes===1;}
 catch(e){db.exec('ROLLBACK');throw e;}
}
test('pre-hash, origin hash and external post-hash are distinct; private admission does not consume time or player action',()=>{
 for(const actor of ['FIX-P','NPC-0001']){
  const f=fixture(actor),p=stage(f),raw=next(f,p),c=committed(raw),result=open(f,c);
  assert.ok(result);assert.equal(p.receipt.pre_checkpoint_digest,digest(f.raw));
  assert.equal(p.receipt.origin_digest,digest(p.origin_bytes));assert.equal(result.checkpoint_digest,digest(raw));
  assert.equal(new Set([digest(f.raw),digest(p.origin_bytes),digest(raw)]).size,3);
  assert.equal(JSON.parse(p.origin_bytes).checkpoint_digest,digest(f.raw));
  assert.equal(Object.hasOwn(p.receipt,'post_checkpoint_digest'),false);assert.equal(Object.hasOwn(c.receipt,'checkpoint_digest'),false);
  assert.equal(result.world_revision,8);assert.equal(result.actor_visible_revision,5);assert.equal(result.now_ms,1000);
  assert.equal(result.natural_values.balance,8);assert.ok(Object.isFrozen(result.natural_values));
 }
});
test('uncommitted origin cannot be presented as admitted, including wrong post revision or time',()=>{
 const f=fixture(),c=committed(next(f));assert.equal(open(f,committed(f.raw)),null);
 for(const patch of [{world_revision:7},{world_revision:9},{actor_visible_revision:6},{now_ms:1001},{epoch_id:'E2'},
  {actor_id:'OTHER'},{world_id:'OTHER'},{checkpoint_digest:digest(f.raw)},{checkpoint_digest:'invalid'}]){
  assert.equal(open(f,{...c,head:{...c.head,...patch}}),null);
 }
});
test('stored origin and admission receipt must match exact validated input and causal scope',()=>{
 const f=fixture(),c=committed(next(f));
 for(const patch of [{admission_id:'OTHER'},{origin_id:'OTHER'},{origin_digest:'b'.repeat(64)},
  {pre_checkpoint_digest:'b'.repeat(64)},{pre_world_revision:6},{committed_world_revision:9},{actor_visible_revision:6},
  {epoch_id:'E2'},{now_ms:1001},{extra:true}])assert.equal(open(f,{...c,receipt:{...c.receipt,...patch}}),null);
 const edited=JSON.parse(c.origin_bytes);edited.natural_values.balance=20;
 assert.equal(open(f,{...c,origin_bytes:JSON.stringify(edited)}),null);
 f.evidence.delete('E-0');assert.equal(open(f,c),null);
});
test('real SQLite exact-head CAS commits once and normal close/reopen binds identical admitted origin',t=>{
 const f=fixture(),db=database(t,f),raw=next(f),p=stage(f);assert.equal(read(db.b),f.raw);
 assert.equal(cas(db.a,f.raw,raw),true);assert.equal(cas(db.b,f.raw,raw),false);
 assert.equal(read(db.b),raw);const first=open(f,committed(read(db.b)));assert.ok(first);
 db.reopen();assert.deepEqual(open(f,committed(read(db.a))),first);assert.equal(read(db.b),raw);
 assert.equal(JSON.parse(read(db.a)).receipt.origin_digest,p.receipt.origin_digest);
});
test('real SQLite write fault rolls back all admission bytes and no origin becomes visible',t=>{
 const f=fixture(),db=database(t,f),raw=next(f);
 db.a.exec("CREATE TRIGGER deny BEFORE UPDATE ON head BEGIN SELECT RAISE(ABORT,'test fault'); END");
 assert.throws(()=>cas(db.a,f.raw,raw),/test fault/);assert.equal(read(db.b),f.raw);
 assert.equal(open(f,committed(read(db.b))),null);db.reopen();assert.equal(read(db.a),f.raw);
 db.a.exec('DROP TRIGGER deny');assert.equal(cas(db.a,f.raw,raw),true);assert.ok(open(f,committed(read(db.b))));
});
test('competing checkpoint defeats old admission CAS; changed evidence or context fails closed',t=>{
 const f=fixture(),db=database(t,f),raw=next(f),changed=JSON.stringify({...f.root,head:{...f.root.head,world_revision:8}});
 assert.equal(cas(db.b,f.raw,changed),true);assert.equal(cas(db.a,f.raw,raw),false);
 assert.equal(read(db.a),changed);assert.equal(open(f,committed(read(db.a))),null);
 const g=fixture();g.context.actor_visible_revision=8;assert.equal(stage(g),null);
 const h=fixture();h.anchor.revision=Number.MAX_SAFE_INTEGER;h.origin.revision=h.anchor.revision;
 for(const r of h.evidence.values())r.revision=h.anchor.revision;assert.equal(stage(h),null);
 const i=fixture();assert.equal(prepare(i.anchor,i.origin,i.resolve,i.context,()=>null),null);
});
