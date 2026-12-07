// Review-only native fixture. Actual pinned host, terminal and journal; synthetic
// world reader, gateway, and session driver. Never opens a player save.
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
assert.equal(hash(host),'c541b1f1e8131a701608024e547fb2662a78b767');
assert.equal(hash(terminalSource),'7c9979bf908df53d3d98af7e17fc7c3862fcb7ac');
assert.equal(hash(read('mobile/fenced_pending_journal_candidate.mjs')),'c0215c9fb8196ad3a29b858a3e0808fd338d4847');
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
// Compile the exact fenced source with the same extracted helper, so full
// preview_store dependencies are not imported by this isolated fixture.
const journalSource=read('mobile/fenced_pending_journal_candidate.mjs');
const {openFencedPendingJournal,PENDING_JOURNAL_SCHEMA}=new Function('previewIdentity','createPendingActionJournal',clean(journalSource)+';return {openFencedPendingJournal,PENDING_JOURNAL_SCHEMA};')(previewIdentity,createPendingActionJournal);
const terminal=new Function('previewIdentity','encodeUtf8','canon',clean(terminalSource)+';return {TERMINAL_VERSION,readTerminalIndex,initializeTerminalIndex,appendTerminalRejection,matchesTerminalProof};')(previewIdentity,encodeUtf8,canon);
let patched=host;
function replace(old,next){assert.equal(patched.split(old).length,2,'unique patch anchor');patched=patched.replace(old,next);}
replace('expectedBinding=null,session=null;','expectedBinding=null,session=null,appendAttempt=null;');
replace("     const updated=db.run('UPDATE preview_pending_v3 SET revision=?,bytes=?", "     appendAttempt=Object.freeze({prior:Object.freeze({revision:j.revision,bytes:j.bytes}),next:Object.freeze({revision:j.revision+1,bytes}),binding:Object.freeze(decode(bytes).pending)});\n     const updated=db.run('UPDATE preview_pending_v3 SET revision=?,bytes=?");
replace('});expectedJournal=result;expectedBinding=snapshot.pending;return;', '});expectedJournal=result;expectedBinding=snapshot.pending;appendAttempt=null;return;');
replace("   const b=exactPending(j);\n   check(b.command_id===command.command_id&&(!command.choice_id||command.choice_id===b.choice_id)&&(!bindingArgument||canon(b)===canon(bindingArgument)),'pending command mismatch');\n   return {rejected:false};", "   const attempt=appendAttempt;\n   const adopt=attempt!==null&&expectedJournal.revision===attempt.prior.revision&&expectedJournal.bytes===attempt.prior.bytes&&j.revision===attempt.next.revision&&j.bytes===attempt.next.bytes;\n   const b=adopt?attempt.binding:exactPending(j);\n   check(b.command_id===command.command_id&&(!command.choice_id||command.choice_id===b.choice_id)&&(!bindingArgument||canon(b)===canon(bindingArgument)),'pending command mismatch');\n   return {rejected:false,adopt:adopt?attempt:null};");
replace('  if(result.rejected)expectedJournal={revision:result.revision,bytes:null};','  if(result.adopt){expectedJournal=result.adopt.next;expectedBinding=result.adopt.binding;appendAttempt=null;}\n  if(result.rejected)expectedJournal={revision:result.revision,bytes:null};');
const binding={world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P',actor_visible_revision:0,choice_id:'WAIT-0',row_id:'WAIT',prepared_ms:0};
const root={world_id:'M1A-FIX',revision:0,world:{epoch_id:'E1',player:{actor_id:'FIX-P'},now_ms:0},receipts:[]};
async function withFixture(mode,source,fn){
 const temp=mkdtempSync(join(tmpdir(),'gs-append-ack-'));const path=join(temp,'world.db');let db=new DatabaseSync(path),observer;
 let fault=null,append=false,readFault=false,submitted=[],reconciled=[],api,hostInstance,ownerSeq=0;
 const id=previewIdentity(mode);const worldBytes=canon(root),worldDigest=digest(encodeUtf8(worldBytes));
 const port={inTransaction:()=>db.isTransaction,exec:q=>{
  if(q.startsWith('BEGIN'))append=false;
  if(q==='COMMIT'&&append&&fault==='before'){fault=null;throw Error('fixture before COMMIT');}
  db.exec(q);
  if(q==='COMMIT'&&append&&fault==='after'){fault=null;throw Error('fixture lost append acknowledgement');}
  if(q==='COMMIT'&&!append&&readFault){readFault=false;throw Error('fixture read COMMIT acknowledgement');}
 },get:(q,...a)=>db.prepare(q).get(...a),run:(q,...a)=>{const r=db.prepare(q).run(...a);if(q.startsWith('UPDATE preview_pending_v3 SET revision=?,bytes=?')&&r.changes===1)append=true;return r;}};
 try{
  db.exec(`PRAGMA application_id=${id.appId}; PRAGMA user_version=3; CREATE TABLE preview_manifest(singleton INTEGER PRIMARY KEY,world_id TEXT,seed TEXT,initialized INTEGER); CREATE TABLE preview_record(singleton INTEGER PRIMARY KEY,revision INTEGER,bytes TEXT,digest TEXT);`);
  db.prepare('INSERT INTO preview_manifest VALUES(1,?,?,1)').run('M1A-FIX',id.seed);
  db.prepare('INSERT INTO preview_record VALUES(1,0,?,?)').run(worldBytes,worldDigest);db.exec(PENDING_JOURNAL_SCHEMA);
  const readRows=()=>({record:{...db.prepare('SELECT revision,bytes,digest FROM preview_record').get()}});
  // Minimal session driver deliberately replaces real controller; exact actual
  // controller and session were separately exercised in cycle21 V8.
  const driver=opts=>{let pending=null,selected=null;assert.equal(opts.pendingStore.read(),null);api=opts;
   const state=()=>({pending:pending!==null,busy:false});
   const resolve=async r=>{if(r.status==='rejected'){pending=null;opts.pendingStore.write(null);}return state();};
   return {state,select:()=>{selected=binding;return state();},continue:async()=>{pending={...selected,command_id:opts.newCommandId()};try{opts.pendingStore.write({view:{...binding},selected,pending});return await resolve(await opts.gateway.submit({choice_id:pending.choice_id,command_id:pending.command_id}));}catch{return state();}},refresh:async()=>{if(!pending)return state();try{let r=await opts.gateway.reconcile({command_id:pending.command_id});if(r.status==='pending'){opts.pendingStore.write({view:{...binding},selected,pending});r=await opts.gateway.submit({choice_id:pending.choice_id,command_id:pending.command_id});}return await resolve(r);}catch{return state();}}};};
  const deps={readMigratedWorldRows:readRows,...terminal,openFencedPendingJournal,createPendingActionJournal,encodeUtf8,previewIdentity,createM1aDemoGateway:()=>({submit:async c=>{submitted.push({...c});return {status:'rejected'};},reconcile:async c=>{reconciled.push({...c});return {status:'pending'};}}),NPC_CLOCK_FIXTURE_SEED:0,createM1aPlayerSession:driver,validateM1aScopedReceipt:()=>{throw Error('fixture does not support commits');},canon};
  const open=new Function(...Object.keys(deps),clean(source)+';return openMigratedGameplayCandidate;')(...Object.values(deps));
  const openHost=()=>open(port,{worldMode:mode,digest,fixture:{},routeCatalog:{},owner:'OWNER-'+(++ownerSeq),newCommandId:()=> 'CMD1',assertExclusive:()=>true});
  hostInstance=openHost();observer=new DatabaseSync(path);
  const row=()=>({...observer.prepare('SELECT generation,revision,owner,bytes FROM preview_pending_v3').get()});
  const proof=()=>({...observer.prepare('SELECT count,bytes,digest FROM preview_terminal_index').get()});
  const record=()=>({...observer.prepare('SELECT revision,bytes,digest FROM preview_record').get()});
  const recover=()=>hostInstance.refresh();
  const start=async kind=>{fault=kind;hostInstance.select('WAIT-0');return hostInstance.continue();};
  const reopen=()=>{hostInstance.close();db.close();db=new DatabaseSync(path);hostInstance=openHost();assert.equal(hostInstance.state().pending,false);return hostInstance.close();};
  await fn({row,proof,record,recover,start,reopen,host:()=>hostInstance,api:()=>api,observer,counts:()=>({submitted:[...submitted],reconciled:[...reconciled]}),readFault:()=>{readFault=true;}});
  assert.deepEqual(record(),{revision:0,bytes:worldBytes,digest:worldDigest});
 }finally{observer?.close();db.close();rmSync(temp,{recursive:true,force:true});}
}
for(const mode of ['legacy','clock']){
 for(const kind of ['after','before',null])test(`${mode} original versus guarded ${kind??'normal'} append`,async()=>{
  for(const [name,source] of [['original',host],['guarded',patched]])await withFixture(mode,source,async f=>{
   const initial=await f.start(kind);assert.equal(initial.pending,kind!==null);assert.equal(!!f.row().bytes,kind==='after');
   if(kind!==null)assert.deepEqual(f.counts(),{submitted:[],reconciled:[]});
   const s=await f.recover();const stranded=name==='original'&&kind==='after';assert.equal(s.pending,stranded);
   if(stranded){assert.notEqual(f.row().bytes,null);assert.equal(f.proof().count,0);assert.deepEqual(f.counts(),{submitted:[],reconciled:[]});assert.throws(()=>f.host().close(),/unresolved/);}
   else {assert.equal(f.proof().count,1);assert.equal(f.row().bytes,null);assert.deepEqual(f.counts().submitted,[{choice_id:'WAIT-0',command_id:'CMD1'}]);assert.equal(JSON.parse(f.proof().bytes).entries[0].binding.command_id,'CMD1');f.reopen();assert.equal(f.row().owner,null);assert.equal(f.proof().count,1);}
  });
 });
 for(const kind of ['bytes','revision','lease'])test(`${mode} changed ${kind} cannot be adopted`,async()=>withFixture(mode,patched,async f=>{
  await f.start('after');const saved=f.row();
  if(kind==='bytes'){const changed=JSON.parse(saved.bytes);changed.snapshot.view.fixture_extra='tampered';f.observer.prepare('UPDATE preview_pending_v3 SET bytes=?').run(JSON.stringify(changed));}
  if(kind==='revision')f.observer.exec('UPDATE preview_pending_v3 SET revision=revision+1');
  if(kind==='lease')f.observer.exec('UPDATE preview_pending_v3 SET generation=generation+1');
  const prior=f.row();assert.equal((await f.recover()).pending,true);assert.deepEqual(f.row(),prior);assert.deepEqual(f.counts(),{submitted:[],reconciled:[]});assert.equal(f.proof().count,0);assert.throws(()=>f.host().close());
 }));
 test(`${mode} wrong command/choice and read-commit failure do not adopt`,async()=>withFixture(mode,patched,async f=>{
  await f.start('after');const prior=f.row();await assert.rejects(()=>f.api().gateway.reconcile({command_id:'WRONG'}),/pending command mismatch/);await assert.rejects(()=>f.api().gateway.submit({command_id:'CMD1',choice_id:'WRONG'}),/pending command mismatch/);assert.deepEqual(f.row(),prior);
  f.readFault();assert.equal((await f.recover()).pending,true);assert.deepEqual(f.row(),prior);assert.deepEqual(f.counts(),{submitted:[],reconciled:[]});
  assert.equal((await f.recover()).pending,false);assert.equal(f.proof().count,1);f.reopen();
 }));
}
