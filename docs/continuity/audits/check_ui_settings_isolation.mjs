// Review evidence only: real Node SQLite, modeled SDK 54 synchronous KV behavior.
// Does not import Expo, run Android, or implement production recovery authority.
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,existsSync,rmSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const LEGACY='ExpoSQLiteStorage', UI='godseed-ui-preferences-v2.db';
const PREF='godseed-ui-preferences-v1', GUIDE='godseed-opening-guide-v1';
const pending='godseed-b2-legacy-pending-v1';
// Models the inspected SDK lazy open, schema migration and exact get/set SQL.
function setup(t){
 const dir=mkdtempSync(join(tmpdir(),'godseed-ui-isolation-')), handles=[];
 t.after(()=>{for(const db of handles)db.close();rmSync(dir,{recursive:true,force:true});});
 class ModelSQLiteStorage {
  constructor(name){this.name=name;this.db=null;}
  getDb(){if(!this.db){const db=new DatabaseSync(join(dir,this.name));handles.push(db);db.exec('BEGIN');try{if(db.prepare('PRAGMA user_version').get().user_version<1)db.exec('CREATE TABLE IF NOT EXISTS storage (key TEXT PRIMARY KEY NOT NULL, value TEXT); PRAGMA user_version = 1;');db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}this.db=db;}return this.db;}
  getItemSync(key){return this.getDb().prepare('SELECT value FROM storage WHERE key = ?;').get(key)?.value??null;}
  setItemSync(key,value){this.getDb().prepare('INSERT INTO storage (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value;').run(key,value);}
 }
 // Proposed production constructor: new SQLiteStorage(UI), not default Storage.
 const createUiStore=()=>new ModelSQLiteStorage(UI);
 return {dir,legacy:new ModelSQLiteStorage(LEGACY),createUiStore};
}
const absent=(dir,name)=>['','-journal','-wal','-shm'].every(s=>!existsSync(join(dir,name+s)));
test('baseline default SDK-shaped read manufactures previously absent legacy KV',t=>{const f=setup(t);assert.ok(absent(f.dir,LEGACY));assert.equal(f.legacy.getItemSync(PREF),null);assert.equal(absent(f.dir,LEGACY),false);});
test('isolated read, settings writes and tutorial dismissal preserve absent legacy KV',t=>{const f=setup(t),ui=f.createUiStore();assert.equal(ui.getItemSync(PREF),null);ui.setItemSync(PREF,'{"version":1,"textSize":20}');ui.setItemSync(GUIDE,'dismissed');assert.ok(absent(f.dir,LEGACY));assert.equal(f.createUiStore().getItemSync(GUIDE),'dismissed');assert.equal(f.createUiStore().getItemSync(PREF),'{"version":1,"textSize":20}');assert.ok(absent(f.dir,LEGACY));});
test('isolated UI operations preserve existing legacy file bytes and pending journal',t=>{const f=setup(t);f.legacy.setItemSync(pending,'opaque-pending-record');f.legacy.setItemSync(PREF,'old-setting');const path=join(f.dir,LEGACY),before=readFileSync(path);const ui=f.createUiStore();ui.setItemSync(PREF,'new-setting');ui.setItemSync(GUIDE,'dismissed');assert.deepEqual(readFileSync(path),before);assert.equal(f.legacy.getItemSync(pending),'opaque-pending-record');assert.equal(f.legacy.getItemSync(PREF),'old-setting');});
test('historical-world marker does not cause isolated store to create missing legacy KV',t=>{const f=setup(t);const world=new DatabaseSync(join(f.dir,'godseed-b2-clock-preview-v1.db'));world.close();const ui=f.createUiStore();ui.setItemSync(GUIDE,'dismissed');assert.ok(absent(f.dir,LEGACY));assert.ok(existsSync(join(f.dir,'godseed-b2-clock-preview-v1.db')));});
