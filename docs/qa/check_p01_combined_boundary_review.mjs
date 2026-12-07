// Combined recovery review only: apply exact #307 recipe f66ce241 to #291 in a disposable checkout first.
// GODSEED_P01_SOURCE_DIR=/patched node --test docs/qa/check_p01_combined_boundary_review.mjs
// Actual host/terminal/journal, synthetic world/gateway/receipt validator/session; no live saves.
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const dir=resolve(process.env.GODSEED_P01_SOURCE_DIR??'.');
const read=p=>readFileSync(join(dir,p),'utf8');
const hash=s=>createHash('sha1').update(`blob ${Buffer.byteLength(s)}\0`).update(s).digest('hex');
const digest=s=>createHash('sha256').update(s).digest('hex');
const host=read('mobile/migrated_gameplay_candidate.mjs');
const terminalSource=read('mobile/terminal_rejection_candidate.mjs');
assert.equal(hash(host),'d0c4176db8f9dccddad822110725e1e566349cd0');
assert.equal(hash(terminalSource),'b3440083c9329a19b28b42be387d3fb543e045e2');
assert.equal(hash(read('mobile/fenced_pending_journal_candidate.mjs')),'1969532c940114daca971997c85367f3cd8166d1');
assert.equal(hash(read('mobile/pending_action_journal.mjs')),'bf97a93d32c23c5f74851c387d75a6989490fb45');
const preview=read('mobile/preview_store.mjs');
const excerpt=preview.slice(preview.indexOf('const modes='),preview.includes('export function openPreviewStore')?preview.indexOf('export function openPreviewStore'):preview.length);
assert.equal(hash(excerpt),'3c337d4138aa97c81aaf38e765a51d06ddcb870e');
if(excerpt!==preview)assert.equal(hash(preview),'53baa004f44da5402ed0c42888fa9ec5496ff4ab');
const persistence=read('tools/world_persistence_reference.mjs');
const canonExcerpt=persistence.slice(persistence.indexOf('export function canonicalWorldJson'),persistence.includes('export function createAtomicMemoryStore')?persistence.indexOf('export function createAtomicMemoryStore'):persistence.length);
assert.equal(hash(canonExcerpt),'31da9704a71dc71d09cb35e22010f5034f82544b');
if(canonExcerpt!==persistence)assert.equal(hash(persistence),'351280acb8b1ff6bae5deec4133ce3bb658d3894');
const clean=s=>s.replace(/^import .*;\s*$/gm,'').replace(/\bexport /g,'');
const {previewIdentity,encodeUtf8}=new Function(clean(excerpt)+';return {previewIdentity,encodeUtf8};')();
const canon=new Function(clean(canonExcerpt)+';return canonicalWorldJson;')();
const {createPendingActionJournal}=await import(pathToFileURL(join(dir,'mobile/pending_action_journal.mjs')));
const {openFencedPendingJournal,PENDING_JOURNAL_SCHEMA}=new Function('previewIdentity','createPendingActionJournal',clean(read('mobile/fenced_pending_journal_candidate.mjs'))+';return {openFencedPendingJournal,PENDING_JOURNAL_SCHEMA};')(previewIdentity,createPendingActionJournal);
const terminal=new Function('previewIdentity','encodeUtf8','canon',clean(terminalSource)+';return {TERMINAL_VERSION,readTerminalIndex,initializeTerminalIndex,appendTerminalRejection,matchesTerminalProof,assertTerminalHeadroom};')(previewIdentity,encodeUtf8,canon);
const binding={world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P',actor_visible_revision:0,choice_id:'WAIT-0',row_id:'WAIT',prepared_ms:0};
const root={world_id:'M1A-FIX',revision:0,world:{epoch_id:'E1',player:{actor_id:'FIX-P'},now_ms:0},receipts:[]};
async function withFixture(mode,source,fn,{rev=0,success=false,count=0,ack=[]}={}){
 const temp=mkdtempSync(join(tmpdir(),'gs-append-ack-'));const path=join(temp,'world.db');let db=new DatabaseSync(path),observer;
 let writeKind=null,submitted=[],reconciled=[],hostInstance,ownerSeq=0;
 const id=previewIdentity(mode);const worldBytes=canon(root),worldDigest=digest(encodeUtf8(worldBytes));
 const port={inTransaction:()=>db.isTransaction,exec:q=>{
  if(q.startsWith('BEGIN'))writeKind=null;
  db.exec(q);
  if(q==='COMMIT'&&writeKind&&ack[0]===writeKind){ack.shift();throw Error('fixture lost '+writeKind+' acknowledgement');}
 },get:(q,...a)=>db.prepare(q).get(...a),run:(q,...a)=>{const r=db.prepare(q).run(...a);if(q.startsWith('UPDATE preview_pending_v3 SET revision=?,bytes=?')&&r.changes===1)writeKind='append';if(q.startsWith('UPDATE preview_record SET revision=')&&r.changes===1)writeKind='world';if(q.startsWith('UPDATE preview_pending_v3 SET revision=?,bytes=NULL')&&r.changes===1)writeKind='clear';return r;}};
 try{
  db.exec(`PRAGMA application_id=${id.appId}; PRAGMA user_version=3; CREATE TABLE preview_manifest(singleton INTEGER PRIMARY KEY,world_id TEXT,seed TEXT,initialized INTEGER); CREATE TABLE preview_record(singleton INTEGER PRIMARY KEY,revision INTEGER,bytes TEXT,digest TEXT);`);
  db.prepare('INSERT INTO preview_manifest VALUES(1,?,?,1)').run('M1A-FIX',id.seed);
  db.prepare('INSERT INTO preview_record VALUES(1,0,?,?)').run(worldBytes,worldDigest);db.exec(PENDING_JOURNAL_SCHEMA);db.prepare('UPDATE preview_pending_v3 SET revision=?').run(rev);
  const readRows=()=>({record:{...db.prepare('SELECT revision,bytes,digest FROM preview_record').get()}});
  // Minimal session driver deliberately replaces real controller; exact actual
  // controller and session were separately exercised in cycle21 V8.
  const driver=opts=>{let pending=null,selected=null,cleanupBlocked=false;assert.equal(opts.pendingStore.read(),null);
   const state=()=>({pending:pending!==null||cleanupBlocked,busy:false});
   const cleanup=()=>{try{opts.pendingStore.write(null);cleanupBlocked=false;}catch{cleanupBlocked=true;}};const resolve=async r=>{if(r.status==='rejected'||r.status==='committed'){pending=null;cleanup();}return state();};
   return {state,select:()=>{selected=binding;return state();},continue:async()=>{try{pending={...selected,command_id:opts.newCommandId()};opts.pendingStore.write({view:{...binding},selected,pending});return await resolve(await opts.gateway.submit({choice_id:pending.choice_id,command_id:pending.command_id}));}catch{return state();}},refresh:async()=>{if(!pending){if(cleanupBlocked)cleanup();return state();}try{let r=await opts.gateway.reconcile({command_id:pending.command_id});if(r.status==='pending'){opts.pendingStore.write({view:{...binding},selected,pending});r=await opts.gateway.submit({choice_id:pending.choice_id,command_id:pending.command_id});}return await resolve(r);}catch{return state();}}};};
  const deps={readMigratedWorldRows:readRows,...terminal,openFencedPendingJournal,createPendingActionJournal,encodeUtf8,previewIdentity,createM1aDemoGateway:({store})=>({submit:async c=>{submitted.push({...c});if(!success)return {status:'rejected'};const prior=store.read(),r=JSON.parse(prior);const receipt={...binding,command_id:c.command_id,start_ms:0,end_ms:1,resulting_public_head:{actor_visible_revision:1}};const next=canon({...r,revision:1,world:{...r.world,now_ms:1},receipts:[{command_id:c.command_id,choice_id:c.choice_id,receipt}]});assert.equal(store.compareAndSwap(prior,next),true);return {status:'committed',receipt};},reconcile:async c=>{reconciled.push({...c});const r=JSON.parse(store.read());const e=r.receipts.find(x=>x.command_id===c.command_id);return e?{status:'committed',receipt:e.receipt}:{status:'pending'};}}),NPC_CLOCK_FIXTURE_SEED:0,createM1aPlayerSession:driver,validateM1aScopedReceipt:(r,b)=>{assert.equal(r.command_id,b.command_id);for(const k of Object.keys(binding))assert.equal(r[k],b[k]);return r;},canon};
  const open=new Function(...Object.keys(deps),clean(source)+';return openMigratedGameplayCandidate;')(...Object.values(deps));
  const openHost=()=>open(port,{worldMode:mode,digest,fixture:{},routeCatalog:{},owner:'OWNER-'+(++ownerSeq),newCommandId:()=> 'CMD1',assertExclusive:()=>true});
  hostInstance=openHost();observer=new DatabaseSync(path);
 if(count){const row=db.prepare('SELECT bytes FROM preview_terminal_index').get();const doc=JSON.parse(row.bytes);for(let i=0;i<count;i++)doc.entries.push({sequence:i+1,binding:{...binding,command_id:'OLD-'+i},kind:'same_head_gateway_denial',decision_revision:0,decision_ms:0,decision_digest:worldDigest,pending_digest:'a'.repeat(64),generation:1,journal_revision:1,owner:'HISTORICAL'});const bytes=canon(doc);db.prepare('UPDATE preview_terminal_index SET count=?,bytes=?,digest=?').run(count,bytes,digest(encodeUtf8(bytes)));}
  const row=()=>({...observer.prepare('SELECT generation,revision,owner,bytes FROM preview_pending_v3').get()});
  const proof=()=>({...observer.prepare('SELECT count,bytes,digest FROM preview_terminal_index').get()});
  const record=()=>({...observer.prepare('SELECT revision,bytes,digest FROM preview_record').get()});
  const recover=()=>hostInstance.refresh();
  const start=async()=>{hostInstance.select('WAIT-0');return hostInstance.continue();};
  await fn({row,proof,record,recover,start,host:()=>hostInstance,counts:()=>({submitted:[...submitted],reconciled:[...reconciled]})});
  if(!success)assert.deepEqual(record(),{revision:0,bytes:worldBytes,digest:worldDigest});
 }finally{observer?.close();db.close();rmSync(temp,{recursive:true,force:true});}
}

const M=Number.MAX_SAFE_INTEGER;
for(const mode of ['legacy','clock']){
 for(const phase of ['clear','world'])test(mode+' APPEND and '+phase+' acknowledgement loss at last usable counter',async()=>withFixture(mode,host,async f=>{
  assert.equal((await f.start()).pending,true);assert.notEqual(f.row().bytes,null);assert.equal(f.record().revision,0);
  assert.equal((await f.recover()).pending,true);assert.equal(f.record().revision,1);assert.equal(!!f.row().bytes,phase==='world');assert.equal(f.proof().count,0);
  assert.equal((await f.recover()).pending,false);assert.equal(f.counts().submitted.length,1);assert.equal(f.record().revision,1);assert.deepEqual(JSON.parse(f.record().bytes).receipts.map(r=>r.command_id),['CMD1']);f.host().close();assert.equal(f.row().revision,M-1);assert.equal(f.row().owner,null);
 },{rev:M-5,success:true,ack:['append',phase]}));
 test(mode+' last terminal slot and journal counter after APPEND loss',async()=>withFixture(mode,host,async f=>{
  assert.equal((await f.start()).pending,true);assert.equal(f.proof().count,4095);assert.notEqual(f.row().bytes,null);assert.equal((await f.recover()).pending,false);assert.equal(f.proof().count,4096);assert.equal(JSON.parse(f.proof().bytes).entries.at(-1).binding.command_id,'CMD1');assert.equal(f.counts().submitted.length,1);assert.equal(f.row().bytes,null);f.host().close();assert.equal(f.row().revision,M-1);assert.equal(f.row().owner,null);
 },{rev:M-5,count:4095,ack:['append']}));
 for(const options of [{count:4096},{rev:M-4}])test(mode+' pre-allocation refusal '+JSON.stringify(options),async()=>withFixture(mode,host,async f=>{
  const before=f.row();assert.equal((await f.start()).pending,false);assert.deepEqual(f.row(),before);assert.equal(f.counts().submitted.length,0);f.host().close();assert.equal(f.row().owner,null);
 },options));
}
