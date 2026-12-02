import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {openPreviewStore,previewIdentity} from './preview_store.mjs';
import {createPendingActionJournal} from './pending_action_journal.mjs';
import {recoverLegacyPendingForMigration} from './legacy_recovery_migration_gate.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
import {createM1aPlayerSession} from '../tools/m1a_player_session.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex');
const wrap=d=>({exec:s=>d.exec(s),get:(s,...p)=>d.prepare(s).get(...p),run:(s,...p)=>d.prepare(s).run(...p),inTransaction:()=>d.isTransaction,close:()=>d.close()});
async function use(mode,fn){
 const dir=mkdtempSync(join(tmpdir(),'gs-legacy-recovery-')),path=join(dir,'world.db'),kvPath=join(dir,'kv.db');
 let store,kv;
 const identity=previewIdentity(mode),key=mode==='legacy'?'godseed-b2-legacy-pending-v1':'godseed-pending:'+identity.name+':'+identity.seed;
 const profile={version:1,name:'Recovery fixture',age:18,alias:null,background:'family',custom:null,allocation:{'0:0':6},alignment:'Undefined'};
 const open=how=>openPreviewStore(wrap(new DatabaseSync(path)),{mode:how,digest:hash,profile:how==='create'?profile:null,worldMode:mode});
 const gateway=s=>createM1aDemoGateway({store:s,fixture,routeCatalog,...(mode==='clock'?{npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED}:{})});
 try{
  store=open('create');let g=gateway(store);
  kv=new DatabaseSync(kvPath);kv.exec('CREATE TABLE kv(k TEXT PRIMARY KEY,v TEXT NOT NULL) STRICT');
  const storage={getItemSync:k=>kv.prepare('SELECT v FROM kv WHERE k=?').get(k)?.v??null,setItemSync:(k,v)=>kv.prepare('INSERT INTO kv VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k,v),removeItemSync:k=>kv.prepare('DELETE FROM kv WHERE k=?').run(k)};
  const legacy=createPendingActionJournal(storage,{worldMode:mode,identity});
  const port={readRaw:()=>storage.getItemSync(key),compareAndClear:raw=>kv.prepare('DELETE FROM kv WHERE k=? AND v=?').run(key,raw).changes===1};
  const stage=async(how)=>{
   const wrapped={...g,submit:async command=>{if(how==='after')await g.submit(command);throw Error('lost acknowledgement');}};
   const session=createM1aPlayerSession({gateway:wrapped,newCommandId:()=> 'RECOVERY-ONE',pendingStore:legacy});
   const initial=await session.refresh();
   session.select(initial.view.choices.find(c=>c.id.startsWith('WAIT-')).id);
   const pending=await session.continue();assert.equal(pending.pending,true);assert.ok(port.readRaw());
   return port.readRaw();
  };
  const reopen=()=>{store.close();store=open('open');g=gateway(store);};
  const run=opts=>recoverLegacyPendingForMigration({worldMode:mode,store,gateway:g,journal:port,assertExclusive:()=>true,...opts});
  await fn({stage,reopen,run,port,legacy,storage,key,get store(){return store},get gateway(){return g},profile});
 }finally{store?.close();kv?.close();rmSync(dir,{recursive:true,force:true});}
}
for(const mode of ['legacy','clock']){
 test(mode+' empty journal admission is read-only and requires exclusivity',()=>use(mode,async f=>{
  const before=f.store.read();
  await assert.rejects(f.run({assertExclusive:()=>false}),/exclusivity/);
  assert.deepEqual(await f.run(),{status:'ready',recovered:'none',checkpoint:before});
  assert.equal(f.store.read(),before);assert.deepEqual(f.store.readProfile(),f.profile);
 }));
 test(mode+' committed lost acknowledgement clears exact journal without resubmit',()=>use(mode,async f=>{
  await f.stage('after');const committed=f.store.read();f.reopen();
  let submits=0;const r=await f.run({gateway:{...f.gateway,submit:async()=>{submits++;throw Error('must not resubmit')}}});
  assert.deepEqual(r,{status:'ready',recovered:'committed',checkpoint:committed});
  assert.equal(submits,0);assert.equal(f.port.readRaw(),null);assert.equal(f.store.read(),committed);
  assert.equal((await f.gateway.readFrame()).receipts.length,1);assert.deepEqual(f.store.readProfile(),f.profile);
 }));
 test(mode+' uncommitted action requires explicit retry and commits original command once',()=>use(mode,async f=>{
  const raw=await f.stage('before'),before=f.store.read();f.reopen();
  assert.deepEqual(await f.run(),{status:'blocked',reason:'explicit-retry-required'});
  assert.equal(f.port.readRaw(),raw);assert.equal(f.store.read(),before);
  const r=await f.run({retryUncommitted:true});assert.equal(r.recovered,'committed');
  const frame=await f.gateway.readFrame();assert.equal(frame.receipts.length,1);assert.equal(frame.receipts[0].command_id,'RECOVERY-ONE');
  assert.equal(f.port.readRaw(),null);assert.equal((await f.run()).checkpoint,r.checkpoint);
 }));
 test(mode+' superseded original command is rejected without resubmission',()=>use(mode,async f=>{
  await f.stage('before');assert.equal((await f.gateway.submit({choice_id:'WAIT-0',command_id:'OTHER-COMMIT'})).status,'committed');
  const before=f.store.read();f.reopen();let submits=0;
  const r=await f.run({gateway:{...f.gateway,submit:async()=>{submits++;throw Error('unexpected submit')}}});
  assert.equal(r.recovered,'superseded');assert.equal(submits,0);assert.equal(f.store.read(),before);
  assert.equal(f.port.readRaw(),null);assert.equal((await f.gateway.readFrame()).receipts[0].command_id,'OTHER-COMMIT');
 }));
 test(mode+' malformed or invalid prepared binding is preserved',()=>use(mode,async f=>{
  const raw=await f.stage('before'),before=f.store.read();
  f.storage.setItemSync(f.key,'{bad');await assert.rejects(f.run());assert.equal(f.port.readRaw(),'{bad');
  const bad=JSON.parse(raw);bad.snapshot.selected.prepared_ms++;bad.snapshot.pending.prepared_ms++;
  const bytes=JSON.stringify(bad);f.storage.setItemSync(f.key,bytes);
  await assert.rejects(f.run(),/selection scope/);assert.equal(f.port.readRaw(),bytes);assert.equal(f.store.read(),before);
 }));
 test(mode+' failed exact cleanup preserves committed recovery for a later attempt',()=>use(mode,async f=>{
  const raw=await f.stage('before');
  await assert.rejects(f.run({retryUncommitted:true,journal:{...f.port,compareAndClear:()=>false}}),/compare-and-clear/);
  assert.equal(f.port.readRaw(),raw);const committed=f.store.read();assert.equal((await f.gateway.readFrame()).receipts.length,1);
  f.reopen();assert.equal((await f.run()).recovered,'committed');assert.equal(f.store.read(),committed);assert.equal(f.port.readRaw(),null);
 }));
 test(mode+' failed world CAS retains pending journal and prevents migration admission',()=>use(mode,async f=>{
  const raw=await f.stage('before'),before=f.store.read();let attempts=0;
  const r=await f.run({retryUncommitted:true,gateway:{...f.gateway,submit:async()=>{attempts++;return {status:'pending'}}}});
  assert.equal(attempts,1);assert.deepEqual(r,{status:'blocked',reason:'terminal-proof-unavailable'});
  assert.equal(f.port.readRaw(),raw);assert.equal(f.store.read(),before);
 }));
 test(mode+' changed journal or lost exclusive authority blocks cleanup',()=>use(mode,async f=>{
  const raw=await f.stage('after'),before=f.store.read();let calls=0;
  await assert.rejects(f.run({assertExclusive:()=>++calls<4}),/exclusivity/);
  assert.equal(f.port.readRaw(),raw);
  await assert.rejects(f.run({gateway:{...f.gateway,reconcilePrepared:async binding=>{
    const result=await f.gateway.reconcilePrepared(binding);
    f.storage.setItemSync(f.key,raw+' ');return result;
  }}}),/journal changed/);
  assert.equal(f.port.readRaw(),raw+' ');assert.equal(f.store.read(),before);
 }));
}

for(const mode of ['legacy','clock']){
 test(mode+' foreign committed proof cannot clear unrelated durable history',()=>use(mode,async a=>use(mode,async b=>{
  const raw=await a.stage('before');
  assert.equal((await a.gateway.submit({choice_id:'WAIT-0',command_id:'OTHER-COMMIT'})).status,'committed');
  assert.equal((await b.gateway.submit({choice_id:'WAIT-0',command_id:'RECOVERY-ONE'})).status,'committed');
  const before=a.store.read(),foreign=b.store.read();
  await assert.rejects(a.run({gateway:b.gateway}),/recovery frame does not match durable checkpoint/);
  assert.equal(a.port.readRaw(),raw);assert.equal(a.store.read(),before);assert.equal(b.store.read(),foreign);
 })));
 test(mode+' foreign superseded proof cannot clear actually committed action',()=>use(mode,async a=>use(mode,async b=>{
  const raw=await a.stage('after');
  assert.equal((await b.gateway.submit({choice_id:'WAIT-0',command_id:'OTHER-COMMIT'})).status,'committed');
  const before=a.store.read(),foreign=b.store.read();
  await assert.rejects(a.run({gateway:b.gateway}),/recovery frame does not match durable checkpoint/);
  assert.equal(a.port.readRaw(),raw);assert.equal(a.store.read(),before);assert.equal(b.store.read(),foreign);
  assert.equal((await a.run()).recovered,'committed');assert.equal(a.port.readRaw(),null);assert.equal(a.store.read(),before);
 })));
 test(mode+' modified terminal receipt evidence is not durable proof',()=>use(mode,async a=>{
  const raw=await a.stage('after'),before=a.store.read();
  await assert.rejects(a.run({gateway:{...a.gateway,reconcilePrepared:async binding=>{
   const result=await a.gateway.reconcilePrepared(binding);assert.equal(result.status,'committed');
   return {...result,receipt:{...result.receipt,visible_event_ids:['ALTERED-EVIDENCE']}};
  }}}),/terminal proof does not match durable receipt/);
  assert.equal(a.port.readRaw(),raw);assert.equal(a.store.read(),before);
  assert.equal((await a.run()).recovered,'committed');assert.equal(a.port.readRaw(),null);assert.equal(a.store.read(),before);
 }));
}
