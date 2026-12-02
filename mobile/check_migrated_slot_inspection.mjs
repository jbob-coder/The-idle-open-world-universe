import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {openPreviewStore} from './preview_store.mjs';
import {migratePreviewProfileCandidate} from './atomic_profile_migration_candidate.mjs';
import {openMigratedGameplayCandidate} from './migrated_gameplay_candidate.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
import {inspectMigratedSlotCandidate} from './migrated_slot_inspection.mjs';
import {readFencedPendingJournalInfo} from './fenced_pending_journal_candidate.mjs';
import {novelPassage} from './b2_novel.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const digest=b=>createHash('sha256').update(b).digest('hex');
const wrap=d=>({exec:s=>d.exec(s),get:(s,...p)=>d.prepare(s).get(...p),run:(s,...p)=>d.prepare(s).run(...p),inTransaction:()=>d.isTransaction,close:()=>d.close()});
const profile={version:1,name:'Gameplay fixture',age:18,alias:null,background:'family',custom:null,allocation:{'0:0':6},alignment:'Undefined'};
async function use(worldMode,fn,creationProfile=profile){
 const dir=mkdtempSync(join(tmpdir(),'gs-v3-gameplay-')),path=join(dir,'world.db');let old,db,other;
 try{
  old=openPreviewStore(wrap(new DatabaseSync(path)),{mode:'create',digest,profile:creationProfile,worldMode});
  const gateway=createM1aDemoGateway({store:old,fixture,routeCatalog,...worldMode==='clock'?{npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED}:{}});
  assert.equal((await gateway.submit({choice_id:'WAIT-0',command_id:'LEGACY-ONE'})).status,'committed');
  const opts={worldMode,digest,fixture,routeCatalog,assertExclusive:()=>true};
  db=new DatabaseSync(path);other=new DatabaseSync(path);
  const migrated=await migratePreviewProfileCandidate(wrap(db),{...opts,store:old,gateway,journal:{readRaw:()=>null,compareAndClear:()=>false}});
  assert.equal(migrated.status,'migrated');
  const rows=()=>({record:db.prepare('SELECT * FROM preview_record').get(),profile:db.prepare('SELECT * FROM preview_profile').get(),manifest:db.prepare('SELECT * FROM preview_manifest').get(),journal:db.prepare('SELECT * FROM preview_pending_v3').get()});
  let counter=0;
  const open=(connection=db,patch={})=>openMigratedGameplayCandidate(wrap(connection),{...opts,owner:'HOST-'+(++counter),newCommandId:()=> 'COMMAND-'+counter,renderPassage:novelPassage,...patch});
  await fn({db,other,rows,open,migrated,old,opts});
 }finally{other?.close();db?.close();old?.close();rmSync(dir,{recursive:true,force:true});}
}
const unavailable={state:'unavailable',name:null,profileMissing:null};
for(const mode of ['legacy','clock']){
 test(mode+' V3 menu inspection is read-only through idle, occupied and actual unresolved action',()=>use(mode,async f=>{
  const inspect=()=>inspectMigratedSlotCandidate(wrap(f.other),f.opts);
  const expected={state:'ready',name:'Gameplay fixture',profileMissing:false};
  const check=(state)=>{const before=f.rows(),result=inspect();assert.deepEqual(result,{...expected,state});assert.deepEqual(f.rows(),before);assert.equal(f.other.isTransaction,false);};
  check('ready');
  const h=f.open();let s=await h.refresh();check('occupied');
  h.select(s.view.choices.find(c=>c.id.startsWith('WAIT-')).id);check('occupied');
  f.db.exec("CREATE TRIGGER fail_menu_world BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'test failure'); END;");
  s=await h.continue();assert.equal(s.pending,true);check('pending');
  f.db.exec('DROP TRIGGER fail_menu_world');s=await h.refresh();assert.equal(s.pending,false);check('occupied');
  h.close();check('ready');
  assert.equal(f.rows().record.revision,2);
 }));
 test(mode+' malformed or orphan V3 journal and corrupt profile are unavailable, never empty',()=>use(mode,async f=>{
  const inspect=()=>inspectMigratedSlotCandidate(wrap(f.other),f.opts);
  const pristine=f.rows();
  for(const sql of [
   "UPDATE preview_pending_v3 SET owner='HOST',bytes='{bad'",
   "UPDATE preview_pending_v3 SET owner=NULL,bytes='{}'",
   "UPDATE preview_pending_v3 SET owner='invalid owner',bytes=NULL",
   "UPDATE preview_pending_v3 SET owner=NULL,bytes=NULL,revision=9007199254740991"
  ]){
   f.db.exec(sql);const corrupt=f.rows();assert.deepEqual(inspect(),unavailable);assert.deepEqual(f.rows(),corrupt);
   const j=pristine.journal;f.db.prepare('UPDATE preview_pending_v3 SET owner=?,bytes=?,revision=?').run(j.owner,j.bytes,j.revision);
  }
  f.db.prepare('UPDATE preview_profile SET digest=?').run('0'.repeat(64));
  const corrupt=f.rows();assert.deepEqual(inspect(),unavailable);assert.deepEqual(f.rows(),corrupt);
 }));
 test(mode+' missing profile differs from corrupt slot and inspector cannot join a foreign transaction',()=>use(mode,async f=>{
  assert.deepEqual(inspectMigratedSlotCandidate(wrap(f.other),f.opts),{state:'ready',name:null,profileMissing:true});
  assert.throws(()=>readFencedPendingJournalInfo(wrap(f.other),{worldMode:mode}),/requires transaction/);
  f.other.exec('BEGIN');
  try{assert.deepEqual(inspectMigratedSlotCandidate(wrap(f.other),f.opts),unavailable);assert.equal(f.other.isTransaction,true);}
  finally{f.other.exec('ROLLBACK');}
 },null));
}
