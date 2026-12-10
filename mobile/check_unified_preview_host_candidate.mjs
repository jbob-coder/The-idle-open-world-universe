import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {openPreviewStore,previewIdentity} from './preview_store.mjs';
import {createPendingActionJournal} from './pending_action_journal.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
import {createM1aPlayerSession} from '../tools/m1a_player_session.mjs';
import {openUnifiedPreviewHostCandidate,prepareHostLockCandidate,HOST_LOCK_FILENAME} from './unified_preview_host_candidate.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const digest=b=>createHash('sha256').update(b).digest('hex');
const wrap=d=>({exec:s=>d.exec(s),get:(s,...p)=>d.prepare(s).get(...p),run:(s,...p)=>d.prepare(s).run(...p),inTransaction:()=>d.isTransaction,close:()=>d.close()});
const oldProfile={version:1,name:'Unified fixture',age:18,alias:null,background:'family',custom:null,allocation:{'0:0':6},alignment:'Undefined'};
const {age,...rest}=oldProfile;const profile={...rest,version:2};
async function use(worldMode,fn,p=oldProfile){
 const dir=mkdtempSync(join(tmpdir(),'gs-unified-')),path=join(dir,'world.db'),lockPath=join(dir,HOST_LOCK_FILENAME);let old,db,other,lock,lock2,kv;
 try{
  old=openPreviewStore(wrap(new DatabaseSync(path)),{mode:'create',digest,profile:p,worldMode});
  const gateway=createM1aDemoGateway({store:old,fixture,routeCatalog,...worldMode==='clock'?{npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED}:{}});
  assert.equal((await gateway.submit({choice_id:'WAIT-0',command_id:'LEGACY-ONE'})).status,'committed');
  db=new DatabaseSync(path);other=new DatabaseSync(path);lock=new DatabaseSync(lockPath);lock2=new DatabaseSync(lockPath);
  prepareHostLockCandidate(wrap(lock));
  kv=new DatabaseSync(join(dir,'kv.db'));kv.exec('CREATE TABLE kv(k TEXT PRIMARY KEY,v TEXT NOT NULL) STRICT');
  const identity=previewIdentity(worldMode),key=worldMode==='legacy'?'godseed-b2-legacy-pending-v1':'godseed-pending:'+identity.name+':'+identity.seed;
  const storage={getItemSync:k=>kv.prepare('SELECT v FROM kv WHERE k=?').get(k)?.v??null,setItemSync:(k,v)=>kv.prepare('INSERT INTO kv VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k,v),removeItemSync:k=>kv.prepare('DELETE FROM kv WHERE k=?').run(k)};
  const legacy=createPendingActionJournal(storage,{worldMode,identity});
  const journal={readRaw:()=>storage.getItemSync(key),compareAndClear:raw=>kv.prepare('DELETE FROM kv WHERE k=? AND v=?').run(key,raw).changes===1};
  const stage=async()=>{const session=createM1aPlayerSession({gateway:{...gateway,submit:async()=>{throw Error('lost before commit');}},newCommandId:()=> 'LEGACY-PENDING',pendingStore:legacy});const v=await session.refresh();session.select(v.view.choices.find(c=>c.id.startsWith('WAIT-')).id);assert.equal((await session.continue()).pending,true);};
  const open=(patch={})=>openUnifiedPreviewHostCandidate({db:wrap(db),lockDb:wrap(lock),worldMode,digest,fixture,routeCatalog,journal,assertLegacyRetired:()=>true,owner:'UNIFIED-HOST',newCommandId:()=> 'UNIFIED-COMMAND',allowHistoricalClock:worldMode==='clock',...patch});
  const competing=()=>open({db:wrap(other),lockDb:wrap(lock2),owner:'OTHER-HOST'});
  const rows=()=>({version:db.prepare('PRAGMA user_version').get().user_version,record:db.prepare('SELECT * FROM preview_record').get(),profile:db.prepare('SELECT * FROM preview_profile').get()});
  await fn({open,competing,rows,stage,journal,lock,lock2,db,other,old,storage,key});
 }finally{kv?.close();lock2?.close();lock?.close();other?.close();db?.close();old?.close();rmSync(dir,{recursive:true,force:true});}
}
for(const mode of ['legacy','clock']){
 test(mode+' one admitted host migrates and plays then releases actual file lock',()=>use(mode,async f=>{
  const prior=f.rows();const h=await f.open();assert.deepEqual(h.state(),{status:'ready',profile,recovered:'none'});assert.equal(f.lock.isTransaction,true);assert.equal(f.rows().version,3);assert.deepEqual(f.rows().record,prior.record);
  await assert.rejects(f.competing(),/locked|busy/i);assert.equal(f.lock2.isTransaction,false);
  const g=h.startGameplay();let s=await g.refresh();assert.equal(s.view.revision,1);
  g.select(s.view.choices.find(c=>c.id.startsWith('WAIT-')).id);s=await g.continue();assert.equal(s.view.revision,2);assert.equal(s.pending,false);
  assert.throws(()=>h.startGameplay(),/already started/);const committed=f.rows();
  h.close();assert.equal(f.lock.isTransaction,false);assert.throws(()=>g.refresh(),/exclusive unified host/);
  const next=await f.competing();assert.equal(next.state().status,'ready');assert.equal((await next.startGameplay().refresh()).view.revision,2);assert.deepEqual(f.rows(),committed);next.close();
 }));
 test(mode+' missing profile must be completed once before gameplay',()=>use(mode,async f=>{
  const h=await f.open();assert.equal(h.state().status,'needs-profile');assert.throws(()=>h.startGameplay(),/complete profile/);
  const before=f.rows();assert.throws(()=>h.completeProfile({...profile,age:18}),/invalid age-free profile/);assert.deepEqual(f.rows(),before);
  h.completeProfile(profile);assert.equal(h.state().status,'ready');assert.throws(()=>h.completeProfile(profile),/unavailable/);assert.deepEqual(f.rows().record,before.record);
  assert.equal((await h.startGameplay().refresh()).view.revision,1);h.close();
 },null));
 test(mode+' uncommitted recovery blocks and releases lock before explicit retry',()=>use(mode,async f=>{
  await f.stage();const before=f.rows(),raw=f.journal.readRaw();
  assert.deepEqual(await f.open(),{status:'blocked',reason:'explicit-retry-required'});assert.equal(f.lock.isTransaction,false);assert.deepEqual(f.rows(),before);assert.equal(f.journal.readRaw(),raw);
  const h=await f.open({retryUncommitted:true});assert.equal(h.state().recovered,'committed');assert.equal(f.journal.readRaw(),null);assert.equal((await h.startGameplay().refresh()).view.revision,2);h.close();
 }));
 test(mode+' denied retirement and residual legacy journal fail closed',()=>use(mode,async f=>{
  const before=f.rows();await assert.rejects(f.open({assertLegacyRetired:()=>false}),/retirement/);assert.deepEqual(f.rows(),before);assert.equal(f.lock.isTransaction,false);
  const h=await f.open();h.close();f.storage.setItemSync(f.key,'orphan');
  const migrated=f.rows();await assert.rejects(f.open(),/legacy pending record/);assert.deepEqual(f.rows(),migrated);assert.equal(f.journal.readRaw(),'orphan');assert.equal(f.lock.isTransaction,false);
 }));
 test(mode+' V4 reopened host rejects corrupt terminal index without overwriting world',()=>use(mode,async f=>{
  const initial=await f.open(),game=initial.startGameplay();
  const s=await game.refresh();game.select(s.view.choices.find(c=>c.id.startsWith('WAIT-')).id);
  assert.equal((await game.continue()).pending,false);
  initial.close();
  assert.equal(f.rows().version,4);
  const before=f.rows(),terminal=f.db.prepare('SELECT * FROM preview_terminal_index').get();
  f.db.prepare('UPDATE preview_terminal_index SET digest=? WHERE singleton=1').run('0'.repeat(64));
  await assert.rejects(f.open(),/V4 slot unavailable|terminal|invalid/);
  assert.deepEqual(f.rows(),before,'corrupt index must never change world');
  assert.equal(f.lock.isTransaction,false,'failed admission must release lock');
  f.db.prepare('UPDATE preview_terminal_index SET digest=? WHERE singleton=1').run(terminal.digest);
  const recovered=await f.open();
  assert.equal(recovered.state().status,'ready');
  assert.equal((await recovered.startGameplay().refresh()).view.revision,2);
  recovered.close();
 }));
 test(mode+' different-directory same-named lock does not authorize this world',()=>use(mode,async f=>{
  const altPath=join(mkdtempSync(join(tmpdir(),'godseed-alt-lock-')),HOST_LOCK_FILENAME);
  const alien=new DatabaseSync(altPath),owner=wrap(alien);
  try{
    prepareHostLockCandidate(owner);
    const before=f.rows();
    await assert.rejects(f.open({lockDb:owner}),/share verified directory/);
    assert.deepEqual(f.rows(),before);
    assert.equal(alien.isTransaction,false);
  }finally{alien.close();rmSync(altPath.slice(0,-HOST_LOCK_FILENAME.length),{recursive:true,force:true});}
 }));
 test(mode+' unresolved gameplay prevents normal lock release and competing admission',()=>use(mode,async f=>{
  const h=await f.open(),g=h.startGameplay();let s=await g.refresh();g.select(s.view.choices.find(c=>c.id.startsWith('WAIT-')).id);
  f.db.exec("CREATE TRIGGER fail_world BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected failure'); END;");
  s=await g.continue();assert.equal(s.pending,true);assert.throws(()=>h.close(),/unresolved/);assert.equal(f.lock.isTransaction,true);await assert.rejects(f.competing(),/locked|busy/i);
  f.db.exec('DROP TRIGGER fail_world');assert.equal((await g.refresh()).pending,false);h.close();assert.equal(f.lock.isTransaction,false);
 }));
}

// Historical fixtures deliberately represent E1; never relax the production default.
test('historical Clock without explicit opt-in remains blocked without mutation',()=>use('clock',async f=>{
 const before=f.rows(),raw=f.journal.readRaw();await assert.rejects(f.open({allowHistoricalClock:false}),/historical Clock admission not established/);
 assert.deepEqual(f.rows(),before);assert.equal(f.journal.readRaw(),raw);assert.equal(f.lock.isTransaction,false);
}));
