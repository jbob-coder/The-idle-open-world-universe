import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,mkdirSync,rmSync,readFileSync,existsSync,statSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {importUiPreferences,UI_SETTINGS_DB,UI_PREF_KEY as PREF,UI_IMPORT_KEY as MARK} from './ui_preferences_import_candidate.mjs';
import {GUIDE_KEY as GUIDE} from './opening_guide.mjs';
const old=JSON.stringify({version:1,textSize:16,alignment:'justify',motion:true});
const newer=JSON.stringify({version:1,textSize:24,alignment:'left',motion:false});
function setup(t){
 const root=mkdtempSync(join(tmpdir(),'gs-ui-import-')),directory=join(root,'SQLite');mkdirSync(directory);
 const handles=[],legacy=join(directory,'ExpoSQLiteStorage'),targetPath=join(directory,UI_SETTINGS_DB);
 const open=(path,ro=false)=>{const db=new DatabaseSync(path,{readOnly:ro});handles.push(db);if(ro)db.exec('PRAGMA query_only=ON');return {db,exec:s=>db.exec(s),get:(s,...p)=>db.prepare(s).get(...p)??null,all:(s,...p)=>db.prepare(s).all(...p),run:(s,...p)=>db.prepare(s).run(...p),inTransaction:()=>db.isTransaction};};
 const create=path=>{const db=open(path);db.exec('PRAGMA user_version=1; CREATE TABLE storage(key TEXT PRIMARY KEY NOT NULL,value TEXT);');return db;};
 const target=create(targetPath);let authorized=true;
 const absent=()=>['','-journal','-wal','-shm'].every(s=>!existsSync(legacy+s));
 const run=(source=null,overrides={})=>importUiPreferences({directory,target,source,assertExclusive:()=>authorized,assertSourceAbsent:absent,...overrides});
 t.after(()=>{for(const db of handles.reverse()){if(db.isTransaction)db.exec('ROLLBACK');db.close();}rmSync(root,{recursive:true,force:true});});
 return {directory,target,legacy,targetPath,open,create,run,revoke:()=>{authorized=false;}};
}
const put=(db,k,v)=>db.run('INSERT INTO storage VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',k,v);
const read=(db,k)=>db.get('SELECT value FROM storage WHERE key=?',k)?.value??null;
test('verified absent source never created; durable marker',t=>{const f=setup(t);assert.equal(f.run(),'complete');assert.equal(read(f.target,MARK),'complete-v1');assert.equal(existsSync(f.legacy),false);assert.equal(f.run(),'already-complete');});
test('import only recognized keys from verified read-only source; preserve bytes',t=>{const f=setup(t),s=f.create(f.legacy);put(s,PREF,old);put(s,GUIDE,'dismissed');put(s,'pending','opaque');const before=readFileSync(f.legacy);assert.equal(f.run(f.open(f.legacy,true)),'complete');assert.equal(read(f.target,PREF),old);assert.equal(read(f.target,GUIDE),'dismissed');assert.equal(read(f.target,'pending'),null);assert.deepEqual(readFileSync(f.legacy),before);});
test('preserve newer target; completed marker prevents resurrection after reset',t=>{const f=setup(t),s=f.create(f.legacy);put(s,PREF,old);put(f.target,PREF,newer);const ro=f.open(f.legacy,true);assert.equal(f.run(ro),'complete');assert.equal(read(f.target,PREF),newer);f.target.run('DELETE FROM storage WHERE key=?',PREF);assert.equal(f.run(ro),'already-complete');assert.equal(read(f.target,PREF),null);});
test('invalid source guide rolls back earlier imported preference',t=>{const f=setup(t),s=f.create(f.legacy);put(s,PREF,old);put(s,GUIDE,'bad');assert.throws(()=>f.run(f.open(f.legacy,true)),/invalid source/);assert.equal(read(f.target,PREF),null);assert.equal(read(f.target,MARK),null);assert.equal(read(s,GUIDE),'bad');});
test('invalid target retained without completion',t=>{const f=setup(t);put(f.target,PREF,'bad');assert.throws(()=>f.run(),/invalid target/);assert.equal(read(f.target,PREF),'bad');assert.equal(read(f.target,MARK),null);});
test('missing source proof and orphan sidecar refuse',t=>{const f=setup(t);assert.throws(()=>f.run(null,{assertSourceAbsent:null}),/absence/);const s=f.create(f.legacy+'-wal');assert.ok(s);assert.throws(()=>f.run(),/absence/);assert.equal(read(f.target,MARK),null);});
test('foreign source path and write-enabled source refuse',t=>{const f=setup(t),s=f.create(f.legacy);put(s,PREF,old);assert.throws(()=>f.run(s),/access mode/);const other=join(f.directory,'other.db');f.create(other);assert.throws(()=>f.run(f.open(other,true)),/path/);assert.equal(read(f.target,MARK),null);});
test('foreign target path or trigger refuses',t=>{const f=setup(t),other=f.create(join(f.directory,'foreign.db'));assert.throws(()=>f.run(null,{target:other}),/path/);f.target.exec('CREATE TRIGGER mutate AFTER INSERT ON storage BEGIN DELETE FROM storage; END');assert.throws(()=>f.run(),/trigger/);assert.equal(read(f.target,MARK),null);});
test('foreign marker refuses and remains unchanged',t=>{const f=setup(t);put(f.target,MARK,'foreign');assert.throws(()=>f.run(),/unknown/);assert.equal(read(f.target,MARK),'foreign');});
test('authority loss after first insert rolls back values and marker',t=>{const f=setup(t),s=f.create(f.legacy);put(s,PREF,old);const target={...f.target,run:(...a)=>{const r=f.target.run(...a);f.revoke();return r;}};assert.throws(()=>f.run(f.open(f.legacy,true),{target}),/authority lost/);assert.equal(read(f.target,PREF),null);assert.equal(read(f.target,MARK),null);assert.equal(f.target.inTransaction(),false);});
test('borrowed transaction is never rolled back by import',t=>{const f=setup(t);f.target.exec('BEGIN IMMEDIATE');assert.throws(()=>f.run(),/borrowed/);assert.equal(f.target.inTransaction(),true);f.target.exec('ROLLBACK');});
test('lost commit acknowledgement is not retried; durable marker allows explicit later verification',t=>{const f=setup(t),s=f.create(f.legacy);put(s,PREF,old);const ro=f.open(f.legacy,true);let commits=0;const target={...f.target,exec:sql=>{f.target.exec(sql);if(sql==='COMMIT'){commits++;throw Error('lost commit acknowledgement');}}};assert.throws(()=>f.run(ro,{target}),/lost commit/);assert.equal(commits,1);assert.equal(read(f.target,MARK),'complete-v1');assert.equal(f.run(ro),'already-complete');assert.equal(read(f.target,PREF),old);});
test('lost BEGIN acknowledgement cleans up owned target transaction',t=>{const f=setup(t);const target={...f.target,exec:sql=>{f.target.exec(sql);if(sql==='BEGIN IMMEDIATE')throw Error('lost begin acknowledgement');}};assert.throws(()=>f.run(null,{target}),/lost begin/);assert.equal(f.target.inTransaction(),false);assert.equal(read(f.target,MARK),null);});
// Node 22.16 lacks deserializeDatabaseSync; use Python's actual SQLite in-memory
// deserializer for each read against the same immutable bytes. No Expo execution.
const pythonRead=`import sys,json,sqlite3,base64
x=json.load(sys.stdin)
db=sqlite3.connect(':memory:');db.deserialize(base64.b64decode(x['bytes']))
db.row_factory=sqlite3.Row
db.execute('PRAGMA query_only=ON');db.execute('PRAGMA trusted_schema=OFF')
print(json.dumps([dict(r) for r in db.execute(x['sql'],x['params'])]))
db.close()`;
function snapshotPorts(){return {fileFor:path=>({info:()=>({exists:existsSync(path),uri:pathToFileURL(path).href,...(existsSync(path)?{size:statSync(path).size}:{})}),bytesSync:()=>readFileSync(path)}),deserializeDatabaseSync:bytes=>{let configured=false,closed=false;const query=(sql,...params)=>{assert.ok(configured&&!closed);const p=spawnSync('python3',['-c',pythonRead],{input:JSON.stringify({bytes:Buffer.from(bytes).toString('base64'),sql,params}),encoding:'utf8'});assert.equal(p.status,0,p.stderr);return JSON.parse(p.stdout);};return {execSync:sql=>{assert.equal(sql,'PRAGMA query_only=ON; PRAGMA trusted_schema=OFF');configured=true;},getFirstSync:(...a)=>query(...a)[0]??null,getAllSync:query,closeSync:()=>{closed=true;}};}};}
test('snapshot imports real SQLite bytes without opening original source through SQLite',t=>{const f=setup(t),s=f.create(f.legacy);put(s,PREF,old);put(s,GUIDE,'dismissed');put(s,'pending','opaque');const bytes=readFileSync(f.legacy);assert.equal(f.run(null,{snapshotPorts:snapshotPorts()}),'complete');assert.equal(read(f.target,PREF),old);assert.equal(read(f.target,GUIDE),'dismissed');assert.equal(read(f.target,'pending'),null);assert.deepEqual(readFileSync(f.legacy),bytes);});
test('snapshot rejects each sidecar without creating completion marker',t=>{const f=setup(t);f.create(f.legacy);for(const suffix of ['-journal','-wal','-shm']){writeFileSync(f.legacy+suffix,'opaque');assert.throws(()=>f.run(null,{snapshotPorts:snapshotPorts()}),/sidecar/);rmSync(f.legacy+suffix);assert.equal(read(f.target,MARK),null);}});
test('snapshot rejects WAL header even when sidecar probes say absent',t=>{const f=setup(t);f.create(f.legacy);const ports=snapshotPorts(),orig=ports.fileFor;ports.fileFor=p=>{const file=orig(p);return {...file,bytesSync:()=>{const b=file.bytesSync();b[18]=2;b[19]=2;return b;}};};assert.throws(()=>f.run(null,{snapshotPorts:ports}),/format/);assert.equal(read(f.target,MARK),null);});
test('snapshot rejects missing or oversized file before reading bytes',t=>{const f=setup(t);assert.throws(()=>f.run(null,{snapshotPorts:snapshotPorts()}),/missing or size/);assert.equal(existsSync(f.legacy),false);f.create(f.legacy);const ports=snapshotPorts(),orig=ports.fileFor;let reads=0;ports.fileFor=p=>{const file=orig(p);return {...file,info:()=>({...file.info(),...(p===f.legacy?{size:4*1024*1024+1}:{})}),bytesSync:()=>{reads++;return file.bytesSync();}};};assert.throws(()=>f.run(null,{snapshotPorts:ports}),/size/);assert.equal(reads,0);});
test('snapshot rejects foreign file identity before reading',t=>{const f=setup(t);f.create(f.legacy);const ports=snapshotPorts(),orig=ports.fileFor;ports.fileFor=p=>{const file=orig(p);return {...file,info:()=>({...file.info(),uri:'file:///foreign.db'})};};assert.throws(()=>f.run(null,{snapshotPorts:ports}),/identity/);assert.equal(read(f.target,MARK),null);});
test('changed original source before target commit rolls back all imported rows',t=>{const f=setup(t),s=f.create(f.legacy);put(s,PREF,old);const target={...f.target,run:(sql,...p)=>{const r=f.target.run(sql,...p);if(p[0]===MARK)put(s,PREF,newer);return r;}};assert.throws(()=>f.run(null,{snapshotPorts:snapshotPorts(),target}),/snapshot changed/);assert.equal(read(f.target,PREF),null);assert.equal(read(f.target,MARK),null);assert.equal(read(s,PREF),newer);});
test('snapshot rejects corrupt SQLite header and invalid setting without committing',t=>{const f=setup(t),s=f.create(f.legacy);put(s,PREF,'bad');assert.throws(()=>f.run(null,{snapshotPorts:snapshotPorts()}),/invalid source/);const ports=snapshotPorts(),orig=ports.fileFor;ports.fileFor=p=>{const file=orig(p);return {...file,bytesSync:()=>{const b=file.bytesSync();b[0]=0;return b;}};};assert.throws(()=>f.run(null,{snapshotPorts:ports}),/header/);assert.equal(read(f.target,MARK),null);});
test('completed migration does not deserialize source again',t=>{const f=setup(t),s=f.create(f.legacy);put(s,PREF,old);assert.equal(f.run(null,{snapshotPorts:snapshotPorts()}),'complete');f.target.run('DELETE FROM storage WHERE key=?',PREF);assert.equal(f.run(null,{snapshotPorts:{fileFor:()=>{throw Error('must not read');},deserializeDatabaseSync:()=>{throw Error('must not deserialize');}}}),'already-complete');assert.equal(read(f.target,PREF),null);});
for(const [key,value] of [[PREF,'bad'],[GUIDE,'unknown'],[PREF,null]])test('completed marker rejects invalid '+key+' '+String(value),t=>{
 const f=setup(t);assert.equal(f.run(),'complete');put(f.target,key,value);
 const before=readFileSync(f.targetPath);
 assert.throws(()=>f.run(),/invalid target setting retained/);
 assert.equal(read(f.target,MARK),'complete-v1');
 assert.equal(f.target.get('SELECT value FROM storage WHERE key=?',key).value,value);
 assert.equal(f.target.inTransaction(),false);
 assert.deepEqual(readFileSync(f.targetPath),before);
});
