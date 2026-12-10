import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync,readFileSync,existsSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {createFreshV4ReviewController,FRESH_REVIEW_FILENAME} from './fresh_v4_review_controller.mjs';
import {HOST_LOCK_FILENAME} from './host_lock_candidate.mjs';
import {newAgeFreeDraft,ageFreeProfileFromDraft} from './age_free_creation.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const profile=ageFreeProfileFromDraft({...newAgeFreeDraft(),name:'Rowan',background:'family',allocation:{'0:0':6},alignment:'Undefined'});
const digest=b=>createHash('sha256').update(b).digest('hex');
// Execute the exact App callback with state setters, against the real controller.
// React rendering/Android are separate acceptance requirements.
const app=readFileSync(new URL('./index.js',import.meta.url),'utf8');
const begin=app.indexOf(' function recoverReviewClose(){'),end=app.indexOf('\n const select=id=>',begin);
assert.ok(begin>=0&&end>begin);
const callback=app.slice(begin,end);
function recoveryUi(controller,session,{busy=false}={}){
 const values={model:{view:{revision:1}},profile,introIndex:0,introPresented:true,reviewState:'blocked',phoneScreen:'status',screen:'game',error:'close failed',busy:false};
 const ref={current:session},lock={current:busy},set=k=>v=>{values[k]=v;};
 const run=new Function('lock','reviewRef','sessionRef','setBusy','setModel','setProfile','setIntroIndex','setIntroPresented','setReviewState','setPhoneScreen','setScreen','setError',callback+';return recoverReviewClose;')(lock,{current:controller},ref,set('busy'),set('model'),set('profile'),set('introIndex'),set('introPresented'),set('reviewState'),set('phoneScreen'),set('screen'),set('error'));
 return {run,values,ref,lock};
}
async function scope(fn){
 const dir=mkdtempSync(join(tmpdir(),'gs-v4-review-'));const opened=[];let ids=0;
 function conn(name,patch={}){
  const db=new DatabaseSync(join(dir,name));let closed=false;opened.push(()=>{if(!closed){db.close();closed=true;}});
  const port={exec:s=>db.exec(s),get:(s,...p)=>db.prepare(s).get(...p),run:(s,...p)=>db.prepare(s).run(...p),inTransaction:()=>db.isTransaction,close:()=>{db.close();closed=true;}};
  return {...port,...patch};
 }
 const files={exists:n=>existsSync(join(dir,n)),openLock:n=>conn(n),openWorld(n,mode){if(mode==='create')writeFileSync(join(dir,n),'',{flag:'wx'});else assert.ok(existsSync(join(dir,n)));return conn(n);}};
 const make=(override={})=>createFreshV4ReviewController({files:{...files,...override},digest,fixture,routeCatalog,newOwner:()=> 'OWNER-'+(++ids),newCommandId:()=> 'CMD-'+(++ids)});
 try{await fn({dir,make,files,conn});}finally{for(const close of opened.reverse())close();rmSync(dir,{recursive:true,force:true});}
}
test('fresh Clock gameplay and physical lock exclude competing controller until clean close',async()=>scope(async({make,dir})=>{
 const a=make(),b=make();assert.equal(a.availability(),'missing');assert.equal(existsSync(join(dir,HOST_LOCK_FILENAME)),false);const {session,profile:p}=a.open('create',profile);assert.equal(a.availability(),'active');assert.deepEqual(p,profile);assert.equal(a.state(),'active');
 assert.throws(()=>b.open('open'),/locked/);assert.equal(b.state(),'idle');
 assert.throws(()=>a.open('open'),/already active/);
 let s=await session.refresh();assert.equal(s.view.revision,0);session.select(s.view.choices.find(c=>c.id.startsWith('TRAIN_BALANCE-')).id);
 s=await session.continue();assert.equal(s.view.revision,1);assert.equal(s.view.practice.sessions,1);
 a.close();assert.equal(a.state(),'idle');assert.equal(a.availability(),'present');assert.throws(()=>session.state());
 const resumed=b.open('open');const next=await resumed.session.refresh();assert.equal(next.view.revision,1);assert.deepEqual(next.passages,s.passages);b.close();
 assert.ok(existsSync(join(dir,FRESH_REVIEW_FILENAME)));
 assert.equal(existsSync(join(dir,'godseed-b2-clock-preview-v1.db')),false);
}));
test('invalid profile and absent file do not allocate a review world',async()=>scope(({make,dir})=>{
 const a=make();assert.throws(()=>a.open('create',{...profile,age:18}));assert.equal(existsSync(join(dir,HOST_LOCK_FILENAME)),false);
 assert.throws(()=>a.open('open'),/admission denied/);assert.equal(a.state(),'idle');assert.equal(existsSync(join(dir,FRESH_REVIEW_FILENAME)),false);
}));
test('create refuses existing world and never rewrites its bytes',async()=>scope(({make,dir})=>{
 const a=make();a.open('create',profile);a.close();const path=join(dir,FRESH_REVIEW_FILENAME),before=readFileSync(path);
 assert.throws(()=>a.open('create',profile),/admission denied/);assert.equal(a.state(),'idle');assert.deepEqual(readFileSync(path),before);
}));
test('foreign review database is preserved and never migrated',async()=>scope(({make,dir})=>{
 const path=join(dir,FRESH_REVIEW_FILENAME),db=new DatabaseSync(path);db.exec('CREATE TABLE foreign_data(v TEXT); INSERT INTO foreign_data VALUES(\'keep\')');db.close();const bytes=readFileSync(path),a=make();
 assert.throws(()=>a.open('open'),/requires V4/);assert.equal(a.state(),'idle');assert.deepEqual(readFileSync(path),bytes);
}));
test('unresolved existing journal owner refuses admission without takeover',async()=>scope(({make,dir})=>{
 const a=make();a.open('create',profile);a.close();const db=new DatabaseSync(join(dir,FRESH_REVIEW_FILENAME));db.exec("UPDATE preview_pending_v3 SET owner='OTHER',generation=9 WHERE singleton=1");db.close();
 const before=readFileSync(join(dir,FRESH_REVIEW_FILENAME));assert.throws(()=>a.open('open'),/requires recovery/);assert.deepEqual(readFileSync(join(dir,FRESH_REVIEW_FILENAME)),before);assert.equal(a.state(),'idle');
}));
test('lost lease release acknowledgement retains lock until exact committed close is proved',async()=>scope(async({make,files})=>{
 let fail=false;const a=make({openWorld(n,m){const p=files.openWorld(n,m);let releasing=false;return {...p,run(s,...params){const r=p.run(s,...params);if(fail&&s.startsWith('UPDATE preview_pending_v3 SET generation=?,revision=?,owner=?,bytes=?')&&params[2]===null)releasing=true;return r;},exec(s){p.exec(s);if(releasing&&s==='COMMIT'){releasing=false;throw Error('injected lease release');}}};}}),b=make();
 const {session}=a.open('create',profile);let before=await session.refresh();session.select(before.view.choices.find(c=>c.id.startsWith('TRAIN_BALANCE-')).id);before=await session.continue();assert.equal(before.view.revision,1);fail=true;assert.throws(()=>a.close(),/injected lease release/);assert.equal(a.state(),'blocked');assert.equal(a.availability(),'blocked');assert.throws(()=>session.state(),/exclusive gameplay host unavailable/);assert.throws(()=>b.open('open'),/locked/);assert.throws(()=>a.open('open'),/blocked/);
 const ui=recoveryUi(a,session);assert.equal(ui.run(),true);assert.equal(a.state(),'idle');assert.equal(ui.ref.current,null);assert.equal(ui.values.screen,'menu');assert.equal(ui.values.reviewState,'present');assert.equal(ui.values.model,null);assert.equal(ui.values.profile,null);assert.equal(ui.values.error,null);assert.equal(ui.lock.current,false);assert.equal(ui.run(),false);
 assert.throws(()=>session.state(),/exclusive gameplay host unavailable/);
 assert.throws(()=>a.recoverCommittedClose(),/no retained close proof/);
 const reopened=b.open('open');const restored=await reopened.session.refresh();assert.equal(restored.view.revision,1);assert.equal(restored.view.practice.sessions,1);assert.deepEqual(restored.passages,before.passages);b.close();
}));

test('normal close during actual action is denied until it settles; no duplicate action or lock release',async()=>scope(async({make})=>{
 const a=make(),b=make(),{session}=a.open('create',profile);
 let s=await session.refresh();session.select(s.view.choices.find(c=>c.id.startsWith('TRAIN_BALANCE-')).id);
 const action=session.continue();
 assert.throws(()=>a.close(),/requires recovery/);
 assert.equal(a.state(),'active');assert.throws(()=>b.open('open'),/locked/);
 s=await action;assert.equal(s.pending,false);assert.equal(s.view.revision,1);
 a.close();assert.equal(a.availability(),'present');
 const reopened=b.open('open');assert.equal((await reopened.session.refresh()).view.revision,1);b.close();
}));
test('unavailable file inspection is read-only and never claims a host',async()=>scope(({make,dir})=>{
 const a=make({exists(){throw Error('unavailable');}});
 assert.equal(a.availability(),'unavailable');assert.equal(a.state(),'idle');assert.equal(existsSync(join(dir,HOST_LOCK_FILENAME)),false);
}));

for(const phase of ['append','world','clear'])test('actual locked V4 review: '+phase+' post-COMMIT acknowledgement recovery preserves one action',async()=>scope(async({make,files,dir})=>{
 let lost=0,armed=false,kind=null;
 const a=make({openWorld(n,m){const p=files.openWorld(n,m);return {...p,run(s,...args){
  const result=p.run(s,...args);
  if(result.changes===1){
   if(s.startsWith('UPDATE preview_pending_v3 SET revision=?,bytes=?'))kind='append';
   if(s.startsWith('UPDATE preview_record SET revision=?'))kind='world';
   if(s.startsWith('UPDATE preview_pending_v3 SET revision=?,bytes=NULL'))kind='clear';
  }
  return result;
 },exec(s){
  if(s.startsWith('BEGIN'))kind=null;
  p.exec(s);
  if(s==='COMMIT'&&armed&&kind===phase&&lost===0){lost++;throw Error('injected lost '+phase+' commit acknowledgement');}
 }};}}),b=make();
 const {session}=a.open('create',profile);let s=await session.refresh();
 session.select(s.view.choices.find(c=>c.id.startsWith('TRAIN_BALANCE-')).id);
 const observer=new DatabaseSync(join(dir,FRESH_REVIEW_FILENAME));
 const row=()=>observer.prepare('SELECT revision,bytes FROM preview_record').get();
 const pending=()=>observer.prepare('SELECT owner,bytes FROM preview_pending_v3').get();
 try{
  armed=true;s=await session.continue();
  assert.equal(lost,1,'fault actually injected');
  assert.equal(s.pending,true);
  assert.throws(()=>a.close(),/requires recovery/);
  assert.throws(()=>b.open('open'),/locked/);
  for(let attempt=0;attempt<4&&s.pending;attempt++)s=await session.refresh();
  assert.equal(s.pending,false);assert.equal(s.view.revision,1);assert.equal(s.view.practice.sessions,1);
  assert.equal(row().revision,1);assert.equal(JSON.parse(row().bytes).receipts.length,1);
  assert.equal(pending().bytes,null);
  const durable=row(),passages=s.passages;
  a.close();assert.equal(pending().owner,null);
  const reopened=b.open('open');s=await reopened.session.refresh();
  assert.equal(s.view.revision,1);assert.equal(s.view.practice.sessions,1);
  assert.deepEqual(s.passages,passages);assert.deepEqual(row(),durable);b.close();
 }finally{observer.close();}
}));

for(const fault of ['rollback','foreign generation','corrupt ledger'])test('close proof refuses '+fault+' and retains physical exclusion',async()=>scope(async({make,files,dir})=>{
 let armed=false,releaseWrite=false;
 const a=make({openWorld(n,m){const p=files.openWorld(n,m);return {...p,run(s,...args){
  if(armed&&s.startsWith('UPDATE preview_pending_v3 SET generation=?,revision=?,owner=?,bytes=?')&&args[2]===null){
   if(fault==='rollback')throw Error('injected release rollback');releaseWrite=true;
  }
  return p.run(s,...args);
 },exec(s){p.exec(s);if(s==='COMMIT'&&releaseWrite){releaseWrite=false;throw Error('injected close acknowledgement loss');}}};}}),b=make();
 const {session}=a.open('create',profile);const initial=await session.refresh();assert.equal(initial.view.revision,0);
 armed=true;assert.throws(()=>a.close(),/injected/);assert.equal(a.state(),'blocked');
 const observer=new DatabaseSync(join(dir,FRESH_REVIEW_FILENAME));
 try{
  if(fault==='foreign generation')observer.exec('UPDATE preview_pending_v3 SET generation=generation+1');
  if(fault==='corrupt ledger')observer.prepare('UPDATE preview_terminal_index SET digest=?').run('0'.repeat(64));
  const before={journal:observer.prepare('SELECT * FROM preview_pending_v3').get(),record:observer.prepare('SELECT * FROM preview_record').get(),terminal:observer.prepare('SELECT * FROM preview_terminal_index').get()};
  assert.throws(()=>a.recoverCommittedClose(),/committed close not proven|invalid terminal index/);
  const ui=recoveryUi(a,session);assert.equal(ui.run(),false);assert.equal(ui.ref.current,session);assert.equal(ui.values.reviewState,'blocked');assert.equal(ui.values.screen,'game');assert.ok(ui.values.error);assert.equal(ui.lock.current,false);
  assert.deepEqual({journal:observer.prepare('SELECT * FROM preview_pending_v3').get(),record:observer.prepare('SELECT * FROM preview_record').get(),terminal:observer.prepare('SELECT * FROM preview_terminal_index').get()},before);
  assert.equal(a.state(),'blocked');assert.throws(()=>session.state(),/exclusive gameplay host unavailable/);
  assert.throws(()=>b.open('open'),/locked/);
 }finally{observer.close();}
}));
test('committed-close recovery cannot be invoked on a fresh, active or normally closed host',async()=>scope(({make})=>{
 const a=make();
 assert.throws(()=>a.recoverCommittedClose(),/no retained close proof/);
 a.open('create',profile);assert.throws(()=>a.recoverCommittedClose(),/no retained close proof/);
 a.close();assert.throws(()=>a.recoverCommittedClose(),/no retained close proof/);
}));

test('App close-proof callback denies wrong state, missing session, busy and unproven result without retries',()=>{
 for(const cfg of [{state:'active'},{state:'idle'},{missing:true},{busy:true},{noMethod:true},{result:false},{result:true,remain:true},{throws:true}]){
  let attempts=0,closeCalls=0;
  const controller={state:()=>cfg.state??'blocked',close:()=>{closeCalls++;throw Error('no retry allowed');},availability:()=>{throw Error('inspection unavailable');}};
  if(!cfg.noMethod)controller.recoverCommittedClose=()=>{attempts++;if(cfg.throws)throw Error('proof refused');return cfg.result;};
  const session={},ui=recoveryUi(controller,cfg.missing?null:session,{busy:!!cfg.busy});
  assert.equal(ui.run(),false);assert.equal(ui.ref.current,cfg.missing?null:session);assert.equal(ui.values.reviewState,'blocked');assert.equal(ui.values.screen,'game');assert.equal(closeCalls,0);
  assert.equal(attempts,cfg.state||cfg.missing||cfg.busy||cfg.noMethod?0:1);
 }
});
test('actual committed close plus failed menu inspection never re-enables New Game or Continue',async()=>scope(async({make,files})=>{
 let armed=false,release=false,inspectFail=false;
 const a=make({exists(n){if(inspectFail)throw Error('inspection failed');return files.exists(n);},openWorld(n,m){const p=files.openWorld(n,m);return {...p,run(s,...args){const result=p.run(s,...args);if(armed&&s.startsWith('UPDATE preview_pending_v3 SET generation=?,revision=?,owner=?,bytes=?')&&args[2]===null)release=true;return result;},exec(s){p.exec(s);if(release&&s==='COMMIT'){release=false;throw Error('lost close acknowledgement');}}};}});
 const {session}=a.open('create',profile);armed=true;assert.throws(()=>a.close(),/lost close acknowledgement/);inspectFail=true;
 const ui=recoveryUi(a,session);assert.equal(ui.run(),true);assert.equal(a.state(),'idle');assert.equal(ui.ref.current,null);assert.equal(ui.values.reviewState,'unavailable');assert.equal(ui.values.screen,'menu');assert.equal(ui.run(),false);
}));
test('App exceptional close recovery route is explicit and Menu cannot retry blocked close',()=>{
 assert.ok(app.includes("if(reviewState==='blocked'&&sessionRef.current)return <SafeAreaView"));
 assert.ok(app.includes('label="Verify completed close" primary disabled={busy} onPress={recoverReviewClose}'));
 assert.ok(app.includes("if(lock.current||reviewRef.current.state()==='blocked')return;"));
 assert.equal((app.match(/\.recoverCommittedClose\(\)/g)??[]).length,1);
});
