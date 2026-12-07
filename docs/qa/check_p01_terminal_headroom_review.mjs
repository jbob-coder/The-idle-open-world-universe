// Review only. Run against pinned #291 sources or exact function excerpts.
// No actual migrated host/session execution, no production database access.
import assert from 'node:assert/strict';
import test,{after} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {mkdtempSync,rmSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=process.env.GODSEED_P01_SOURCE_DIR;
assert(dir,'set pinned P01 source directory');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
function pinned(path,sha,excerpt=null){
 const b=readFileSync(join(dir,path)),actual=blob(b);
 if(excerpt&&actual===excerpt.sha)return b.toString('utf8');
 assert.equal(actual,sha,path);
 if(!excerpt)return b.toString('utf8');
 const s=b.toString('utf8'),v=s.slice(s.indexOf(excerpt.begin),s.indexOf(excerpt.end)).trimEnd()+'\n';
 assert.equal(blob(Buffer.from(v)),excerpt.sha,path+' excerpt');return v;
}
const terminal=pinned('mobile/terminal_rejection_candidate.mjs','7c9979bf908df53d3d98af7e17fc7c3862fcb7ac');
const preview=pinned('mobile/preview_store.mjs','53baa004f44da5402ed0c42888fa9ec5496ff4ab',{sha:'acb5db85fdcf6ff9f25eca90a75ec09c20adcb40',begin:'const VERSION=',end:'export function openPreviewStore'});
const persistence=pinned('tools/world_persistence_reference.mjs','351280acb8b1ff6bae5deec4133ce3bb658d3894',{sha:'31da9704a71dc71d09cb35e22010f5034f82544b',begin:'export function canonicalWorldJson',end:'export function createAtomicMemoryStore'});
// Exact proposed addition to the existing terminal module; no duplicate host.
const guard=`// Review proposal: reserve a worst-case rejection before a fresh command ID is returned.
const maxToken='X'.repeat(64),maxCounter=Number.MAX_SAFE_INTEGER;
const maxProofChars=canon({sequence:MAX_ENTRIES,binding:{world_id:maxToken,epoch_id:maxToken,actor_id:maxToken,choice_id:maxToken,row_id:maxToken,command_id:maxToken,actor_visible_revision:maxCounter,prepared_ms:maxCounter},kind:'same_head_gateway_denial',decision_revision:maxCounter,decision_ms:maxCounter,decision_digest:maxToken,pending_digest:maxToken,generation:maxCounter,journal_revision:maxCounter,owner:maxToken}).length;
export function assertTerminalHeadroom(index){
 check(index.row.count<MAX_ENTRIES&&index.row.bytes.length+maxProofChars+1<MAX_BYTES,'terminal capacity exhausted before action');
}
`;
assert.equal(blob(Buffer.from(guard)),'01f16038cee6ba1d36bc390a89a1d03263fabcf6');
const work=mkdtempSync(join(tmpdir(),'godseed-headroom-source-'));
after(()=>rmSync(work,{recursive:true,force:true}));
mkdirSync(join(work,'mobile'));mkdirSync(join(work,'tools'));
for(const [path,source] of [['mobile/terminal_rejection_candidate.mjs',terminal],['mobile/terminal_rejection_headroom.review.mjs',terminal+guard],['mobile/preview_store.mjs',preview],['tools/world_persistence_reference.mjs',persistence]])writeFileSync(join(work,path),source);
const load=path=>import(pathToFileURL(join(work,path)).href);
const {canonicalWorldJson:canon}=await load('tools/world_persistence_reference.mjs');
const {previewIdentity,encodeUtf8}=await load('mobile/preview_store.mjs');
const original=await load('mobile/terminal_rejection_candidate.mjs');
const {assertTerminalHeadroom:reserve}=await load('mobile/terminal_rejection_headroom.review.mjs');
const opts={worldMode:'clock',digest:b=>createHash('sha256').update(b).digest('hex')};
const digest=s=>opts.digest(encodeUtf8(s));
const MAX=3000000,COUNT=4096,N=Number.MAX_SAFE_INTEGER;
const normal={world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P',row:'TRAVEL',owner:'OWNER',tick:1000,long:false};
const large={world_id:'W'.repeat(64),epoch_id:'E'.repeat(64),actor_id:'A'.repeat(64),row:'R'.repeat(62),owner:'O'.repeat(64),tick:N,long:true};
function fixture(config){
 const {world_id,epoch_id,actor_id,row,owner,tick,long}=config;
 const root={world_id,revision:0,world:{epoch_id,player:{actor_id},now_ms:tick},receipts:[]};
 const bytes=canon(root),rows={record:{bytes,digest:digest(bytes)}};
 const command=i=>long?('C'+String(i).padStart(63,'0')):'C'+i;
 const binding=i=>({world_id,epoch_id,actor_id,actor_visible_revision:0,choice_id:row+'-0',row_id:row,prepared_ms:tick,command_id:command(i)});
 const j=i=>({bytes:'pending-'+i,generation:long?N:1,revision:long?N-1:2*i+2,owner});
 const proof=i=>({sequence:i+1,binding:binding(i),kind:'same_head_gateway_denial',decision_revision:0,decision_ms:tick,decision_digest:rows.record.digest,pending_digest:digest(j(i).bytes),generation:j(i).generation,journal_revision:j(i).revision,owner});
 const document=entries=>({format:'godseed-terminal-rejection-v1',scope:{worldMode:opts.worldMode,...previewIdentity(opts.worldMode),world_id,epoch_id,actor_id},entries});
 return {rows,binding,j,proof,document};
}
function disposable(f,entries,fn){
 const dir=mkdtempSync(join(tmpdir(),'godseed-terminal-headroom-')),path=join(dir,'review.db');let db;
 const open=()=>{db?.close();db=new DatabaseSync(path);};open();
 const port={inTransaction:()=>db.isTransaction,get:(sql,...args)=>db.prepare(sql).get(...args),run:(sql,...args)=>db.prepare(sql).run(...args),exec:s=>db.exec(s)};
 const tx=work=>{db.exec('BEGIN IMMEDIATE');try{const r=work();db.exec('COMMIT');return r;}catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e;}};
 try{
  db.exec('PRAGMA user_version=3');tx(()=>original.initializeTerminalIndex(port,opts,f.rows));
  db.exec('CREATE TABLE fixture_pending(singleton INTEGER PRIMARY KEY, bytes TEXT); INSERT INTO fixture_pending VALUES(1,NULL);');
  const bytes=canon(f.document(entries));assert(bytes.length<MAX);
  db.prepare('UPDATE preview_terminal_index SET count=?,bytes=?,digest=?').run(entries.length,bytes,digest(bytes));
  const read=()=>original.readTerminalIndex(port,opts,f.rows);
  const pending=()=>port.get('SELECT bytes FROM fixture_pending WHERE singleton=1').bytes;
  // Mirrors only the relevant ordering of safeId and pending append. Actual host not invoked.
  const allocate=(i,guard)=>tx(()=>{if(guard)guard(read());port.run('UPDATE fixture_pending SET bytes=? WHERE singleton=1',f.j(i).bytes);});
  const reject=i=>tx(()=>{assert.equal(pending(),f.j(i).bytes);const proof=original.appendTerminalRejection(port,opts,f.rows,f.binding(i),f.j(i),'same_head_gateway_denial');port.run('UPDATE fixture_pending SET bytes=NULL WHERE singleton=1');return proof;});
  const index=()=>tx(read);
  fn({open,port,tx,allocate,reject,index,pending});
 }finally{db?.close();rmSync(dir,{recursive:true,force:true});}
}
const entries=(f,n)=>Array.from({length:n},(_,i)=>f.proof(i));
test('full-count old allocation strands pending after rejected append; corrected preflight preserves empty journal',()=>{
 const f=fixture(normal),all=entries(f,COUNT);
 disposable(f,all,c=>{const before=c.index().row.bytes;c.allocate(COUNT,null);assert.throws(()=>c.reject(COUNT),/terminal capacity or identity collision/);assert.equal(c.pending(),f.j(COUNT).bytes);c.open();assert.equal(c.pending(),f.j(COUNT).bytes);assert.equal(c.index().row.bytes,before);});
 disposable(f,all,c=>{const before=c.index().row.bytes;assert.throws(()=>c.allocate(COUNT,reserve),/terminal capacity exhausted before action/);assert.equal(c.pending(),null);c.open();assert.equal(c.index().row.bytes,before);assert.equal(c.pending(),null);assert(original.matchesTerminalProof(opts,c.index().byId.get('C0'),f.binding(0),f.j(0).bytes));});
});
test('last count slot admitted, rejection recorded and reopened, fresh action blocked without losing history',()=>{
 const f=fixture(normal);disposable(f,entries(f,COUNT-1),c=>{c.allocate(COUNT-1,reserve);const proof=c.reject(COUNT-1);assert.equal(proof.sequence,COUNT);assert.equal(c.pending(),null);c.open();const after=c.index();assert.equal(after.row.count,COUNT);assert(original.matchesTerminalProof(opts,after.byId.get(f.binding(COUNT-1).command_id),f.binding(COUNT-1),f.j(COUNT-1).bytes));assert.throws(()=>c.allocate(COUNT,reserve),/terminal capacity exhausted before action/);assert.equal(c.pending(),null);assert.equal(c.index().row.bytes,after.row.bytes);});
});
test('serialized-size limit independently blocks admission below count limit',()=>{
 const f=fixture(large),all=entries(f,COUNT);let lo=0,hi=COUNT;
 while(lo<hi){const m=Math.ceil((lo+hi)/2);if(canon(f.document(all.slice(0,m))).length<MAX)lo=m;else hi=m-1;}
 assert(lo<COUNT);const n=lo;assert(n>0);const near=all.slice(0,n);
 disposable(f,near,c=>{const old=c.index();assert(old.row.count<COUNT);c.allocate(n,null);assert.throws(()=>c.reject(n),/terminal capacity exhausted/);assert.equal(c.pending(),f.j(n).bytes);assert.equal(c.index().row.bytes,old.row.bytes);});
 disposable(f,near,c=>{const old=c.index();assert.throws(()=>c.allocate(n,reserve),/terminal capacity exhausted before action/);assert.equal(c.pending(),null);c.open();assert.equal(c.index().row.bytes,old.row.bytes);});
});
test('admitted last-slot rejection rollback preserves proof and pending for retry',()=>{
 const f=fixture(normal);disposable(f,entries(f,COUNT-1),c=>{c.allocate(COUNT-1,reserve);const before=c.index().row.bytes;c.port.exec("CREATE TRIGGER fail_clear BEFORE UPDATE ON fixture_pending WHEN NEW.bytes IS NULL BEGIN SELECT RAISE(ABORT,'injected clear fault'); END;");assert.throws(()=>c.reject(COUNT-1),/injected clear fault/);assert.equal(c.index().row.bytes,before);assert.equal(c.pending(),f.j(COUNT-1).bytes);c.open();c.port.exec('DROP TRIGGER fail_clear');assert.equal(c.reject(COUNT-1).sequence,COUNT);assert.equal(c.pending(),null);});
});
