// Review-only regression for exact #291 fenced journal. No gameplay writer.
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const source=resolve(process.env.GODSEED_P01_SOURCE_DIR??'.','mobile');
const hash=s=>createHash('sha1').update(`blob ${Buffer.byteLength(s)}\0`).update(s).digest('hex');
const journal=readFileSync(join(source,'fenced_pending_journal_candidate.mjs'),'utf8');
const codec=readFileSync(join(source,'pending_action_journal.mjs'),'utf8');
const preview=readFileSync(join(source,'preview_store.mjs'),'utf8');
assert.equal(hash(journal),'c0215c9fb8196ad3a29b858a3e0808fd338d4847');
assert.equal(hash(codec),'bf97a93d32c23c5f74851c387d75a6989490fb45');
const excerpt=preview.slice(preview.indexOf('const modes='),preview.includes('const ensure=')?preview.indexOf('const ensure='):preview.length);
assert.equal(hash(excerpt),'c01744b4127a7e34bb96d1ed568fcb3bfcc62de3');
if(preview!==excerpt)assert.equal(hash(preview),'53baa004f44da5402ed0c42888fa9ec5496ff4ab');
const M=Number.MAX_SAFE_INTEGER;
const fixed=journal.replace("const n={...r,generation:r.generation+1,revision:r.revision+1,owner};","check(r.revision<=Number.MAX_SAFE_INTEGER-3,'insufficient claim/release headroom');\n   const n={...r,generation:r.generation+1,revision:r.revision+1,owner};").replace("const n={...r,revision:r.revision+1,bytes};put(r,n);","check(r.revision<=Number.MAX_SAFE_INTEGER-4,'insufficient append/clear/release headroom');\n   const n={...r,revision:r.revision+1,bytes};put(r,n);");
assert.notEqual(fixed,journal);
const dir=mkdtempSync(join(tmpdir(),'gs-journal-review-'));
for(const [name,body] of [['fenced_pending_journal_candidate.mjs',journal],['fixed.mjs',fixed],['pending_action_journal.mjs',codec],['preview_store.mjs',excerpt]])writeFileSync(join(dir,name),body);
const original=await import(pathToFileURL(join(dir,'fenced_pending_journal_candidate.mjs')));
const corrected=await import(pathToFileURL(join(dir,'fixed.mjs')));
const {previewIdentity}=await import(pathToFileURL(join(dir,'preview_store.mjs')));
const binding={world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P',actor_visible_revision:0,choice_id:'WAIT-0',row_id:'WAIT',prepared_ms:0};
const snapshot={view:{...binding},selected:{...binding},pending:{...binding,command_id:'REVIEW-ONE'}};
const wrap=db=>({inTransaction:()=>db.isTransaction,exec:s=>db.exec(s),get:(s,...p)=>db.prepare(s).get(...p),run:(s,...p)=>db.prepare(s).run(...p)});
let serial=0;
function withFixture(mode,rev,gen,fn){
 const path=join(dir,`fixture-${++serial}.db`),identity=previewIdentity(mode);let db=new DatabaseSync(path);
 try{
  db.exec(`PRAGMA application_id=${identity.appId}; PRAGMA user_version=4; CREATE TABLE preview_manifest(singleton INTEGER PRIMARY KEY, world_id TEXT, seed TEXT, initialized INTEGER);`);
  db.prepare('INSERT INTO preview_manifest VALUES(1,?,?,1)').run('M1A-FIX',identity.seed);
  db.exec(original.PENDING_JOURNAL_SCHEMA);db.prepare('UPDATE preview_pending_v3 SET revision=?,generation=?').run(rev,gen);
  const row=()=>({...db.prepare('SELECT generation,revision,owner,bytes FROM preview_pending_v3').get()});
  const open=mod=>mod.openFencedPendingJournal(wrap(db),{worldMode:mode,format:4});
  const reopen=()=>{assert.equal(db.isTransaction,false);db.close();db=new DatabaseSync(path);return row();};
  fn({row,open,reopen,db:()=>db});
 }finally{db.close();}
}
const cases=[['claim-no-room',M-2,0,false,'claim'],['claim-last-close',M-3,0,false,'ok'],['append-no-clear',M-3,0,true,'append'],['append-no-release',M-4,0,true,'append'],['full-last',M-5,0,true,'ok'],['generation-last',0,M-2,true,'ok'],['generation-full',0,M-1,false,'claim']];
function exercise(mod,mode,rev,gen,append){let answer;withFixture(mode,rev,gen,f=>{const j=f.open(mod);let lease,stage='claim',error=null;
 try{lease=j.claim('OWNER',gen);if(append){stage='append';const r=j.read(lease),e=j.append(lease,{revision:r.revision,bytes:r.bytes},snapshot);assert.deepEqual(j.append(lease,e,snapshot),e);stage='clear';j.clear(lease,e,'REVIEW-ONE');}stage='release';j.release(lease);stage='ok';}
 catch(e){error=e.message;if(lease&&f.row().bytes===null){try{j.release(lease);}catch{}}}
 const row=f.row();assert.deepEqual(f.reopen(),row);answer={stage,error,row};});return answer;}
for(const mode of ['legacy','clock']){
 for(const [name,rev,gen,append,expected] of cases)test(`${mode} ${name} original vs guarded, real SQLite reopen`,()=>{
  const a=exercise(original,mode,rev,gen,append),b=exercise(corrected,mode,rev,gen,append);
  assert.equal(b.stage,expected);assert.equal(b.row.owner,null);assert.equal(b.row.bytes,null);
  if(name==='claim-no-room'){assert.equal(a.stage,'release');assert.equal(a.row.owner,'OWNER');}
  else if(name==='append-no-clear'){assert.equal(a.stage,'clear');assert.notEqual(a.row.bytes,null);}
  else if(name==='append-no-release'){assert.equal(a.stage,'release');assert.equal(a.row.owner,'OWNER');assert.equal(a.row.bytes,null);}
  else assert.deepEqual(a,b);
 });
 test(`${mode} last safe append rollback, exact retry, stale CAS, clear/release/reopen`,()=>withFixture(mode,M-5,0,f=>{
  const j=f.open(corrected),lease=j.claim('OWNER',0),r=j.read(lease),e={revision:r.revision,bytes:r.bytes};
  f.db().exec("CREATE TRIGGER abort_append BEFORE UPDATE ON preview_pending_v3 WHEN NEW.bytes IS NOT NULL BEGIN SELECT RAISE(ABORT,'fixture append failure'); END;");
  const before=f.row();assert.throws(()=>j.append(lease,e,snapshot),/fixture append failure/);assert.deepEqual(f.row(),before);assert.equal(f.db().isTransaction,false);
  f.db().exec('DROP TRIGGER abort_append');const pending=j.append(lease,e,snapshot);assert.deepEqual(j.append(lease,pending,snapshot),pending);
  assert.throws(()=>j.clear(lease,e,'REVIEW-ONE'),/stale journal revision/);assert.equal(f.row().bytes,pending.bytes);
  j.clear(lease,pending,'REVIEW-ONE');j.release(lease);assert.deepEqual(f.reopen(),{generation:1,revision:M-1,owner:null,bytes:null});
  assert.throws(()=>f.open(corrected).claim('OTHER',1),/headroom/);
 }));
}
test.after(()=>rmSync(dir,{recursive:true,force:true}));
