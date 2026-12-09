import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {initializeFreshAgeFreeV4} from './fresh_age_free_v4_admission.mjs';
import {inspectMigratedProfile} from './atomic_profile_migration_candidate.mjs';
import {openMigratedGameplayCandidate} from './migrated_gameplay_candidate.mjs';
import {openPreviewStore} from './preview_store.mjs';
import {createM1aDemoGateway} from '../tools/m1a_demo_gateway.mjs';
import {projectApprovedStatus} from './approved_status_model.mjs';
import {newAgeFreeDraft,ageFreeProfileFromDraft} from './age_free_creation.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const digest=b=>createHash('sha256').update(b).digest('hex');
const profile=ageFreeProfileFromDraft({...newAgeFreeDraft(),name:'Rowan',background:'family',allocation:{'0:0':6},alignment:'Undefined'});
const wrap=d=>({exec:s=>d.exec(s),get:(s,...p)=>d.prepare(s).get(...p),run:(s,...p)=>d.prepare(s).run(...p),inTransaction:()=>d.isTransaction,close:()=>{}});
async function scope(worldMode,fn){
 const dir=mkdtempSync(join(tmpdir(),'gs-fresh-v4-'));const path=join(dir,'world.db');
 let db=new DatabaseSync(path),lock=new DatabaseSync(join(dir,'lock.db'));
 try{
  lock.exec('BEGIN IMMEDIATE');
  const opts={worldMode,digest,fixture,routeCatalog,profile,assertExclusive:()=>lock.isTransaction};
  await fn({db,opts,reopen:()=>{db.close();db=new DatabaseSync(path);return db;}});
 }finally{db.close();if(lock.isTransaction)lock.exec('ROLLBACK');lock.close();rmSync(dir,{recursive:true,force:true});}
}
const empty=db=>{assert.equal(db.prepare('PRAGMA application_id').get().application_id,0);assert.equal(db.prepare('PRAGMA user_version').get().user_version,0);assert.equal(db.prepare('SELECT count(*) n FROM sqlite_master').get().n,0);};
for(const worldMode of ['legacy','clock'])test(worldMode+' fresh V4 age-free profile, actual gameplay, Status and reopen',async()=>scope(worldMode,async({db,opts,reopen})=>{
 const result=initializeFreshAgeFreeV4(wrap(db),opts);
 assert.equal(result.storageVersion,4);assert.equal(result.revision,0);assert.deepEqual(result.profile,profile);
 const saved=inspectMigratedProfile(wrap(db),opts);assert.deepEqual(saved.profile,profile);assert.equal(saved.checkpoint,result.checkpoint);
 assert.equal(Object.hasOwn(saved.profile,'age'),false);
 assert.throws(()=>initializeFreshAgeFreeV4(wrap(db),opts),/must be empty/);
 assert.deepEqual(inspectMigratedProfile(wrap(db),opts),saved);
 let n=0,host=openMigratedGameplayCandidate(wrap(db),{...opts,owner:'FRESH-A',newCommandId:()=> 'FRESH-'+(++n)});
 let state=await host.refresh();
 assert.equal(state.view.revision,0);
 let status=projectApprovedStatus(state.view,saved.profile,{busy:state.busy,pending:state.pending});
 assert.equal(status.name,'Rowan');assert.equal(status.attributes.length,28);assert.equal(status.health,null);assert.ok(status.attributes.every(a=>a.value===null));
 const before=db.prepare('SELECT * FROM preview_record').get();
 host.select(state.view.choices.find(c=>c.id.startsWith(worldMode==='clock'?'TRAIN_BALANCE-':'WAIT-')).id);
 assert.deepEqual(db.prepare('SELECT * FROM preview_record').get(),before);
 state=await host.continue();assert.equal(state.pending,false);assert.equal(state.view.revision,1);
 if(worldMode==='clock'){status=projectApprovedStatus(state.view,saved.profile);assert.equal(status.balanceEvidence.sessions,1);}
 const after=inspectMigratedProfile(wrap(db),opts);host.close();db=reopen();
 host=openMigratedGameplayCandidate(wrap(db),{...opts,owner:'FRESH-B',newCommandId:()=>assert.fail('unexpected command')});
 const restored=await host.refresh();assert.equal(restored.view.revision,1);assert.deepEqual(restored.passages,state.passages);
 assert.deepEqual(inspectMigratedProfile(wrap(db),opts),after);host.close();
}));
test('invalid or age-bearing creation and absent exclusivity cannot create a database',async()=>scope('legacy',({db,opts})=>{
 for(const patch of [{profile:{...profile,age:18}},{profile:{...profile,version:1}},{assertExclusive:()=>false},{digest:()=> 'bad'}]){
  assert.throws(()=>initializeFreshAgeFreeV4(wrap(db),{...opts,...patch}));empty(db);
 }
}));
test('foreign table and existing V2 world are preserved',async()=>scope('legacy',({db,opts})=>{
 db.exec('CREATE TABLE foreign_data(value TEXT); INSERT INTO foreign_data VALUES(\'keep\')');
 assert.throws(()=>initializeFreshAgeFreeV4(wrap(db),opts),/must be empty/);
 assert.equal(db.prepare('SELECT value FROM foreign_data').get().value,'keep');
 db.exec('DROP TABLE foreign_data'); // disposable test fixture only
 const old=openPreviewStore(wrap(db),{mode:'create',digest,worldMode:'legacy',profile:null});
 createM1aDemoGateway({store:old,fixture,routeCatalog});
 const before=old.read();
 assert.throws(()=>initializeFreshAgeFreeV4(wrap(db),opts),/must be empty/);
 assert.equal(old.read(),before);old.close();
}));
for(const target of ['INSERT INTO preview_record','CREATE TABLE preview_terminal_index','COMMIT'])test('transaction rolls back on '+target,async()=>scope('clock',({db,opts})=>{
 const base=wrap(db),port={...base,exec:s=>{if(s.startsWith(target))throw Error('injected');return base.exec(s);},run:(s,...p)=>{if(s.startsWith(target))throw Error('injected');return base.run(s,...p);}};
 assert.throws(()=>initializeFreshAgeFreeV4(port,opts),/injected/);empty(db);
 const r=initializeFreshAgeFreeV4(base,opts);assert.equal(r.revision,0);
}));
test('lost commit acknowledgement preserves exactly one complete world and rejects retry',async()=>scope('clock',({db,opts})=>{
 const base=wrap(db),port={...base,exec:s=>{base.exec(s);if(s==='COMMIT')throw Error('lost acknowledgement');}};
 assert.throws(()=>initializeFreshAgeFreeV4(port,opts),/lost acknowledgement/);
 const after=inspectMigratedProfile(base,opts);assert.equal(after.revision,0);assert.deepEqual(after.profile,profile);
 assert.throws(()=>initializeFreshAgeFreeV4(base,opts),/must be empty/);
 assert.deepEqual(inspectMigratedProfile(base,opts),after);
}));
test('exclusivity lost during write rolls back all state',async()=>scope('legacy',({db,opts})=>{
 let held=true;const base=wrap(db),port={...base,run:(s,...p)=>{const result=base.run(s,...p);if(s.startsWith('INSERT INTO preview_profile'))held=false;return result;}};
 assert.throws(()=>initializeFreshAgeFreeV4(port,{...opts,assertExclusive:()=>held}),/exclusivity/);empty(db);
}));
