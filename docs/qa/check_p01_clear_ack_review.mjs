import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
// Review only: #291 15335418435f9ea04ed11d2eebeb831974beb658.
// Exact excerpts of c541b1f1 (cleanup/tx) and a536fbd1 (session run).
// Real disposable file SQLite; synthetic lease, receipt and mode labels.
// No full host/controller/gateway, actual mode-specific behavior or production admission.
const original="   expectedJournal=tx(true,()=>{\n    const j=ownedRow();\n    if(j.bytes===null){check(j.revision===expectedJournal.revision&&expectedJournal.bytes===null,'journal cleanup stale');return expectedJournal;}\n    const binding=exactPending(j),s=rows(),root=JSON.parse(s.record.bytes);\n    terminal(s);\n    check(validateCommitted(root,binding),'cannot clear unproven pending action');\n    check(j.revision<Number.MAX_SAFE_INTEGER-1,'journal counter exhausted');\n    const r=db.run('UPDATE preview_pending_v3 SET revision=?,bytes=NULL WHERE singleton=1 AND owner=? AND generation=? AND revision=? AND bytes=?',j.revision+1,j.owner,j.generation,j.revision,j.bytes);\n    check(r.changes===1,'journal cleanup CAS failed');\n    const after=ownedRow();check(after.bytes===null&&after.revision===j.revision+1,'journal cleanup readback mismatch');\n    return Object.freeze({revision:after.revision,bytes:null});\n   });\n";
const txSource=" const tx=(write,fn)=>{\n  active();check(!db.inTransaction(),'nested gameplay transaction');db.exec(write?'BEGIN IMMEDIATE':'BEGIN');\n  try{const r=fn();active();db.exec('COMMIT');return r;}\n  catch(e){if(db.inTransaction())db.exec('ROLLBACK');throw e;}\n };\n";
const runSource="  async function run(action){\n    if(busy)return state();\n    busy=true;notice=null;\n    try{await action();}catch{notice='Unable to complete the request safely. Recover or refresh before continuing.';}\n    finally{\n      if(pendingStore&&journalPresent&&!flow.state().pending){\n        try{pendingStore.write(null);journalPresent=false;cleanupBlocked=false;}\n        catch{cleanupBlocked=true;notice='Unable to clear local action recovery. Recover before continuing.';}\n      }\n      busy=false;\n    }\n    return state();\n  }\n";
const blob=s=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
assert.deepEqual([blob(original),blob(txSource),blob(runSource)],['661aa8378269e2f39d853821f5f2380dc84fd271','41b5346df4ceed95256affc33e00127803afe212','5706119830342fb341bab18944c7f9fa839e6943']);
function replaceOnce(source,old,next){assert.equal(source.split(old).length,2);return source.replace(old,next)}
let guarded=replaceOnce(original,
  "if(j.bytes===null){check(j.revision===expectedJournal.revision&&expectedJournal.bytes===null,'journal cleanup stale');return expectedJournal;}",
  `if(j.bytes===null){
     if(j.revision===expectedJournal.revision&&expectedJournal.bytes===null)return expectedJournal;
     const a=cleanupAttempt;
     check(a&&a.owner===j.owner&&a.generation===j.generation&&a.prior.revision===expectedJournal.revision&&a.prior.bytes===expectedJournal.bytes&&j.revision===a.nextRevision,'journal cleanup stale');
     const binding=decode(a.prior.bytes)?.pending;
     check(binding&&canon(binding)===canon(a.binding),'cleanup attempt binding mismatch');
     const s=rows(),root=JSON.parse(s.record.bytes);terminal(s);
     check(validateCommitted(root,binding),'cannot clear unproven pending action');
     return Object.freeze({revision:j.revision,bytes:null});
    }`);
guarded=replaceOnce(guarded,"const r=db.run('UPDATE preview_pending_v3",`cleanupAttempt=Object.freeze({prior:Object.freeze({revision:j.revision,bytes:j.bytes}),nextRevision:j.revision+1,owner:j.owner,generation:j.generation,binding:Object.freeze(JSON.parse(canon(binding)))});
    const r=db.run('UPDATE preview_pending_v3`);
guarded=replaceOnce(guarded,'   });\n','   });\n   cleanupAttempt=null;\n');
const canon=JSON.stringify;
const check=(v,m)=>{if(!v)throw Error(m)};
// Synthetic committed-world and lease fixture. Actual SQL, transaction, cleanup and session-run bodies.
function fixture(mode,corrected){
 const dir=mkdtempSync(join(tmpdir(),'godseed-clear-')),path=join(dir,'save.sqlite');
 const sql=new DatabaseSync(path);let inTx=false,fault=null;
 sql.exec(`CREATE TABLE preview_pending_v3(singleton INTEGER PRIMARY KEY, generation INTEGER, revision INTEGER, owner TEXT, bytes TEXT);CREATE TABLE root(singleton INTEGER PRIMARY KEY, bytes TEXT);`);
 const b={command_id:'C0',choice_id:'WAIT-0',world_id:'W-'+mode,epoch_id:'E',actor_id:'A',actor_visible_revision:0,prepared_ms:100};
 const pending=canon({pending:b});
 const receipt={...b,start_ms:100,resulting_public_head:{actor_visible_revision:1}};
 const initialRoot={receipts:[{command_id:b.command_id,choice_id:b.choice_id,receipt}]};
 sql.prepare('INSERT INTO preview_pending_v3 VALUES(1,7,10,?,?)').run('owner',pending);
 sql.prepare('INSERT INTO root VALUES(1,?)').run(canon(initialRoot));
 const db={inTransaction:()=>inTx,run:(q,...a)=>sql.prepare(q).run(...a),get:(q,...a)=>sql.prepare(q).get(...a),exec(q){
  if(q==='COMMIT'&&fault==='before'){fault=null;throw Error('before commit');}
  sql.exec(q);
  if(q.startsWith('BEGIN'))inTx=true;
  if(q==='COMMIT'||q==='ROLLBACK')inTx=false;
  if(q==='COMMIT'&&fault==='after'){fault=null;throw Error('lost commit acknowledgement');}
 }};
 const active=()=>{};
 const row=()=>db.get('SELECT generation,revision,owner,bytes FROM preview_pending_v3 WHERE singleton=1');
 const ownedRow=()=>{const j=row();check(j&&j.owner==='owner'&&j.generation===7&&Number.isSafeInteger(j.revision)&&j.revision>=0,'stale gameplay lease');return j};
 const rows=()=>({record:db.get('SELECT bytes FROM root WHERE singleton=1')});
 let terminalValid=true;const terminal=()=>check(terminalValid,'invalid terminal index');
 const decode=JSON.parse;
 // Deliberately synthetic receipt checker; this is not full gateway validation.
 const validateCommitted=(root,binding)=>{const entry=root.receipts.find(x=>x.command_id===binding.command_id);if(!entry)return false;check(entry.choice_id===binding.choice_id,'durable command choice mismatch');const r=entry.receipt;check(Object.keys(binding).every(k=>r[k]===binding[k])&&r.start_ms===binding.prepared_ms&&r.resulting_public_head.actor_visible_revision===binding.actor_visible_revision+1,'invalid durable command binding');return true};
 const make=new Function('db','active','check','ownedRow','rows','terminal','decode','validateCommitted','canon','initial',`${txSource}
let expectedJournal={...initial},cleanupAttempt=null;
function exactPending(j){check(expectedJournal&&j.revision===expectedJournal.revision&&j.bytes===expectedJournal.bytes&&j.bytes!==null,'pending journal binding changed');const saved=decode(j.bytes);check(saved?.pending,'missing pending command');return saved.pending;}
return {write(){${corrected?guarded:original}},memory:()=>({expectedJournal,cleanupAttempt}),tamperMemory(bytes){expectedJournal={...expectedJournal,bytes};}};`);
 const store=make(db,active,check,ownedRow,rows,terminal,decode,validateCommitted,canon,{revision:10,bytes:pending});
 const session=new Function('pendingStore',`let busy=false,notice=null,journalPresent=true,cleanupBlocked=false;const flow={state:()=>({pending:null})};const state=()=>({busy,notice,pending:cleanupBlocked});${runSource}return {run,state};`)(store);
 return {row,store,session,sql,path,initialRoot,pending,fail(kind){fault=kind},terminalBad(){terminalValid=false},terminalGood(){terminalValid=true},reopen(){const q=new DatabaseSync(path);try{return {row:q.prepare('SELECT generation,revision,owner,bytes FROM preview_pending_v3 WHERE singleton=1').get(),root:JSON.parse(q.prepare('SELECT bytes FROM root WHERE singleton=1').get().bytes)}}finally{q.close()}},dispose(){sql.close();rmSync(dir,{recursive:true,force:true})}};
}
function verifyCleared(f){assert.equal(f.row().bytes,null);assert.equal(f.row().revision,11);assert.equal(f.session.state().pending,false);assert.equal(f.store.memory().expectedJournal.revision,11);assert.equal(f.store.memory().cleanupAttempt,null);const reopened=f.reopen();assert.equal(reopened.row.bytes,null);assert.deepEqual(reopened.root,f.initialRoot);assert.equal(reopened.root.receipts.length,1)}
for(const mode of ['legacy','clock']){
 for(const corrected of [false,true]){
  for(const kind of ['normal','before','after'])test(`${mode} ${corrected?'guarded':'baseline'} ${kind}`,async()=>{const f=fixture(mode,corrected);try{
   if(kind!=='normal')f.fail(kind);await f.session.run(async()=>{});
   if(kind==='normal'){verifyCleared(f);return}
   assert.equal(f.session.state().pending,true);assert.equal(f.store.memory().expectedJournal.revision,10);
   if(kind==='before')assert.equal(f.row().bytes,f.pending);else assert.equal(f.row().bytes,null);
   await f.session.run(async()=>{});
   if(!corrected&&kind==='after'){assert.equal(f.session.state().pending,true);assert.equal(f.store.memory().expectedJournal.revision,10);assert.equal(f.row().revision,11);assert.deepEqual(f.reopen().root,f.initialRoot)}else verifyCleared(f);
  }finally{f.dispose()}});
 }
 test(`${mode} guarded repeated commit acknowledgement loss`,async()=>{const f=fixture(mode,true);try{f.fail('after');await f.session.run(async()=>{});f.fail('after');await f.session.run(async()=>{});assert.equal(f.session.state().pending,true);assert.equal(f.store.memory().expectedJournal.revision,10);assert(f.store.memory().cleanupAttempt);await f.session.run(async()=>{});verifyCleared(f)}finally{f.dispose()}});
 for(const kind of ['revision','generation','owner','prior bytes','missing receipt','wrong receipt','terminal index'])test(`${mode} guarded refuses ${kind}`,async()=>{const f=fixture(mode,true);try{
  f.fail('after');await f.session.run(async()=>{});
  switch(kind){case 'revision':f.sql.exec('UPDATE preview_pending_v3 SET revision=12');break;case 'generation':f.sql.exec('UPDATE preview_pending_v3 SET generation=8');break;case 'owner':f.sql.exec("UPDATE preview_pending_v3 SET owner='foreign'");break;case 'prior bytes':f.store.tamperMemory('different');break;case 'missing receipt':f.sql.prepare('UPDATE root SET bytes=?').run(canon({receipts:[]}));break;case 'wrong receipt':{const root=structuredClone(f.initialRoot);root.receipts[0].receipt.start_ms=999;f.sql.prepare('UPDATE root SET bytes=?').run(canon(root));break;}case 'terminal index':f.terminalBad();break;}
  const before=f.reopen();await f.session.run(async()=>{});assert.equal(f.session.state().pending,true);assert.equal(f.store.memory().expectedJournal.revision,10);assert.deepEqual(f.reopen(),before);
 }finally{f.dispose()}});
}
