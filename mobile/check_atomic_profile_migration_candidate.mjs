import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {openPreviewStore,previewIdentity} from './preview_store.mjs';
import {createPendingActionJournal} from './pending_action_journal.mjs';
import {migratePreviewProfileCandidate,inspectMigratedProfile} from './atomic_profile_migration_candidate.mjs';
import {openFencedPendingJournal} from './fenced_pending_journal_candidate.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
import {createM1aPlayerSession} from '../tools/m1a_player_session.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const digest=b=>createHash('sha256').update(b).digest('hex');
const wrap=d=>({exec:s=>d.exec(s),get:(s,...p)=>d.prepare(s).get(...p),run:(s,...p)=>d.prepare(s).run(...p),inTransaction:()=>d.isTransaction,close:()=>d.close()});
const profile={version:1,name:'Migration fixture',age:18,alias:'Alias',background:'family',custom:null,allocation:{'0:0':6},alignment:'Undefined'};
async function use(worldMode,fn,p=profile){
 const dir=mkdtempSync(join(tmpdir(),'gs-atomic-migration-')),path=join(dir,'world.db');
 let store,db,kv;const identity=previewIdentity(worldMode),key=worldMode==='legacy'?'godseed-b2-legacy-pending-v1':'godseed-pending:'+identity.name+':'+identity.seed;
 try{
  store=openPreviewStore(wrap(new DatabaseSync(path)),{mode:'create',digest,profile:p,worldMode});
  const gateway=createM1aDemoGateway({store,fixture,routeCatalog,...worldMode==='clock'?{npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED}:{}});
  db=new DatabaseSync(path);kv=new DatabaseSync(join(dir,'kv.db'));kv.exec('CREATE TABLE kv(k TEXT PRIMARY KEY,v TEXT NOT NULL) STRICT');
  const storage={getItemSync:k=>kv.prepare('SELECT v FROM kv WHERE k=?').get(k)?.v??null,setItemSync:(k,v)=>kv.prepare('INSERT INTO kv VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k,v),removeItemSync:k=>kv.prepare('DELETE FROM kv WHERE k=?').run(k)};
  const legacy=createPendingActionJournal(storage,{worldMode,identity});
  const journal={readRaw:()=>storage.getItemSync(key),compareAndClear:raw=>kv.prepare('DELETE FROM kv WHERE k=? AND v=?').run(key,raw).changes===1};
  const opts={worldMode,digest,fixture,routeCatalog,store,gateway,journal,assertExclusive:()=>true};
  const stage=async after=>{const session=createM1aPlayerSession({gateway:{...gateway,submit:async command=>{if(after)await gateway.submit(command);throw Error('lost ack');}},newCommandId:()=> 'MIGRATE-ONE',pendingStore:legacy});const v=await session.refresh();session.select(v.view.choices.find(c=>c.id.startsWith('WAIT-')).id);assert.equal((await session.continue()).pending,true);};
  const rows=()=>({version:db.prepare('PRAGMA user_version').get().user_version,record:db.prepare('SELECT * FROM preview_record').get(),manifest:db.prepare('SELECT * FROM preview_manifest').get(),profile:db.prepare('SELECT * FROM preview_profile').get(),journal:db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name='preview_pending_v3'").get().n});
  const run=patch=>migratePreviewProfileCandidate(wrap(db),{...opts,...patch});
  await fn({store,db,opts,stage,rows,run,journal,gateway,path});
 }finally{kv?.close();db?.close();store?.close();rmSync(dir,{recursive:true,force:true});}
}
for(const mode of ['legacy','clock']){
 test(mode+' actual profile and schema migrate after lost acknowledgement without rewriting world',()=>use(mode,async f=>{
  await f.stage(true);const before=f.rows(),frame=await f.gateway.readFrame();
  const r=await f.run();assert.equal(r.status,'migrated');assert.equal(r.recovered,'committed');assert.equal(r.revision,1);
  const after=f.rows();assert.equal(after.version,3);assert.equal(after.journal,1);assert.deepEqual(after.record,before.record);assert.deepEqual(after.manifest,before.manifest);
  const {age,...remaining}=profile;assert.deepEqual(r.profile,{...remaining,version:2});assert.equal(f.journal.readRaw(),null);
  assert.throws(()=>f.store.read(),/incompatible preview database/);
  assert.throws(()=>openPreviewStore(wrap(new DatabaseSync(f.path)),{mode:'open',digest,worldMode:mode}),/incompatible preview database/);
  const reopened=new DatabaseSync(f.path);try{
   const checked=inspectMigratedProfile(wrap(reopened),f.opts);assert.deepEqual(checked.profile,r.profile);assert.equal(checked.checkpoint,before.record.bytes);assert.equal(JSON.parse(checked.checkpoint).receipts[0].receipt.receipt_id,frame.receipts[0].receipt_id);
   const j=openFencedPendingJournal(wrap(reopened),{worldMode:mode});const lease=j.claim('NEXT-HOST',0);assert.equal(j.read(lease).snapshot,null);j.release(lease);
  }finally{reopened.close()}
  await assert.rejects(f.run(),/version or identity/);
 }));
 test(mode+' uncommitted legacy action blocks migration unless exact retry requested',()=>use(mode,async f=>{
  await f.stage(false);const before=f.rows(),raw=f.journal.readRaw();
  assert.deepEqual(await f.run(),{status:'blocked',reason:'explicit-retry-required'});assert.deepEqual(f.rows(),before);assert.equal(f.journal.readRaw(),raw);
  const r=await f.run({retryUncommitted:true});assert.equal(r.status,'migrated');assert.equal(r.revision,1);assert.equal(JSON.parse(r.checkpoint).receipts[0].command_id,'MIGRATE-ONE');
 }));
 test(mode+' failure after recovery rolls back profile, schema and version only',()=>use(mode,async f=>{
  await f.stage(true);const before=f.rows();
  // DDL collision occurs AFTER profile update. Rollback must preserve old row.
  f.db.exec('CREATE TABLE preview_pending_v3(dummy INTEGER)');
  const original=f.rows();await assert.rejects(f.run(),/already exists/);
  assert.deepEqual(f.rows(),original);assert.equal(f.journal.readRaw(),null);assert.equal(f.store.read(),before.record.bytes);
  f.db.exec('DROP TABLE preview_pending_v3');
  const r=await f.run();assert.equal(r.recovered,'none');assert.equal(r.revision,1);
 }));
 test(mode+' absent legacy profile remains absent',()=>use(mode,async f=>{
  const before=f.rows(),r=await f.run();assert.equal(r.profile,null);assert.deepEqual(f.rows().record,before.record);
  assert.equal(inspectMigratedProfile(wrap(f.db),f.opts).profile,null);
 },null));
 test(mode+' denied authority, invalid checksum and wrong database identity are not migrated',()=>use(mode,async f=>{
  const before=f.rows();await assert.rejects(f.run({assertExclusive:()=>false}),/exclusivity/);assert.deepEqual(f.rows(),before);
  f.db.exec("UPDATE preview_profile SET digest=printf('%064d',0)");const damaged=f.rows();await assert.rejects(f.run(),/checksum/);assert.deepEqual(f.rows(),damaged);
  f.db.prepare('UPDATE preview_profile SET digest=?').run(before.profile.digest);f.db.exec('PRAGMA application_id=1');const foreign=f.rows();
  await assert.rejects(f.run(),/version or identity/);assert.deepEqual(f.rows(),foreign);
 }));
 test(mode+' profile changed during recovery cannot be overwritten',()=>use(mode,async f=>{
  const before=f.rows(),bytes=JSON.stringify({...profile,name:'Different valid fixture'});
  // Use canonical bytes from actual profile shape via existing store serializer.
  const other=JSON.parse(before.profile.bytes);other.name='Different valid fixture';const raw=JSON.stringify(other);
  const gateway={...f.gateway,readFrame:async()=>{const frame=await f.gateway.readFrame();f.db.prepare('UPDATE preview_profile SET bytes=?,digest=?').run(raw,digest(Buffer.from(raw)));return frame;}};
  await assert.rejects(f.run({gateway}),/stale migration checkpoint or profile/);assert.equal(f.rows().profile.bytes,raw);assert.equal(f.rows().version,2);
 }));
}

const profileV2={version:2,name:'Completed fixture',alias:null,background:'family',custom:null,allocation:{'0:0':6},alignment:'Undefined'};
for(const mode of ['legacy','clock'])test(mode+' V3 one-time profile completion preserves world and journal bytes',()=>use(mode,async f=>{
 const {completeMigratedProfileCandidate:complete}=await import('./atomic_profile_migration_candidate.mjs');
 assert.equal(typeof complete,'function','a migrated profileless slot needs a versioned writer');
 const original=f.rows(),migrated=await f.run();
 const opts={...f.opts,profile:profileV2,expectedCheckpoint:migrated.checkpoint};
 assert.throws(()=>complete(wrap(f.db),{...opts,profile}),/invalid age-free profile/);
 assert.throws(()=>complete(wrap(f.db),{...opts,expectedCheckpoint:'stale'}),/stale profile completion checkpoint/);
 const journal=openFencedPendingJournal(wrap(f.db),{worldMode:mode});
 const lease=journal.claim('PROFILE-TEST',0);
 assert.throws(()=>complete(wrap(f.db),opts),/profile completion journal not idle/);
 journal.release(lease);
 const savedJournal=f.db.prepare('SELECT * FROM preview_pending_v3').get();
 let calls=0;
 assert.throws(()=>complete(wrap(f.db),{...opts,assertExclusive:()=>++calls===1}),/profile completion exclusivity unavailable/);
 assert.equal(inspectMigratedProfile(wrap(f.db),f.opts).profile,null);
 assert.deepEqual(f.db.prepare('SELECT * FROM preview_pending_v3').get(),savedJournal);
 const updated=complete(wrap(f.db),opts);
 assert.deepEqual(updated.profile,profileV2);
 assert.throws(()=>complete(wrap(f.db),opts),/profile already completed/);
 const reopened=new DatabaseSync(f.path);try{
  assert.deepEqual(inspectMigratedProfile(wrap(reopened),f.opts),updated);
  assert.deepEqual(reopened.prepare('SELECT * FROM preview_pending_v3').get(),savedJournal);
 }finally{reopened.close();}
 assert.deepEqual(f.rows().record,original.record);
 assert.deepEqual(f.rows().manifest,original.manifest);
},null));

for(const mode of ['legacy','clock'])test(mode+' creation callback completes only its migrated host without changing committed history',()=>use(mode,async f=>{
 const {bindMigratedProfileCompletionCandidate:bind}=await import('./atomic_profile_migration_candidate.mjs');
 const {newAgeFreeDraft,ageFreeProfileFromDraft}=await import('./age_free_creation.mjs');
 assert.equal(typeof bind,'function','the creation panel needs a scoped profile callback');
 const db=wrap(f.db);
 assert.throws(()=>bind(db,f.opts),/version or identity/);
 await f.stage(true);
 await f.run();
 const before=f.rows(),journal=f.db.prepare('SELECT * FROM preview_pending_v3').get();
 const d={...newAgeFreeDraft(),name:'  Bandera  ',background:'moving',allocation:{'0:0':6},alignment:'Undefined'};
 const input=ageFreeProfileFromDraft(d);
 const cancelled=bind(db,f.opts);
 cancelled.close();
 assert.throws(()=>cancelled.submit(input),/profile completion port closed/);
 assert.deepEqual(f.rows(),before);
 let exclusive=true;
 const port=bind(db,{...f.opts,assertExclusive:()=>exclusive});
 exclusive=false;
 assert.throws(()=>port.submit(input),/profile completion exclusivity unavailable/);
 assert.deepEqual(f.rows(),before);
 exclusive=true;
 assert.throws(()=>port.submit({...input,age:18}),/invalid age-free profile/);
 const saved=port.submit(input);
 assert.equal(saved.profile.name,'Bandera');
 assert.equal(Object.hasOwn(saved.profile,'age'),false);
 assert.equal(saved.revision,1);
 assert.deepEqual(f.rows().record,before.record);
 assert.deepEqual(f.db.prepare('SELECT * FROM preview_pending_v3').get(),journal);
 assert.throws(()=>port.submit(input),/profile completion port closed/);
 assert.throws(()=>bind(db,f.opts),/profile already completed/);
},null));
