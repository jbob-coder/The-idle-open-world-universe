// Independent QA only; not a production migration. Uses exact #247 preview_store,
// exact #253 profile modules, and the verbatim canonicalWorldJson export excerpt.
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openPreviewStore,previewIdentity} from './preview_store.mjs';
import {candidateAgeFreeProfile} from './age_free_profile_candidate.mjs';
import {canonicalWorldJson as canon} from '../tools/world_persistence_reference.mjs';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const profile={version:1,name:'Test character',age:18,alias:null,background:'family',custom:null,allocation:{'0:0':6},alignment:'Undefined'};
const ageFree=candidateAgeFreeProfile(profile);
const wrap=d=>({exec:s=>d.exec(s),get:(s,...p)=>d.prepare(s).get(...p),run:(s,...p)=>d.prepare(s).run(...p),inTransaction:()=>d.isTransaction,close:()=>d.close()});
const open=(path,mode,worldMode,p=null)=>openPreviewStore(wrap(new DatabaseSync(path)),{mode,digest:hash,profile:p,worldMode});
// Minimal storage-shape fixture, deliberately not a fully validated gateway state.
const checkpoint=(worldMode,revision=0)=>canon({format:'m1a-demo-gateway-v1',world_id:'M1A-FIX',seed:previewIdentity(worldMode).seed,revision,world:{world_id:'M1A-FIX',epoch_id:'E1',player:{actor_id:'FIX-P'},revision,...worldMode==='clock'?{version:'m1a-clock-review-v1',npc_clock:{version:'m1a-npc-clock-v1'}}:{}},receipts:revision?[{synthetic:'receipt'}]:[]});
const readRows=d=>({manifest:d.prepare('SELECT * FROM preview_manifest').get(),record:d.prepare('SELECT * FROM preview_record').get(),profile:d.prepare('SELECT * FROM preview_profile').get(),version:d.prepare('PRAGMA user_version').get().user_version});
const snapshot=path=>{const d=new DatabaseSync(path);try{return readRows(d)}finally{d.close()}};
const withDb=(worldMode,fn)=>{const dir=mkdtempSync(join(tmpdir(),'gs-profile-qa-')),path=join(dir,'preview.db');let old;try{old=open(path,'create',worldMode,profile);const raw=checkpoint(worldMode);assert.equal(old.compareAndSwap(null,raw),true);fn(path,old,raw)}finally{old?.close();rmSync(dir,{recursive:true,force:true})}};
for(const mode of ['legacy','clock']){
 test(`${mode}: original store rejects v2 creation, attachment, and v2 row at reopen`,()=>withDb(mode,(path,old,raw)=>{
  const before=snapshot(path);
  assert.throws(()=>old.attachProfile(ageFree),/invalid completion profile/);
  assert.deepEqual(snapshot(path),before);
  assert.throws(()=>open(path+'-new','create',mode,ageFree),/invalid creation profile/);
  old.close();const d=new DatabaseSync(path);try{const bytes=canon(ageFree);d.prepare('UPDATE preview_profile SET bytes=?,digest=?').run(bytes,hash(bytes))}finally{d.close()}
  const changed=snapshot(path);assert.deepEqual(changed.record,before.record);assert.deepEqual(changed.manifest,before.manifest);
  assert.throws(()=>open(path,'open',mode),/invalid preview profile/);assert.deepEqual(snapshot(path),changed);
 }));
 test(`${mode}: synthetic interrupted profile and schema transaction rolls back`,()=>withDb(mode,(path,old,raw)=>{
  const before=snapshot(path);const d=new DatabaseSync(path);try{d.exec('BEGIN IMMEDIATE');const bytes=canon(ageFree);d.prepare('UPDATE preview_profile SET bytes=?,digest=?').run(bytes,hash(bytes));d.exec('PRAGMA user_version=3');assert.equal(readRows(d).version,3);d.exec('ROLLBACK')}finally{d.close()}
  assert.deepEqual(snapshot(path),before);assert.equal(old.read(),raw);assert.deepEqual(old.readProfile(),profile);
 }));
 test(`${mode}: atomic synthetic v3 marker prevents stale old writer and downgrade`,()=>withDb(mode,(path,old,raw)=>{
  const before=snapshot(path);const d=new DatabaseSync(path);try{d.exec('BEGIN IMMEDIATE');const bytes=canon(ageFree);const result=d.prepare('UPDATE preview_profile SET bytes=?,digest=? WHERE bytes=? AND digest=?').run(bytes,hash(bytes),before.profile.bytes,before.profile.digest);assert.equal(result.changes,1);d.exec('PRAGMA user_version=3');d.exec('COMMIT')}finally{d.close()}
  const after=snapshot(path);assert.deepEqual(after.record,before.record);assert.deepEqual(after.manifest,before.manifest);assert.equal(after.version,3);assert.deepEqual(JSON.parse(after.profile.bytes),ageFree);
  assert.throws(()=>old.compareAndSwap(raw,checkpoint(mode,1)),/incompatible preview database/);assert.deepEqual(snapshot(path),after);
  assert.throws(()=>open(path,'open',mode),/incompatible preview database/);assert.deepEqual(snapshot(path),after);
 }));
}
