import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,mkdirSync,existsSync,openSync,closeSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createNativeHostConnections} from './native_host_connections_candidate.mjs';
import {reserveFreshClockEpoch,readReservedClockEpoch,resolveClockAdmissionEpoch} from './durable_epoch_reservation_candidate.mjs';
const epoch='E-'+'a'.repeat(32),name='godseed-b2-clock-preview-v1.db';
function setup(t){
 const dir=mkdtempSync(join(tmpdir(),'gs-registry-')),target=join(dir,name),lockPath=join(dir,'godseed-host-lock.db'),handles=[];mkdirSync(join(dir,'SQLite'));
 t.after(()=>{for(const h of handles){if(h.closed)continue;if(h.db.isTransaction)h.db.exec('ROLLBACK');h.db.close();}rmSync(dir,{recursive:true,force:true});});
 let created=0;
 const sqlite={defaultDatabaseDirectory:join(dir,'SQLite'),openDatabaseSync(n,o,uri){assert.equal(o.useNewConnection,true);assert.equal(uri,pathToFileURL(dir).href);const db=new DatabaseSync(join(dir,n));db.exec('PRAGMA synchronous=OFF; PRAGMA busy_timeout=0');const h={db,closed:false};handles.push(h);return {execSync:s=>db.exec(s),getFirstSync:(s,...p)=>db.prepare(s).get(...p)??null,runSync:(s,...p)=>db.prepare(s).run(...p),isInTransactionSync:()=>db.isTransaction,closeSync(){db.close();h.closed=true;}};}};
 const adapter=createNativeHostConnections({sqlite,documentUri:pathToFileURL(dir).href,exists:existsSync,identityFor:()=>({name,appId:0x47535032}),assertLegacyRetired:()=>true,createExclusive(path){assert.equal(path,target);closeSync(openSync(path,'wx'));created++;return true;}});
 const {lockDb:lock}=adapter.openFreshLock();
 // Synthetic lock bootstrap only; actual reservation and native ports below.
 lock.exec("PRAGMA application_id=0x47534c4b; PRAGMA user_version=1; CREATE TABLE host_lock(singleton INTEGER PRIMARY KEY CHECK(singleton=1),scope TEXT NOT NULL) STRICT; INSERT INTO host_lock VALUES(1,'godseed-preview-host-v1');");
 const reserve=()=>reserveFreshClockEpoch(lock,{assertRetired:()=>true,targetAbsent:()=>['','-journal','-wal','-shm'].every(s=>!existsSync(target+s)),makeEpoch:()=>epoch,installRegistry:true});
 const verify=r=>readReservedClockEpoch(lock,{assertExclusive:()=>lock.inTransaction(),expectedReservation:r})===r.epoch;
 const readDisk=()=>{const db=new DatabaseSync(lockPath,{readOnly:true});try{return db.prepare('SELECT epoch FROM clock_epoch_reservation').get().epoch;}finally{db.close();}};
 return {adapter,lock,reserve,verify,readDisk,created:()=>created,target,lockPath,handles};
}
test('real durable reservation survives continuous lock, exclusive creation and close',t=>{const f=setup(t),r=f.reserve();assert.equal(f.readDisk(),epoch);assert.equal(f.lock.inTransaction(),false);f.lock.exec('BEGIN IMMEDIATE');const ports=f.adapter.createFreshClock({expectedEpoch:r.epoch,verifyReservation:()=>f.verify(r)});assert.equal(ports.lockDb,f.lock);assert.equal(ports.db.get('PRAGMA synchronous').synchronous,3);assert.equal(resolveClockAdmissionEpoch(ports.lockDb,{assertExclusive:()=>true,expectedReservation:r}),epoch);const rival=new DatabaseSync(f.lockPath);try{rival.exec('PRAGMA busy_timeout=0');assert.throws(()=>rival.exec('BEGIN IMMEDIATE'));}finally{rival.close();}f.adapter.closeWorldWhileLocked();ports.lockDb.exec('ROLLBACK');f.adapter.closeAfterHost(true);assert.equal(f.readDisk(),epoch);assert.equal(f.created(),1);});
test('foreign reservation rejects creation without discarding durable identity',t=>{const f=setup(t),r=f.reserve();f.lock.exec('BEGIN IMMEDIATE');assert.throws(()=>f.adapter.createFreshClock({expectedEpoch:'E-'+'b'.repeat(32),verifyReservation:()=>f.verify({epoch:'E-'+'b'.repeat(32)})}));assert.equal(f.created(),0);assert.equal(f.adapter.state(),'quarantined');assert.equal(f.handles[0].db.isTransaction,true);assert.equal(f.readDisk(),r.epoch);});
test('reserved target appearing before creation remains intact',t=>{const f=setup(t),r=f.reserve();f.lock.exec('BEGIN IMMEDIATE');writeFileSync(f.target,'preserve');assert.throws(()=>f.adapter.createFreshClock({expectedEpoch:r.epoch,verifyReservation:()=>f.verify(r)}));assert.equal(readFileSync(f.target,'utf8'),'preserve');assert.equal(f.created(),0);assert.equal(f.readDisk(),epoch);assert.equal(f.handles[0].db.isTransaction,true);});
test('second reservation refused before file mutation',t=>{const f=setup(t);f.reserve();assert.throws(()=>f.reserve(),/existing reservation preserved/);assert.equal(f.lock.inTransaction(),false);assert.equal(f.readDisk(),epoch);assert.equal(f.created(),0);});
