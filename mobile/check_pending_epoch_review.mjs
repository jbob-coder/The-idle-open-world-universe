// Codec-only native SQLite regression. Not a migrated gameplay host test.
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createPendingActionJournal as create} from './pending_action_journal.mjs';
const ids={legacy:{name:'godseed-b2-preview-v1.db',appId:0x47535031,seed:'M1A-FIXTURE-v1'},clock:{name:'godseed-b2-clock-preview-v1.db',appId:0x47535032,seed:'M1A-FIXTURE-clock-v1'}};
const fresh='E-FRESH-REVIEW';
const snap=(epoch_id='E1',command_id='CMD-1')=>{const view={world_id:'M1A-FIX',epoch_id,actor_id:'FIX-P',actor_visible_revision:0};const selected={...view,choice_id:'WAIT-0',row_id:'WAIT',prepared_ms:0};return {view,selected,pending:{...selected,command_id}};};
function fixture(t,mode='clock',epoch=undefined){
 const dir=mkdtempSync(join(tmpdir(),'godseed-epoch-')),path=join(dir,'kv.db');let db;
 function open(){db=new DatabaseSync(path);db.exec('CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY,v TEXT NOT NULL) STRICT');}
 open();t.after(()=>{db.close();rmSync(dir,{recursive:true,force:true});});
 const storage={getItemSync:k=>db.prepare('SELECT v FROM kv WHERE k=?').get(k)?.v??null,setItemSync:(k,v)=>db.prepare('INSERT INTO kv VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k,v),removeItemSync:k=>db.prepare('DELETE FROM kv WHERE k=?').run(k)};
 const journal=e=>create(storage,{worldMode:mode,identity:ids[mode],...(e===undefined?{}:{expectedEpoch:e})});
 const key=mode==='legacy'?'godseed-b2-legacy-pending-v1':`godseed-pending:${ids.clock.name}:${ids.clock.seed}`;
 return {j:journal(epoch),journal,raw:()=>storage.getItemSync(key),inject:v=>storage.setItemSync(key,v),reopen:()=>{db.close();open();}};
}
test('fresh write, close, reopen, exact retry and clear',t=>{const a=fixture(t,'clock',fresh);a.j.write(snap(fresh));const raw=a.raw();a.reopen();assert.deepEqual(a.journal(fresh).read(),snap(fresh));a.j.write(snap(fresh));assert.equal(a.raw(),raw);assert.throws(()=>a.j.write(snap(fresh,'CMD-2')));assert.equal(a.raw(),raw);a.j.write(null);a.reopen();assert.equal(a.raw(),null);});
for(const [stored,expected] of [['E1',fresh],[fresh,'E1']])test(`foreign ${stored} preserved by ${expected}`,t=>{const a=fixture(t,'clock',stored);a.j.write(snap(stored));const raw=a.raw();a.reopen();const j=a.journal(expected);assert.throws(()=>j.read());assert.throws(()=>j.write(null));assert.throws(()=>j.write(snap(expected)));assert.equal(a.raw(),raw);});
test('fresh rejects internally consistent old and mixed snapshots',t=>{const a=fixture(t,'clock',fresh);assert.throws(()=>a.j.write(snap()));const mixed=snap(fresh);mixed.selected.epoch_id='E1';assert.throws(()=>a.j.write(mixed));assert.equal(a.raw(),null);});
test('invalid epoch rejected without mutation',t=>{const a=fixture(t);for(const epoch of [null,'','E 1','X'.repeat(41)])assert.throws(()=>a.journal(epoch));assert.equal(a.raw(),null);});
test('legacy raw recovery and E1-only policy preserved',t=>{const a=fixture(t,'legacy');a.inject(JSON.stringify(snap()));assert.deepEqual(a.j.read(),snap());assert.throws(()=>a.journal(fresh));assert.equal(a.raw(),JSON.stringify(snap()));});
test('default envelope bytes unchanged and new epoch refused',t=>{const a=fixture(t);assert.throws(()=>a.j.write(snap(fresh)));a.j.write(snap());assert.equal(a.raw(),JSON.stringify({format:'godseed-pending-action-v1',identity:{worldMode:'clock',...ids.clock},snapshot:snap()}));});
test('raw fresh clock journal refused and preserved',t=>{const a=fixture(t,'clock',fresh),raw=JSON.stringify(snap(fresh));a.inject(raw);assert.throws(()=>a.j.read());assert.throws(()=>a.j.write(null));assert.equal(a.raw(),raw);});
