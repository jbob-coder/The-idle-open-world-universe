// P02 end-to-end reviewer gate: real V2 -> V3 -> V4 migrations, real
// deterministic world validator, real SQLite record/terminal/journal validators.
// Disposable native Node fixtures ONLY; not an Expo/Android acceptance test.
// The exclusive-host callback is a fixture, not evidence of old-writer retirement.
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {openPreviewStore} from './preview_store.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
import {migrateBoundPreviewProfileCandidate} from './bound_profile_migration_candidate.mjs';
import {openMigratedGameplayCandidate} from './migrated_gameplay_candidate.mjs';
import {inspectMigratedV4SlotCandidate} from './migrated_v4_slot_inspection_candidate.mjs';

const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const wrap=d=>({exec:s=>d.exec(s),get:(s,...p)=>d.prepare(s).get(...p),
  run:(s,...p)=>d.prepare(s).run(...p),inTransaction:()=>d.isTransaction,close:()=>d.close()});
const owner='V4-INSPECTOR-REVIEW';
const profile={version:1,name:'Slot inspection fixture',age:18,alias:null,
  background:'family',custom:null,allocation:{'0:0':6},alignment:'Undefined'};

async function useFixture(worldMode,fn){
 const dir=mkdtempSync(join(tmpdir(),'godseed-v4-inspect-e2e-'));
 let db=null,legacy=null,host=null,sequence=0;
 const snapshot=()=>({
  record:db.prepare('SELECT * FROM preview_record').get(),
  profile:db.prepare('SELECT * FROM preview_profile').get(),
  journal:db.prepare('SELECT * FROM preview_pending_v3').get(),
  terminal:db.prepare('SELECT * FROM preview_terminal_index').get()
 });
 try{
  db=new DatabaseSync(join(dir,'world.db'));
  legacy=openPreviewStore({...wrap(db),close:()=>{}},{mode:'create',digest,profile,worldMode});
  const gateway=createM1aDemoGateway({store:legacy,fixture,routeCatalog,
   ...(worldMode==='clock'?{npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED}:{})});
  assert.equal((await gateway.submit({choice_id:'WAIT-0',command_id:'INSPECT-LEGACY-ONE'})).status,'committed');
  legacy.close();legacy=null;

  const opts={worldMode,digest,fixture,routeCatalog,
    assertExclusive:()=>true,
    journal:{readRaw:()=>null,compareAndClear:()=>false}};
  const migrated=await migrateBoundPreviewProfileCandidate(wrap(db),opts);
  assert.equal(migrated.status,'migrated');
  assert.equal(db.prepare('PRAGMA user_version').get().user_version,3);
  const inspect=()=>inspectMigratedV4SlotCandidate(wrap(db),opts);
  const preV4=db.prepare('SELECT * FROM preview_record').get();
  assert.equal(inspect().state,'unavailable','a V3 world must not appear as V4');
  assert.deepEqual(db.prepare('SELECT * FROM preview_record').get(),preV4);

  host=openMigratedGameplayCandidate(wrap(db),{
    ...opts,owner,newCommandId:()=> 'INSPECT-V4-'+(++sequence)
  });
  assert.equal(db.prepare('PRAGMA user_version').get().user_version,4);
  await fn({db,inspect,snapshot,
    get host(){return host;},
    closeHost(){host.close();host=null;}
  });
  if(host){host.close();host=null;}
 }finally{
  legacy?.close();
  // A test failure may deliberately leave a pending journal; close the
  // disposable SQLite handle only, never silently settle saved commands.
  db?.close();
  rmSync(dir,{recursive:true,force:true});
 }
}

for(const mode of ['clock','legacy']){
 test(mode+' V4 real checkpoint inspection is occupied then ready without writing',()=>useFixture(mode,async f=>{
  const before=f.snapshot();
  assert.deepEqual(f.inspect(),{state:'occupied',name:profile.name,profileMissing:false});
  assert.deepEqual(f.snapshot(),before,'inspection did not change world, journal or ledger');
  f.closeHost();
  const after=f.snapshot();
  assert.equal(after.journal.owner,null);
  assert.deepEqual(f.inspect(),{state:'ready',name:profile.name,profileMissing:false});
  assert.deepEqual(f.snapshot(),after);
 }));
 test(mode+' V4 real inspector does not end a caller owned transaction',()=>useFixture(mode,async f=>{
  f.db.exec('BEGIN');
  try{
   const record=f.db.prepare('SELECT * FROM preview_record').get();
   assert.equal(f.inspect().state,'unavailable');
   assert.equal(f.db.isTransaction,true);
   assert.deepEqual(f.db.prepare('SELECT * FROM preview_record').get(),record);
  }finally{f.db.exec('ROLLBACK');}
 }));
 test(mode+' V4 real uncertain command stays pending until recovery',()=>useFixture(mode,async f=>{
  const initial=await f.host.refresh();
  const choice=initial.view.choices.find(c=>c.id.startsWith('WAIT-'));
  assert.ok(choice,'expected an actual prepared WAIT option');
  f.host.select(choice.id);
  f.db.exec("CREATE TRIGGER fail_world BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected world write failure'); END;");
  const unresolved=await f.host.continue();
  assert.equal(unresolved.pending,true);
  const before=f.snapshot();
  assert.ok(before.journal.bytes);
  assert.deepEqual(f.inspect(),{state:'pending',name:profile.name,profileMissing:false});
  assert.deepEqual(f.snapshot(),before,'inspect cannot settle an uncertain command');
  // Alter only disposable pending bytes; each malformed view is codec-valid,
  // but the actual restore controller rejects it. Restore exact original bytes
  // before allowing the real host to recover the original action.
  const mutate=[
   v=>{for(const k of Object.keys(v))if(!['world_id','epoch_id','actor_id','actor_visible_revision'].includes(k))delete v[k];},
   v=>{v.choices=[];},
   v=>{const c=v.choices.find(c=>c.choice_id===choice.id);c.prepared_ms--;},
   v=>{v.own_status.private_fact='secret';},
   v=>{v.choices.push({...v.choices[0]});}
  ];
  const setBytes=f.db.prepare('UPDATE preview_pending_v3 SET bytes=? WHERE singleton=1');
  try{
   for(const change of mutate){
    const envelope=JSON.parse(before.journal.bytes);change(envelope.snapshot.view);
    setBytes.run(JSON.stringify(envelope));
    const corrupt=f.snapshot();
    assert.equal(f.inspect().state,'unavailable','malformed presentation must not appear recoverable');
    assert.deepEqual(f.snapshot(),corrupt);
    assert.equal(f.db.isTransaction,false);
   }
  }finally{setBytes.run(before.journal.bytes);}
  assert.deepEqual(f.snapshot(),before);
  f.db.exec('DROP TRIGGER fail_world');
  const recovered=await f.host.refresh();
  assert.equal(recovered.pending,false);
  const after=f.snapshot();
  assert.equal(after.journal.bytes,null);
  assert.equal(f.inspect().state,'occupied');
  assert.deepEqual(f.snapshot(),after);
 }));
 test(mode+' V4 actual invalid terminal digest fails closed with no DB mutation',()=>useFixture(mode,async f=>{
  f.closeHost();
  f.db.prepare('UPDATE preview_terminal_index SET digest=? WHERE singleton=1').run('0'.repeat(64));
  const corrupt=f.snapshot();
  assert.equal(f.inspect().state,'unavailable');
  assert.deepEqual(f.snapshot(),corrupt);
 }));
}
