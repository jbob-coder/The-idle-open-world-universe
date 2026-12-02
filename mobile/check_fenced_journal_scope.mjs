import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {previewIdentity} from './preview_store.mjs';
import {openFencedPendingJournal,PENDING_JOURNAL_SCHEMA} from './fenced_pending_journal_candidate.mjs';
const wrap=d=>({exec:s=>d.exec(s),get:(s,...p)=>d.prepare(s).get(...p),run:(s,...p)=>d.prepare(s).run(...p),inTransaction:()=>d.isTransaction});
const snap=command_id=>{const view={world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P',actor_visible_revision:0},selected={...view,choice_id:'WAIT-0',row_id:'WAIT',prepared_ms:0};return {view,selected,pending:{...selected,command_id}};};
const expected=r=>({revision:r.revision,bytes:r.bytes});
function fixture(fn){const dir=mkdtempSync(join(tmpdir(),'gs-fence-scope-')),dbs=[];try{
 const worlds={};for(const mode of ['legacy','clock']){const d=new DatabaseSync(join(dir,mode+'.db'));dbs.push(d);const id=previewIdentity(mode);d.exec('PRAGMA application_id='+id.appId+'; PRAGMA user_version=3; CREATE TABLE preview_manifest(singleton INTEGER PRIMARY KEY,world_id TEXT,seed TEXT,initialized INTEGER) STRICT;'+PENDING_JOURNAL_SCHEMA);d.prepare('INSERT INTO preview_manifest VALUES(1,?,?,1)').run('M1A-FIX',id.seed);const j=openFencedPendingJournal(wrap(d),{worldMode:mode});worlds[mode]={j,lease:j.claim('SAME-HOST',0),row:()=>d.prepare('SELECT * FROM preview_pending_v3').get(),path:join(dir,mode+'.db')};}
 fn(worlds);
 }finally{for(const d of dbs.reverse())d.close();rmSync(dir,{recursive:true,force:true});}}
for(const [from,to] of [['legacy','clock'],['clock','legacy']]){
 test(from+' -> '+to+': foreign lease cannot read',()=>fixture(w=>{const a=w[from],b=w[to];b.j.append(b.lease,expected(b.j.read(b.lease)),snap('READ'));assert.throws(()=>b.j.read(a.lease),/stale journal owner/);}));
 test(from+' -> '+to+': foreign lease cannot append even at equal revision',()=>fixture(w=>{const a=w[from],b=w[to],before=b.row(),e=expected(a.j.read(a.lease));assert.throws(()=>b.j.append(a.lease,e,snap('APPEND')),/stale journal owner/);assert.deepEqual(b.row(),before);}));
 test(from+' -> '+to+': foreign lease cannot clear target pending action',()=>fixture(w=>{const a=w[from],b=w[to];const x=b.j.append(b.lease,expected(b.j.read(b.lease)),snap('CLEAR'));const before=b.row();assert.throws(()=>b.j.clear(a.lease,expected(x),'CLEAR'),/stale journal owner/);assert.deepEqual(b.row(),before);}));
 test(from+' -> '+to+': foreign lease cannot release target ownership',()=>fixture(w=>{const a=w[from],b=w[to],before=b.row();assert.throws(()=>b.j.release(a.lease),/stale journal owner/);assert.deepEqual(b.row(),before);}));
 test(to+': correct lease survives independent connection and exact cleanup',()=>fixture(w=>{const b=w[to],x=b.j.append(b.lease,expected(b.j.read(b.lease)),snap('RECOVER'));const reopened=new DatabaseSync(b.path);try{const j=openFencedPendingJournal(wrap(reopened),{worldMode:to});assert.deepEqual(j.read(b.lease).snapshot,snap('RECOVER'));j.clear(b.lease,expected(x),'RECOVER');j.release(b.lease);assert.equal(j.inspect().occupied,false);}finally{reopened.close();}}));
}
