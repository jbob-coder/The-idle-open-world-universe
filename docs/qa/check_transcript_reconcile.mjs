// Native integration checks of the rebuildable index, not authoritative gameplay.
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openTranscriptIndex} from './transcript_index.mjs';
import {createTranscriptReconciler} from './transcript_reconcile.mjs';
const dir=mkdtempSync(join(tmpdir(),'godseed-reconcile-'));
const scope={world_id:'W',epoch_id:'E1',actor_id:'P'};
const row=(i,s=scope)=>({...s,ordinal:i,receipt_id:'R'+i,paragraph:0,content_version:'v1',template_id:'arrival',variant_index:0});
const source=(c,n)=>Array.from({length:n},(_,i)=>row(c.after+i+1,{world_id:c.world_id,epoch_id:c.epoch_id,actor_id:c.actor_id}));
const resolve=(v,t,i)=>v==='v1'&&t==='arrival'&&i===0?'You reach the lobby.':null;
let serial=0,passed=0;
function test(name,run){const path=join(dir,`index-${++serial}.db`);const db=openTranscriptIndex(path,resolve,{mode:'create'});try{run(db,path);passed++;console.log('PASS '+name)}finally{db.close()}}
try{
 test('empty prefix requires no source read',db=>{const r=createTranscriptReconciler(scope,0,db,()=>{throw Error('unexpected read')});assert.equal(r.step().done,true);assert.equal(r.read(r.status().read_cursor,64).done,true)});
 test('unverified cached data cannot be read',db=>{db.append(scope,[row(1)]);const r=createTranscriptReconciler(scope,1,db,source);assert.throws(()=>r.read(db.cursor(scope),1),/unverified/);assert.equal(r.step().verified,1);assert.equal(r.read(r.status().read_cursor,1).segments.length,1)});
 test('partial verification exposes only checked prefix',db=>{db.append(scope,[row(1),row(2),row(3)]);const r=createTranscriptReconciler(scope,3,db,source);const p=r.step(2);assert.equal(p.verified,2);assert.equal(r.read(p.read_cursor,64).segments.length,2);assert.throws(()=>r.read(db.cursor(scope),64),/unverified/);assert.equal(r.step().done,true)});
 test('cache missing suffix is restored',db=>{db.append(scope,[row(1)]);const r=createTranscriptReconciler(scope,3,db,source);assert.equal(r.step().done,true);assert.equal(db.cursor(scope).through,3)});
 test('lost acknowledgement and normal reopen revalidate exact prefix', (db,path)=>{const r=createTranscriptReconciler(scope,4,db,source);r.step(2);db.close();const b=openTranscriptIndex(path,resolve);try{const next=createTranscriptReconciler(scope,4,b,source);assert.equal(next.status().verified,0);assert.equal(next.step(2).verified,2);assert.equal(next.step(2).done,true);assert.equal(b.cursor(scope).through,4)}finally{b.close()}});
 test('divergent cache never silently accepted',db=>{db.append(scope,[{...row(1),receipt_id:'wrong'}]);const r=createTranscriptReconciler(scope,2,db,source);assert.throws(()=>r.step(),/conflicting/);assert.equal(r.status().verified,0);assert.equal(db.cursor(scope).through,1)});
 test('source shorter than cache is rejected without deletion',db=>{db.append(scope,[row(1),row(2)]);assert.throws(()=>createTranscriptReconciler(scope,1,db,source),/prefix mismatch/);assert.equal(db.cursor(scope).through,2)});
 test('short source page does not advance',db=>{const r=createTranscriptReconciler(scope,2,db,()=>[row(1)]);assert.throws(()=>r.step(),/incomplete/);assert.equal(r.status().verified,0);assert.equal(db.cursor(scope).through,0)});
 test('wrong source order does not advance',db=>{const r=createTranscriptReconciler(scope,2,db,()=>[row(2),row(3)]);assert.throws(()=>r.step(),/order/);assert.equal(r.status().verified,0);assert.equal(db.cursor(scope).through,0)});
 test('foreign scope source fails closed',db=>{const r=createTranscriptReconciler(scope,1,db,()=>[row(1,{...scope,actor_id:'N'})]);assert.throws(()=>r.step());assert.equal(r.status().verified,0);assert.equal(db.cursor(scope).through,0)});
 test('unavailable content preserves last verified prefix',db=>{const r=createTranscriptReconciler(scope,2,db,(c,n)=>c.after===0?source(c,n):[{...row(2),content_version:'v2'}]);r.step(1);assert.throws(()=>r.step(1),/versioned content/);assert.equal(r.status().verified,1);assert.equal(db.cursor(scope).through,1);assert.equal(r.read(r.status().read_cursor,1).segments.length,1)});
 test('duplicate across pages rolls back appended batch',db=>{const r=createTranscriptReconciler(scope,3,db,(c,n)=>c.after===0?source(c,n):[row(2),{...row(3),receipt_id:'R1'}]);r.step(1);assert.throws(()=>r.step(2),/UNIQUE/);assert.equal(db.cursor(scope).through,1);assert.equal(r.status().verified,1)});
 test('failed source call may retry exact cursor',db=>{let fail=true;const r=createTranscriptReconciler(scope,2,db,(c,n)=>{if(fail){fail=false;throw Error('source offline')}return source(c,n)});assert.throws(()=>r.step(),/offline/);assert.equal(r.status().verified,0);assert.equal(r.step().done,true)});
 test('reentrant source cannot advance verification twice',db=>{let r;r=createTranscriptReconciler(scope,1,db,()=>{r.step();return [row(1)]});assert.throws(()=>r.step(),/already running/);assert.equal(db.cursor(scope).through,0)});
 test('bounded 10000-segment native reconciliation',db=>{let calls=0,max=0;const r=createTranscriptReconciler(scope,10000,db,(c,n)=>{calls++;max=Math.max(max,n);return source(c,n)});while(!r.status().done)r.step();assert.equal(calls,157);assert.equal(max,64);let c=r.status().read_cursor,seen=0;while(c.after<c.through){const p=r.read(c,64);for(const x of p.segments)assert.equal(x.ordinal,++seen);c=p.next}assert.equal(seen,10000)});
 test('late cache advance beyond pinned source stops reconciliation', (db,path)=>{const b=openTranscriptIndex(path,resolve);try{const r=createTranscriptReconciler(scope,1,db,(c,n)=>{b.append(scope,[row(1),row(2)]);return source(c,n)});assert.throws(()=>r.step(),/prefix changed/);assert.equal(r.status().verified,0);assert.equal(db.cursor(scope).through,2)}finally{b.close()}});
 test('separate epoch prefix requires separate handle',db=>{const e={...scope,epoch_id:'E2'};db.append(scope,[row(1)]);const r=createTranscriptReconciler(e,1,db,source);assert.equal(r.step().done,true);assert.throws(()=>r.read(db.cursor(scope),1));assert.equal(db.cursor(scope).through,1)});
 test('invalid page budget cannot fetch source',db=>{const r=createTranscriptReconciler(scope,1,db,()=>{throw Error('unexpected read')});assert.throws(()=>r.step(65),/budget/);assert.equal(r.status().verified,0)});
}finally{rmSync(dir,{recursive:true,force:true})}
console.log(`${passed}/${serial} passed (native transcript reconciliation; trusted synthetic source only)`);
