import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createPendingActionJournal as create} from './pending_action_journal.mjs';
const identities={legacy:{name:'godseed-b2-preview-v1.db',appId:0x47535031,seed:'M1A-FIXTURE-v1'},clock:{name:'godseed-b2-clock-preview-v1.db',appId:0x47535032,seed:'M1A-FIXTURE-clock-v1'}};
const key='godseed-b2-legacy-pending-v1',clockKey='godseed-pending:godseed-b2-clock-preview-v1.db:M1A-FIXTURE-clock-v1';
const snap=command_id=>{const view={world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P',actor_visible_revision:0},selected={...view,choice_id:'WAIT-0',row_id:'WAIT',prepared_ms:0};return {view,selected,pending:{...selected,command_id}}};
function open(path){const db=new DatabaseSync(path);db.exec('PRAGMA synchronous=EXTRA; CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY,v TEXT NOT NULL) STRICT');return {getItemSync:k=>db.prepare('SELECT v FROM kv WHERE k=?').get(k)?.v??null,setItemSync:(k,v)=>db.prepare('INSERT INTO kv VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k,v),removeItemSync:k=>db.prepare('DELETE FROM kv WHERE k=?').run(k),close:()=>db.close()};}
const journal=(storage,worldMode)=>create(storage,{worldMode,identity:identities[worldMode]});
function isolated(fn){return ()=>{const dir=mkdtempSync(join(tmpdir(),'godseed-journal-'));try{fn(join(dir,'kv.db'));}finally{rmSync(dir,{recursive:true,force:true});}}}
test('distinct pending records persist across native SQLite close and reopen',isolated(path=>{let db=open(path);journal(db,'legacy').write(snap('L'));journal(db,'clock').write(snap('C'));db.close();db=open(path);try{assert.deepEqual(journal(db,'legacy').read(),snap('L'));assert.deepEqual(journal(db,'clock').read(),snap('C'));journal(db,'clock').write(null);assert.equal(journal(db,'clock').read(),null);assert.deepEqual(journal(db,'legacy').read(),snap('L'));}finally{db.close();}}));
test('foreign envelope is preserved and cannot be read, overwritten or cleared',isolated(path=>{const db=open(path);try{journal(db,'legacy').write(snap('L'));const raw=db.getItemSync(key);db.setItemSync(clockKey,raw);const c=journal(db,'clock');assert.throws(()=>c.read(),/foreign/);assert.throws(()=>c.write(snap('C')),/foreign/);assert.throws(()=>c.write(null),/foreign/);assert.equal(db.getItemSync(clockKey),raw);}finally{db.close();}}));
test('legacy raw snapshot reads only in legacy mode and upgrades on exact write',isolated(path=>{const db=open(path);try{const s=snap('OLD'),raw=JSON.stringify(s);db.setItemSync(key,raw);db.setItemSync(clockKey,raw);const l=journal(db,'legacy');assert.deepEqual(l.read(),s);assert.equal(db.getItemSync(key),raw);assert.throws(()=>journal(db,'clock').read(),/foreign/);l.write(s);assert.equal(JSON.parse(db.getItemSync(key)).format,'godseed-pending-action-v1');assert.deepEqual(l.read(),s);}finally{db.close();}}));
test('different pending action cannot replace original journal',isolated(path=>{const db=open(path);try{const l=journal(db,'legacy');l.write(snap('ONE'));assert.throws(()=>l.write(snap('TWO')),/different pending/);assert.deepEqual(l.read(),snap('ONE'));l.write(snap('ONE'));assert.deepEqual(l.read(),snap('ONE'));}finally{db.close();}}));
test('malformed bytes and invalid binding fail closed without deletion',isolated(path=>{const db=open(path);try{const l=journal(db,'legacy');const bad=snap('ONE');bad.pending.actor_id='OTHER';assert.throws(()=>l.write(bad),/scope/);db.setItemSync(key,'{broken');assert.throws(()=>l.read());assert.throws(()=>l.write(null));assert.equal(db.getItemSync(key),'{broken');}finally{db.close();}}));
test('missing or invalid scope and binding fields cannot be stored or cleared',isolated(path=>{const db=open(path);try{const l=journal(db,'legacy');for(const field of ['world_id','epoch_id','actor_id','actor_visible_revision','choice_id','row_id','prepared_ms']){for(const value of [undefined,null,-1]){const bad=snap('ONE');for(const part of ['view','selected','pending'])if(Object.hasOwn(bad[part],field)){if(value===undefined)delete bad[part][field];else bad[part][field]=value;}assert.throws(()=>l.write(bad),/invalid pending/);assert.equal(db.getItemSync(key),null);const raw=JSON.stringify(bad);db.setItemSync(key,raw);assert.throws(()=>l.read(),/invalid pending/);assert.throws(()=>l.write(null),/invalid pending/);assert.equal(db.getItemSync(key),raw);db.removeItemSync(key);}}}finally{db.close();}}));

test('internally consistent foreign scope is rejected and preserved in both journal formats',isolated(path=>{
 const db=open(path);try{
  for(const [mode,k] of [['legacy',key],['clock',clockKey]]){
   const j=journal(db,mode);
   j.write(snap('VALID'));const envelope=JSON.parse(db.getItemSync(k));j.write(null);
   for(const [field,value] of [['world_id','OTHER-WORLD'],['epoch_id','E2'],['actor_id','OTHER-ACTOR']]){
    const bad=snap('FOREIGN');for(const part of ['view','selected','pending'])bad[part][field]=value;
    assert.throws(()=>j.write(bad),/foreign pending actor scope/);assert.equal(db.getItemSync(k),null);
    const variants=[JSON.stringify({...envelope,snapshot:bad})];if(mode==='legacy')variants.push(JSON.stringify(bad));
    for(const raw of variants){
     db.setItemSync(k,raw);assert.throws(()=>j.read(),/foreign pending actor scope/);
     assert.throws(()=>j.write(null),/foreign pending actor scope/);assert.throws(()=>j.write(snap('VALID')),/foreign pending actor scope/);
     assert.equal(db.getItemSync(k),raw);db.removeItemSync(k);
    }
   }
  }
 }finally{db.close();}
}));
