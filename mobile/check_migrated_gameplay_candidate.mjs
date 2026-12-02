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
import {novelPassage} from './b2_novel.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const digest=b=>createHash('sha256').update(b).digest('hex');
const wrap=d=>({exec:s=>d.exec(s),get:(s,...p)=>d.prepare(s).get(...p),run:(s,...p)=>d.prepare(s).run(...p),inTransaction:()=>d.isTransaction,close:()=>d.close()});
const profile={version:1,name:'Gameplay fixture',age:18,alias:null,background:'family',custom:null,allocation:{'0:0':6},alignment:'Undefined'};
async function use(worldMode,fn){
 const dir=mkdtempSync(join(tmpdir(),'gs-v3-gameplay-')),path=join(dir,'world.db');let old,db,other;
 try{
  old=openPreviewStore(wrap(new DatabaseSync(path)),{mode:'create',digest,profile,worldMode});
  const gateway=createM1aDemoGateway({store:old,fixture,routeCatalog,...worldMode==='clock'?{npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED}:{}});
  assert.equal((await gateway.submit({choice_id:'WAIT-0',command_id:'LEGACY-ONE'})).status,'committed');
  const opts={worldMode,digest,fixture,routeCatalog,assertExclusive:()=>true};
  db=new DatabaseSync(path);other=new DatabaseSync(path);
  const migrated=await migratePreviewProfileCandidate(wrap(db),{...opts,store:old,gateway,journal:{readRaw:()=>null,compareAndClear:()=>false}});
  assert.equal(migrated.status,'migrated');
  const rows=()=>({record:db.prepare('SELECT * FROM preview_record').get(),profile:db.prepare('SELECT * FROM preview_profile').get(),manifest:db.prepare('SELECT * FROM preview_manifest').get(),journal:db.prepare('SELECT * FROM preview_pending_v3').get()});
  let counter=0;
  const open=(connection=db,patch={})=>openMigratedGameplayCandidate(wrap(connection),{...opts,owner:'HOST-'+(++counter),newCommandId:()=> 'COMMAND-'+counter,renderPassage:novelPassage,...patch});
  await fn({db,other,rows,open,migrated,old});
 }finally{other?.close();db?.close();old?.close();rmSync(dir,{recursive:true,force:true});}
}
for(const mode of ['legacy','clock']){
 test(mode+' migrated actual gameplay commits exactly one action and preserves history/profile',()=>use(mode,async f=>{
  const h=f.open(),before=f.rows();let s=await h.refresh();
  assert.equal(s.view.revision,1);assert.equal(s.passages.length,1);const prior=s.passages;
  h.select(s.view.choices.find(c=>c.id.startsWith('WAIT-')).id);assert.deepEqual(f.rows(),before);
  s=await h.continue();assert.equal(s.pending,false);assert.equal(s.view.revision,2);assert.deepEqual(s.passages.slice(0,1),prior);
  const after=f.rows(),root=JSON.parse(after.record.bytes);assert.equal(root.receipts.length,2);assert.equal(root.receipts[1].command_id,'COMMAND-1');
  assert.deepEqual(root.receipts.slice(0,1),JSON.parse(before.record.bytes).receipts);assert.deepEqual(after.profile,before.profile);assert.deepEqual(after.manifest,before.manifest);assert.equal(after.journal.bytes,null);
  h.close();assert.throws(()=>h.refresh(),/exclusive gameplay host/);const reopened=f.open(f.other);const r=await reopened.refresh();
  assert.deepEqual(r.passages,s.passages);assert.equal(r.view.revision,2);assert.deepEqual(f.rows().record,after.record);reopened.close();
 }));
 test(mode+' simultaneous host cannot claim and legacy writer remains fenced',()=>use(mode,async f=>{
  const h=f.open(),before=f.rows();assert.throws(()=>f.open(f.other),/requires recovery/);assert.deepEqual(f.rows(),before);
  assert.throws(()=>f.old.read(),/incompatible preview database/);
  h.close();const next=f.open(f.other);assert.equal((await next.refresh()).view.revision,1);next.close();
 }));
 test(mode+' actual SQL update failure preserves journal and exact retry commits once',()=>use(mode,async f=>{
  const h=f.open();let s=await h.refresh();const before=f.rows();
  h.select(s.view.choices.find(c=>c.id.startsWith('WAIT-')).id);
  f.db.exec("CREATE TRIGGER fail_world BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected world write failure'); END;");
  s=await h.continue();assert.equal(s.pending,true);const uncertain=f.rows();assert.deepEqual(uncertain.record,before.record);assert.equal(JSON.parse(uncertain.journal.bytes).snapshot.pending.command_id,'COMMAND-1');
  assert.throws(()=>h.close(),/unresolved/);assert.throws(()=>f.open(f.other),/requires recovery/);
  f.db.exec('DROP TRIGGER fail_world');s=await h.refresh();assert.equal(s.pending,false);assert.equal(s.view.revision,2);assert.equal(f.rows().journal.bytes,null);
  assert.equal(JSON.parse(f.rows().record.bytes).receipts[1].command_id,'COMMAND-1');h.close();
 }));
 test(mode+' cleanup failure keeps committed receipt recoverable without duplicate effect',()=>use(mode,async f=>{
  const h=f.open();let s=await h.refresh();
  h.select(s.view.choices.find(c=>c.id.startsWith('WAIT-')).id);
  f.db.exec("CREATE TRIGGER fail_clear BEFORE UPDATE ON preview_pending_v3 WHEN OLD.bytes IS NOT NULL AND NEW.bytes IS NULL BEGIN SELECT RAISE(ABORT,'injected clear failure'); END;");
  s=await h.continue();assert.equal(s.pending,true);const committed=f.rows();assert.equal(committed.record.revision,2);assert.ok(committed.journal.bytes);assert.throws(()=>h.close(),/unresolved/);
  f.db.exec('DROP TRIGGER fail_clear');s=await h.refresh();assert.equal(s.pending,false);assert.equal(s.view.revision,2);assert.deepEqual(f.rows().record,committed.record);assert.equal(f.rows().journal.bytes,null);h.close();
 }));
 test(mode+' authority loss blocks active host and no automatic takeover',()=>use(mode,async f=>{
  let allowed=true;const h=f.open(f.db,{assertExclusive:()=>allowed});await h.refresh();const before=f.rows();allowed=false;
  assert.throws(()=>h.select('WAIT-1'),/exclusive gameplay host/);assert.throws(()=>h.continue(),/exclusive gameplay host/);assert.throws(()=>h.close(),/exclusive gameplay host/);assert.throws(()=>f.open(f.other),/requires recovery/);assert.deepEqual(f.rows(),before);
  allowed=true;h.close();
 }));
}
