import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {openPreviewStore,previewIdentity} from './preview_store.mjs';
import {createPendingActionJournal} from './pending_action_journal.mjs';
import {migrateBoundPreviewProfileCandidate as migrate} from './bound_profile_migration_candidate.mjs';
import {migratePreviewProfileCandidate as unbound,inspectMigratedProfile} from './atomic_profile_migration_candidate.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
import {createM1aPlayerSession} from '../tools/m1a_player_session.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const digest=b=>createHash('sha256').update(b).digest('hex');
const wrap=d=>({exec:s=>d.exec(s),get:(s,...p)=>d.prepare(s).get(...p),run:(s,...p)=>d.prepare(s).run(...p),inTransaction:()=>d.isTransaction,close:()=>d.close()});
const profile={version:1,name:'Migration fixture',age:18,alias:null,background:'family',custom:null,allocation:{'0:0':6},alignment:'Undefined'};
async function use(worldMode,fn){
 const dir=mkdtempSync(join(tmpdir(),'gs-bound-migration-'));const stores=[],dbs=[];
 try{
  const open=path=>{const db=new DatabaseSync(join(dir,path));dbs.push(db);return db;};
  const make=name=>{
   const d=open(name+'.db');
   // Store owns a borrowed connection in these fixtures; cleanup closes it once.
   const store=openPreviewStore({...wrap(d),close:()=>{}},{mode:'create',digest,profile,worldMode});stores.push(store);
   const gateway=createM1aDemoGateway({store,fixture,routeCatalog,...worldMode==='clock'?{npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED}:{}});
   return {d,store,gateway};
  };
  const a=make('target'),b=make('foreign');const kv=open('kv.db');kv.exec('CREATE TABLE kv(k TEXT PRIMARY KEY,v TEXT NOT NULL) STRICT');
  const id=previewIdentity(worldMode),key=worldMode==='legacy'?'godseed-b2-legacy-pending-v1':'godseed-pending:'+id.name+':'+id.seed;
  const storage={getItemSync:k=>kv.prepare('SELECT v FROM kv WHERE k=?').get(k)?.v??null,setItemSync:(k,v)=>kv.prepare('INSERT INTO kv VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k,v),removeItemSync:k=>kv.prepare('DELETE FROM kv WHERE k=?').run(k)};
  const pendingStore=createPendingActionJournal(storage,{worldMode,identity:id});
  const journal={readRaw:()=>storage.getItemSync(key),compareAndClear:raw=>kv.prepare('DELETE FROM kv WHERE k=? AND v=?').run(key,raw).changes===1};
  const opts={worldMode,digest,fixture,routeCatalog,journal,assertExclusive:()=>true};
  const stage=async after=>{const session=createM1aPlayerSession({gateway:{...a.gateway,submit:async cmd=>{if(after)await a.gateway.submit(cmd);throw Error('lost acknowledgement');}},newCommandId:()=> 'BOUND-ONE',pendingStore});const model=await session.refresh();session.select(model.view.choices.find(c=>c.id.startsWith('WAIT-')).id);assert.equal((await session.continue()).pending,true);};
  const raw=x=>x.d.prepare('SELECT bytes FROM preview_record').get().bytes;
  const version=x=>x.d.prepare('PRAGMA user_version').get().user_version;
  await fn({a,b,opts,stage,raw,version});
 }finally{for(const s of stores)s.close();for(const d of dbs.reverse()){if(d.isTransaction)d.exec('ROLLBACK');d.close()}rmSync(dir,{recursive:true,force:true});}
}
for(const mode of ['legacy','clock']){
 test(mode+' original external gateway can commit into byte-identical wrong world before migration rejects',()=>use(mode,async f=>{
  await f.stage(false);const before=f.raw(f.a),journal=f.opts.journal.readRaw();assert.equal(f.raw(f.b),before);
  await assert.rejects(unbound(wrap(f.a.d),{...f.opts,store:f.a.store,gateway:f.b.gateway,retryUncommitted:true}),/terminal proof does not match durable receipt|recovery frame does not match durable checkpoint/);
  assert.equal(f.raw(f.a),before);assert.notEqual(f.raw(f.b),before);assert.equal(JSON.parse(f.raw(f.b)).receipts[0].command_id,'BOUND-ONE');
  assert.equal(f.version(f.a),2);assert.equal(f.opts.journal.readRaw(),journal);
 }));
 test(mode+' bound migration refuses external authority and retries only against target connection',()=>use(mode,async f=>{
  await f.stage(false);const before=f.raw(f.a),journal=f.opts.journal.readRaw();assert.equal(f.raw(f.b),before);
  for(const extra of [{store:f.b.store},{gateway:f.b.gateway}])await assert.rejects(migrate(wrap(f.a.d),{...f.opts,...extra,retryUncommitted:true}),/external store or gateway/);
  assert.equal(f.raw(f.a),before);assert.equal(f.raw(f.b),before);assert.equal(f.opts.journal.readRaw(),journal);
  assert.deepEqual(await migrate(wrap(f.a.d),f.opts),{status:'blocked',reason:'explicit-retry-required'});
  assert.equal(f.raw(f.a),before);assert.equal(f.opts.journal.readRaw(),journal);
  const out=await migrate(wrap(f.a.d),{...f.opts,retryUncommitted:true});assert.equal(out.status,'migrated');assert.equal(out.revision,1);
  assert.equal(JSON.parse(out.checkpoint).receipts[0].command_id,'BOUND-ONE');
  assert.equal(f.version(f.a),3);assert.equal(f.version(f.b),2);assert.equal(f.raw(f.b),before);assert.equal(f.opts.journal.readRaw(),null);
  assert.equal(inspectMigratedProfile(wrap(f.a.d),f.opts).checkpoint,out.checkpoint);
 }));
 test(mode+' bound lost acknowledgement preserves committed bytes and leaves caller connection open',()=>use(mode,async f=>{
  await f.stage(true);const before=f.raw(f.a),foreign=f.raw(f.b);
  const out=await migrate(wrap(f.a.d),f.opts);assert.equal(out.recovered,'committed');assert.equal(out.checkpoint,before);assert.equal(f.raw(f.a),before);assert.equal(f.raw(f.b),foreign);assert.equal(f.version(f.a),3);assert.equal(f.opts.journal.readRaw(),null);
  assert.equal(inspectMigratedProfile(wrap(f.a.d),f.opts).revision,1);
 }));
 test(mode+' bound admission denies absent exclusivity without changing either world',()=>use(mode,async f=>{
  await f.stage(false);const before=f.raw(f.a),foreign=f.raw(f.b),journal=f.opts.journal.readRaw();
  await assert.rejects(migrate(wrap(f.a.d),{...f.opts,assertExclusive:()=>false,retryUncommitted:true}),/exclusivity/);
  assert.equal(f.raw(f.a),before);assert.equal(f.raw(f.b),foreign);assert.equal(f.opts.journal.readRaw(),journal);assert.equal(f.version(f.a),2);
 }));
}
