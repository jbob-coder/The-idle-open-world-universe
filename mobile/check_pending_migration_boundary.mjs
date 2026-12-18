// Characterization of the legacy journal's single-host assumption, NOT acceptance
// of concurrent writes. No app import, migration, real save or gateway commit.
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createPendingActionJournal as create} from './pending_action_journal.mjs';
const identities={legacy:{name:'godseed-b2-preview-v1.db',appId:0x47535031,seed:'M1A-FIXTURE-v1'},clock:{name:'godseed-b2-clock-preview-v1.db',appId:0x47535032,seed:'M1A-FIXTURE-clock-v1'}};
const snap=command_id=>{const view={world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P',actor_visible_revision:0},selected={...view,choice_id:'WAIT-0',row_id:'WAIT',prepared_ms:0};return {view,selected,pending:{...selected,command_id}};};
function storage(db){return {getItemSync:k=>db.prepare('SELECT v FROM kv WHERE k=?').get(k)?.v??null,setItemSync:(k,v)=>db.prepare('INSERT INTO kv VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k,v),removeItemSync:k=>db.prepare('DELETE FROM kv WHERE k=?').run(k)};}
const version=db=>db.prepare('PRAGMA user_version').get().user_version;
function fixture(mode,fn){const dir=mkdtempSync(join(tmpdir(),'gs-journal-migration-')),dbs=[];const open=p=>{const db=new DatabaseSync(join(dir,p));dbs.push(db);db.exec('PRAGMA busy_timeout=0; PRAGMA synchronous=EXTRA;');return db;};try{
 const world=open('world.db'),kv1=open('kv.db');world.exec('PRAGMA user_version=2');kv1.exec('CREATE TABLE kv(k TEXT PRIMARY KEY,v TEXT NOT NULL) STRICT');const kv2=open('kv.db');
 const options={worldMode:mode,identity:identities[mode]},s1=storage(kv1),s2=storage(kv2),a=create(s1,options),b=create(s2,options);
 fn({world,kv1,kv2,options,s1,s2,a,b});
 }finally{for(const db of dbs.reverse()){if(db.isTransaction)db.exec('ROLLBACK');db.close();}rmSync(dir,{recursive:true,force:true});}}
for(const mode of ['legacy','clock']){
 test(`${mode}: world migration lock does not fence the separate pending journal`,()=>fixture(mode,({world,a,b})=>{
  world.exec('BEGIN IMMEDIATE');assert.equal(a.read(),null);
  world.exec('PRAGMA user_version=3');b.write(snap('BETWEEN'));
  world.exec('COMMIT');assert.equal(version(world),3);assert.deepEqual(a.read(),snap('BETWEEN'));
 }));
 test(`${mode}: old journal instance can write after a synthetic schema transition`,()=>fixture(mode,({world,a,b})=>{
  assert.equal(a.read(),null);world.exec('BEGIN IMMEDIATE; PRAGMA user_version=3; COMMIT;');
  b.write(snap('STALE'));assert.equal(version(world),3);assert.deepEqual(a.read(),snap('STALE'));
 }));
 test(`${mode}: check then write permits a deterministic competing-writer interleaving`,()=>fixture(mode,({s1,options,a,b})=>{
  let injected=false;const interleaved=create({...s1,getItemSync:k=>{const prior=s1.getItemSync(k);if(!injected){injected=true;assert.equal(prior,null);b.write(snap('WINNER'));assert.deepEqual(b.read(),snap('WINNER'));}return prior;}},options);
  interleaved.write(snap('OVERWRITE'));assert.equal(injected,true);assert.deepEqual(a.read(),snap('OVERWRITE'));
 }));
 test(`${mode}: a stale clear can erase a newer valid pending command`,()=>fixture(mode,({a,b})=>{
  a.write(snap('FIRST'));assert.deepEqual(a.read(),snap('FIRST'));
  b.write(null);b.write(snap('NEXT'));assert.deepEqual(b.read(),snap('NEXT'));
  a.write(null);assert.equal(b.read(),null);
 }));
 test(`${mode}: journal database lock protects only until release, not a stale session`,()=>fixture(mode,({world,kv1,a,b})=>{
  kv1.exec('BEGIN IMMEDIATE');assert.equal(a.read(),null);
  assert.throws(()=>b.write(snap('BLOCKED')),/locked|busy/i);assert.equal(a.read(),null);
  world.exec('BEGIN IMMEDIATE; PRAGMA user_version=3; COMMIT;');kv1.exec('COMMIT');
  b.write(snap('AFTER'));assert.deepEqual(a.read(),snap('AFTER'));assert.equal(version(world),3);
 }));
}
