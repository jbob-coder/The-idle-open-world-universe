import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,mkdirSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createLegacyKvBinding} from './legacy_kv_binding_candidate.mjs';
const identity={name:'godseed-b2-clock-preview-v1.db',seed:'M1A-FIXTURE-clock-v1',appId:0x47535032};
const prefKey='godseed-ui-preferences-v1';
function setup(t){
 const dir=mkdtempSync(join(tmpdir(),'gs-pref-order-')),directory=join(dir,'SQLite'),path=join(directory,'ExpoSQLiteStorage');mkdirSync(directory);
 const connections=[];let opens=0;
 t.after(()=>{for(const h of connections)if(!h.closed){if(h.db.isTransaction)h.db.exec('ROLLBACK');h.db.close();}rmSync(dir,{recursive:true,force:true});});
 function writePreference(value){const db=new DatabaseSync(path);try{db.exec('PRAGMA user_version=1; CREATE TABLE IF NOT EXISTS storage(key TEXT PRIMARY KEY NOT NULL,value TEXT);');db.prepare('INSERT INTO storage VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(prefKey,value);}finally{db.close();}}
 function readPreference(){const db=new DatabaseSync(path,{readOnly:true});try{return db.prepare('SELECT value FROM storage WHERE key=?').get(prefKey).value;}finally{db.close();}}
 const sqlite={defaultDatabaseDirectory:directory,openDatabaseSync(name,options){assert.equal(name,'ExpoSQLiteStorage');assert.equal(options.useNewConnection,true);opens++;const db=new DatabaseSync(path),h={db,closed:false};connections.push(h);return {getFirstSync:(s,...p)=>db.prepare(s).get(...p)??null,getAllSync:(s,...p)=>db.prepare(s).all(...p),runSync:(s,...p)=>db.prepare(s).run(...p),execSync:s=>db.exec(s),isInTransactionSync:()=>db.isTransaction,closeSync(){db.close();h.closed=true;}};}};
 const binding=createLegacyKvBinding({sqlite,exists:existsSync,worldMode:'clock',identity,assertExclusive:()=>true,proveAbsent:()=>true});
 return {binding,path,writePreference,readPreference,opens:()=>opens};
}
test('absent KV remains absent: native binding reads and closes without creating SDK storage',t=>{const f=setup(t),j=f.binding.open();assert.equal(j.readRaw(),null);f.binding.assertAbsentStable();f.binding.close();assert.equal(f.binding.state(),'closed');assert.equal(f.opens(),0);assert.equal(existsSync(f.path),false);});
test('late preference-only KV creation quarantines the previously absent binding, preserving the preference',t=>{const f=setup(t),j=f.binding.open();assert.equal(j.readRaw(),null);f.writePreference('late');assert.throws(()=>f.binding.assertAbsentStable(),/previously absent KV appeared/);assert.equal(f.binding.state(),'quarantined');assert.throws(()=>j.readRaw());assert.throws(()=>f.binding.close());assert.equal(f.readPreference(),'late');assert.equal(f.opens(),0);});
test('pre-existing preference KV allows subsequent preference writes and normal binding closure',t=>{const f=setup(t);f.writePreference('before');const j=f.binding.open();assert.equal(j.readRaw(),null);f.writePreference('during');assert.equal(j.readRaw(),null);f.binding.assertAbsentStable();f.binding.close();assert.equal(f.binding.state(),'closed');assert.equal(f.readPreference(),'during');assert.equal(f.opens(),1);});
