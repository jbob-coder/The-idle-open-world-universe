import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,existsSync,openSync,closeSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createNativeHostConnections} from './native_host_connections_candidate.mjs';
const name='godseed-b2-clock-preview-v1.db',lockName='godseed-host-lock.db',epoch='E-'+'a'.repeat(32);
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'godseed-native-')),target=join(dir,name),lockPath=join(dir,lockName),handles=[];
 const flags={live:true,createAck:false,authorityLoss:false,created:0};
 t.after(()=>{for(const h of handles){if(h.closed)continue;if(h.db.isTransaction)h.db.exec('ROLLBACK');h.db.close();}rmSync(dir,{recursive:true,force:true});});
 const sqlite={defaultDatabaseDirectory:dir+'/SQLite',openDatabaseSync(n,o,uri){assert.equal(uri,pathToFileURL(dir).href);assert.equal(o.useNewConnection,true);const db=new DatabaseSync(join(dir,n));db.exec('PRAGMA synchronous=OFF; PRAGMA busy_timeout=0');const h={db,closed:false};handles.push(h);return {execSync:s=>db.exec(s),getFirstSync:(s,...p)=>db.prepare(s).get(...p),runSync:(s,...p)=>db.prepare(s).run(...p),isInTransactionSync:()=>db.isTransaction,closeSync(){db.close();h.closed=true;}};}};
 const options={sqlite,documentUri:pathToFileURL(dir).href,exists:existsSync,identityFor:m=>({name:m==='clock'?name:'godseed-b2-preview-v1.db',appId:1196642354}),assertLegacyRetired:()=>flags.live,createExclusive(path){assert.equal(path,target);closeSync(openSync(path,'wx'));flags.created++;if(flags.authorityLoss)flags.live=false;if(flags.createAck)throw Error('lost create acknowledgement');return true;}};
 const adapter=createNativeHostConnections(options);
 function prepare(){const {lockDb}=adapter.openFreshLock();lockDb.exec("CREATE TABLE reservation(epoch TEXT NOT NULL); INSERT INTO reservation VALUES('"+epoch+"'); BEGIN IMMEDIATE");return lockDb;}
 function create(lockDb,override){return adapter.createFreshClock({expectedEpoch:epoch,verifyReservation:override??(()=>lockDb.inTransaction()&&lockDb.get('SELECT epoch FROM reservation').epoch===epoch)});}
 return {dir,target,lockPath,handles,flags,adapter,options,prepare,create};
}
test('real exclusive creation preserves same lock and EXTRA durability',t=>{const f=fixture(t),lock=f.prepare();assert.equal(lock.get('PRAGMA synchronous').synchronous,3);const p=f.create(lock);assert.equal(p.lockDb,lock);assert.equal(p.db.get('PRAGMA synchronous').synchronous,3);assert.equal(p.db.get('SELECT count(*) AS n FROM sqlite_master').n,0);assert.equal(f.flags.created,1);const competitor=new DatabaseSync(f.lockPath);try{competitor.exec('PRAGMA busy_timeout=0');assert.throws(()=>competitor.exec('BEGIN IMMEDIATE'));}finally{competitor.close();}assert.throws(()=>f.adapter.createFreshClock({expectedEpoch:epoch,verifyReservation:()=>true}));f.adapter.closeWorldWhileLocked();p.lockDb.exec('ROLLBACK');f.adapter.closeAfterHost(true);assert.equal(f.adapter.state(),'closed');assert.ok(existsSync(f.target));});
test('no lock transaction refuses creation and retains port',t=>{const f=fixture(t),lock=f.prepare();lock.exec('ROLLBACK');assert.throws(()=>f.create(lock));assert.equal(f.flags.created,0);assert.equal(f.adapter.state(),'quarantined');});
test('reservation mismatch refuses before creating',t=>{const f=fixture(t),lock=f.prepare();assert.throws(()=>f.create(lock,()=>false));assert.equal(f.flags.created,0);assert.equal(f.handles[0].db.isTransaction,true);});
test('existing target is never opened or modified',t=>{const f=fixture(t);writeFileSync(f.target,'preserve');assert.throws(()=>f.adapter.openFreshLock());assert.equal(f.handles.length,0);assert.equal(f.flags.created,0);});
test('orphan sidecar blocks fresh connection',t=>{const f=fixture(t);writeFileSync(f.target+'-wal','preserve');assert.throws(()=>f.adapter.openFreshLock());assert.equal(f.handles.length,0);});
test('target appearing after lock preparation is preserved',t=>{const f=fixture(t),lock=f.prepare();writeFileSync(f.target,'preserve');assert.throws(()=>f.create(lock));assert.equal(f.flags.created,0);assert.equal(f.handles[0].db.isTransaction,true);});
test('lost exclusive-create acknowledgement retains file and lock',t=>{const f=fixture(t),lock=f.prepare();f.flags.createAck=true;assert.throws(()=>f.create(lock));assert.ok(existsSync(f.target));assert.equal(f.handles[0].db.isTransaction,true);assert.equal(f.adapter.state(),'quarantined');assert.throws(()=>f.create(lock));assert.equal(f.flags.created,1);});
test('authority loss after file creation retains lock and prevents reopening',t=>{const f=fixture(t),lock=f.prepare();f.flags.authorityLoss=true;assert.throws(()=>f.create(lock));assert.equal(f.handles[0].db.isTransaction,true);assert.ok(existsSync(f.target));f.flags.live=true;assert.throws(()=>f.create(lock));assert.equal(f.adapter.state(),'quarantined');});
test('existing world path still opens and verifies EXTRA',t=>{const f=fixture(t),db=new DatabaseSync(f.target);db.exec('PRAGMA application_id=1196642354');db.close();new DatabaseSync(f.lockPath).close();const p=f.adapter.open('clock',l=>{l.exec('BEGIN IMMEDIATE');return true;});assert.equal(p.db.get('PRAGMA synchronous').synchronous,3);assert.equal(p.lockDb.get('PRAGMA synchronous').synchronous,3);f.adapter.closeWorldWhileLocked();p.lockDb.exec('ROLLBACK');f.adapter.closeAfterHost(true);assert.equal(f.adapter.state(),'closed');});
test('unsupported WAL is refused without journal conversion',t=>{const f=fixture(t),db=new DatabaseSync(f.target);db.exec('PRAGMA application_id=1196642354; PRAGMA journal_mode=WAL');db.close();new DatabaseSync(f.lockPath).close();assert.throws(()=>f.adapter.open('clock',l=>{l.exec('BEGIN IMMEDIATE');return true;}));const again=new DatabaseSync(f.target);try{assert.equal(again.prepare('PRAGMA journal_mode').get().journal_mode,'wal');}finally{again.close();}});
