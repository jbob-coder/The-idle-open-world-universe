// Review-only reproduction of CLAIM/RELEASE acknowledgement loss in exact #291 journal.
// No recovery policy or runtime patch; test-only disposable databases.
// GODSEED_P01_SOURCE_DIR=/pinned/291/mobile node --test docs/qa/check_p01_lease_ack_review.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const source=process.env.GODSEED_P01_SOURCE_DIR;
assert(source,'missing pinned source directory');
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const dir=mkdtempSync(join(tmpdir(),'godseed-lease-ack-source-'));
try {
  for(const [name,sha] of [
    ['fenced_pending_journal_candidate.mjs','c0215c9fb8196ad3a29b858a3e0808fd338d4847'],
    ['pending_action_journal.mjs','bf97a93d32c23c5f74851c387d75a6989490fb45']]) {
    const b=readFileSync(join(source,name));assert.equal(hash(b),sha);writeFileSync(join(dir,name),b);
  }
  const b=readFileSync(join(source,'preview_store.mjs'));
  let identity=b;
  if(hash(b)==='53baa004f44da5402ed0c42888fa9ec5496ff4ab'){
    const s=b.toString('utf8');identity=Buffer.from(s.slice(s.indexOf('const modes=Object.freeze('),s.indexOf('const ensure=')));
  }
  assert.equal(hash(identity),'c01744b4127a7e34bb96d1ed568fcb3bfcc62de3');
  writeFileSync(join(dir,'preview_store.mjs'),identity);
  const {openFencedPendingJournal,PENDING_JOURNAL_SCHEMA}=await import(pathToFileURL(join(dir,'fenced_pending_journal_candidate.mjs')));
  const {previewIdentity}=await import(pathToFileURL(join(dir,'preview_store.mjs')));
  const modes=['legacy','clock'];
  function fixture(mode,t){
    const folder=mkdtempSync(join(tmpdir(),'godseed-lease-ack-db-'));
    const path=join(folder,'disposable.db');
    let sql=new DatabaseSync(path),fault=null;
    const identity=previewIdentity(mode);
    sql.exec(`PRAGMA application_id=${identity.appId}; PRAGMA user_version=4;
      CREATE TABLE preview_manifest(singleton INTEGER PRIMARY KEY,world_id TEXT,seed TEXT,initialized INTEGER);
      ${PENDING_JOURNAL_SCHEMA}`);
    sql.prepare('INSERT INTO preview_manifest VALUES(1,?,?,1)').run('M1A-FIX',identity.seed);
    const adapter={
      exec(q){if(q==='COMMIT'&&fault!==null){const f=fault;fault=null;if(f==='before')throw Error('controlled precommit fault');sql.exec(q);throw Error('controlled lost acknowledgement');}sql.exec(q);},
      get:(q,...p)=>sql.prepare(q).get(...p),run:(q,...p)=>sql.prepare(q).run(...p),inTransaction:()=>sql.isTransaction,
    };
    const journal=()=>openFencedPendingJournal(adapter,{worldMode:mode,format:4});
    const row=()=>({...adapter.get('SELECT generation,revision,owner,bytes FROM preview_pending_v3 WHERE singleton=1')});
    const reopen=()=>{assert.equal(adapter.inTransaction(),false);sql.close();sql=new DatabaseSync(path);};
    t.after(()=>{sql.close();rmSync(folder,{recursive:true,force:true});});
    return {journal,row,reopen,inject:f=>{fault=f;}};
  }
  const idle=(g,r)=>({generation:g,revision:r,owner:null,bytes:null});
  const owned=(g,r,owner='OWNER')=>({generation:g,revision:r,owner,bytes:null});
  for(const mode of modes){
    test(`${mode}: ordinary claim/release and next admission`,t=>{
      const f=fixture(mode,t),j=f.journal();const l=j.claim('OWNER',0);assert.deepEqual(f.row(),owned(1,1));
      j.release(l);assert.deepEqual(f.row(),idle(1,2));f.reopen();
      const n=f.journal().claim('NEXT',1);assert.deepEqual(f.row(),owned(2,3,'NEXT'));f.journal().release(n);assert.deepEqual(f.row(),idle(2,4));
    });
    test(`${mode}: claim before-COMMIT exception rolls back`,t=>{
      const f=fixture(mode,t),j=f.journal();f.inject('before');assert.throws(()=>j.claim('OWNER',0),/precommit/);
      assert.deepEqual(f.row(),idle(0,0));f.reopen();const l=f.journal().claim('NEXT',0);assert.equal(l.generation,1);f.journal().release(l);
    });
    test(`${mode}: claim after-COMMIT lost ack persists occupied lease without returned token`,t=>{
      const f=fixture(mode,t),j=f.journal();let lease=null;f.inject('after');assert.throws(()=>{lease=j.claim('OWNER',0);},/lost acknowledgement/);
      assert.equal(lease,null);assert.deepEqual(f.row(),owned(1,1));f.reopen();const n=f.journal();
      const info=n.inspect();assert.equal(info.occupied,true);assert.equal(info.hasPending,false);
      assert.throws(()=>n.claim('NEXT',info.generation),/already owned/);assert.deepEqual(f.row(),owned(1,1));
    });
    test(`${mode}: release before-COMMIT exception permits exact retry`,t=>{
      const f=fixture(mode,t),j=f.journal(),l=j.claim('OWNER',0);f.inject('before');assert.throws(()=>j.release(l),/precommit/);
      assert.deepEqual(f.row(),owned(1,1));j.release(l);f.reopen();assert.deepEqual(f.row(),idle(1,2));
    });
    test(`${mode}: release after-COMMIT lost ack rejects exact retry despite idle durable row`,t=>{
      const f=fixture(mode,t),j=f.journal(),l=j.claim('OWNER',0);let closed=false;f.inject('after');
      assert.throws(()=>{j.release(l);closed=true;},/lost acknowledgement/);assert.equal(closed,false);
      assert.deepEqual(f.row(),idle(1,2));assert.throws(()=>j.release(l),/stale journal owner/);assert.equal(closed,false);
      f.reopen();assert.equal(f.journal().inspect().occupied,false);assert.deepEqual(f.row(),idle(1,2));
    });
    test(`${mode}: old release cannot clear a newly claimed lease`,t=>{
      const f=fixture(mode,t),j=f.journal(),l=j.claim('OWNER',0);f.inject('after');assert.throws(()=>j.release(l),/lost acknowledgement/);
      const n=f.journal().claim('NEXT',1);assert.deepEqual(f.row(),owned(2,3,'NEXT'));assert.throws(()=>j.release(l),/stale journal owner/);
      assert.deepEqual(f.row(),owned(2,3,'NEXT'));f.journal().release(n);assert.deepEqual(f.row(),idle(2,4));
    });
  }
} finally {rmSync(dir,{recursive:true,force:true});}
