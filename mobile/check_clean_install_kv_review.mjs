import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,mkdirSync,existsSync,writeFileSync,unlinkSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createLegacyKvBinding} from './legacy_kv_binding_candidate.mjs';
const clock={name:'godseed-b2-clock-preview-v1.db',seed:'M1A-FIXTURE-clock-v1',appId:0x47535032},legacy={name:'godseed-b2-preview-v1.db',seed:'M1A-FIXTURE-v1',appId:0x47535031};
const key='godseed-pending:'+clock.name+':'+clock.seed;
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'godseed-kv-')),directory=join(dir,'SQLite'),path=join(directory,'ExpoSQLiteStorage');mkdirSync(directory);
 const flags={live:true,proof:true,unknown:false},handles=[];let opens=0;
 t.after(()=>{for(const h of handles){if(!h.closed){if(h.db.isTransaction)h.db.exec('ROLLBACK');h.db.close();}}rmSync(dir,{recursive:true,force:true});});
 const sqlite={defaultDatabaseDirectory:directory,openDatabaseSync(name,o){assert.equal(name,'ExpoSQLiteStorage');assert.equal(o.useNewConnection,true);opens++;const db=new DatabaseSync(path);db.exec('PRAGMA synchronous=OFF');const h={db,closed:false};handles.push(h);return {execSync:s=>db.exec(s),getFirstSync:(s,...p)=>db.prepare(s).get(...p)??null,getAllSync:(s,...p)=>db.prepare(s).all(...p),runSync:(s,...p)=>db.prepare(s).run(...p),isInTransactionSync:()=>db.isTransaction,closeSync(){db.close();h.closed=true;}};}};
 const options={sqlite,exists:p=>flags.unknown?null:existsSync(p),worldMode:'clock',identity:clock,assertExclusive:()=>flags.live};
 function bind(override={}){return createLegacyKvBinding({...options,...override});}
 function init(mode='delete'){const db=new DatabaseSync(path);db.exec('PRAGMA journal_mode='+mode+'; PRAGMA user_version=1; CREATE TABLE storage(key TEXT PRIMARY KEY NOT NULL,value TEXT);');db.prepare('INSERT INTO storage VALUES(?,?)').run(key,'pending');db.prepare('INSERT INTO storage VALUES(?,?)').run('unrelated','preserve');db.close();}
 return {path,flags,handles,bind,init,opens:()=>opens,proof:()=>flags.proof};
}
test('historical default refuses missing KV without creating a file',t=>{const f=fixture(t),b=f.bind();assert.throws(()=>b.open(),/missing/);assert.equal(f.opens(),0);assert.equal(existsSync(f.path),false);});
test('Clock absence is provisional, verified reads are null, no deletion or database creation',t=>{const f=fixture(t),b=f.bind({proveAbsent:f.proof});const raw=b.open();assert.equal(raw.readRaw(),null);assert.throws(()=>raw.compareAndClear('pending'),/cannot clear/);b.assertAbsentStable();b.close();assert.equal(b.state(),'closed');assert.equal(f.opens(),0);assert.equal(existsSync(f.path),false);});
test('unverified absence is never exposed as null and remains quarantined',t=>{const f=fixture(t),b=f.bind({proveAbsent:f.proof});f.flags.proof=false;const raw=b.open();assert.throws(()=>raw.readRaw(),/not authorized/);f.flags.proof=true;assert.throws(()=>raw.readRaw());assert.equal(b.state(),'quarantined');});
test('Legacy cannot use absent journal policy',t=>{const f=fixture(t);assert.throws(()=>f.bind({worldMode:'legacy',identity:legacy,proveAbsent:f.proof}),/policy/);});
test('wrong Clock identity cannot use absence policy',t=>{const f=fixture(t);assert.throws(()=>f.bind({identity:{...clock,seed:'foreign'},proveAbsent:f.proof}),/policy/);});
for(const suffix of ['-journal','-wal','-shm'])test('orphan '+suffix+' is preserved',t=>{const f=fixture(t);writeFileSync(f.path+suffix,'preserve');const b=f.bind({proveAbsent:f.proof});assert.throws(()=>b.open(),/sidecars/);assert.equal(f.opens(),0);assert.ok(existsSync(f.path+suffix));});
for(const suffix of ['','-journal','-wal','-shm'])test('late KV appearance '+(suffix||'main')+' quarantines permanently',t=>{const f=fixture(t),b=f.bind({proveAbsent:f.proof}),raw=b.open();assert.equal(raw.readRaw(),null);writeFileSync(f.path+suffix,'preserve');assert.throws(()=>b.assertAbsentStable(),/appeared/);unlinkSync(f.path+suffix);assert.throws(()=>raw.readRaw());assert.equal(b.state(),'quarantined');assert.equal(f.opens(),0);});
test('unknown file probe fails closed',t=>{const f=fixture(t),b=f.bind({proveAbsent:f.proof});f.flags.unknown=true;assert.throws(()=>b.open(),/probe/);assert.equal(f.opens(),0);});
test('retirement loss is sticky and close cannot dispose absence as confirmed',t=>{const f=fixture(t),b=f.bind({proveAbsent:f.proof}),raw=b.open();f.flags.live=false;assert.throws(()=>raw.readRaw(),/exclusion/);f.flags.live=true;assert.throws(()=>b.close());assert.equal(b.state(),'quarantined');});
test('close after confirmed host release does not need retired lock proof but checks file absence',t=>{const f=fixture(t),b=f.bind({proveAbsent:f.proof});b.open().readRaw();f.flags.proof=false;b.close();assert.equal(b.state(),'closed');});
for(const mode of ['delete','wal'])test('existing '+mode+' journal remains real, EXTRA durability and exact CAS',t=>{const f=fixture(t);f.init(mode);const b=f.bind({proveAbsent:()=>{throw Error('must not use absence proof for existing KV');}}),raw=b.open(),db=f.handles[0].db;assert.equal(db.prepare('PRAGMA synchronous').get().synchronous,3);assert.equal(db.prepare('PRAGMA journal_mode').get().journal_mode,mode);assert.equal(raw.readRaw(),'pending');assert.equal(raw.compareAndClear('wrong'),false);assert.equal(raw.compareAndClear('pending'),true);assert.equal(raw.readRaw(),null);assert.equal(db.prepare("SELECT value FROM storage WHERE key='unrelated'").get().value,'preserve');b.close();});
test('existing malformed database is not replaced by absence mode',t=>{const f=fixture(t);const db=new DatabaseSync(f.path);db.close();const b=f.bind({proveAbsent:f.proof});assert.throws(()=>b.open(),/version/);assert.ok(existsSync(f.path));assert.equal(f.opens(),1);});
