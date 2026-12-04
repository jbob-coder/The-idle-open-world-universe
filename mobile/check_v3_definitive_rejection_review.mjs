// P01-R01 acceptance regression: test-only, stacked on #291. No live saves.
// Run on #291 for early-denial red; on #294 plus host repair for all cases green.
// Node >=22.15 registerHooks injects ONLY route policy into the actual V3 host's gateway.
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {registerHooks} from 'node:module';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {openPreviewStore} from './preview_store.mjs';
import {migrateBoundPreviewProfileCandidate} from './bound_profile_migration_candidate.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const digest=b=>createHash('sha256').update(b).digest('hex');
const wrap=d=>({exec:s=>d.exec(s),get:(s,...p)=>d.prepare(s).get(...p),run:(s,...p)=>d.prepare(s).run(...p),inTransaction:()=>d.isTransaction,close:()=>d.close()});
const hostURL=new URL('./migrated_gameplay_candidate.mjs',import.meta.url).href;
const gatewayURL=new URL('../tools/m1a_demo_gateway.mjs',import.meta.url).href;
const policyKey=Symbol.for('godseed-p01-r01-test-route-policy');
const probeKey=Symbol.for('godseed-p01-r01-test-outcomes');
const sessionURL=new URL('../tools/m1a_player_session.mjs',import.meta.url).href;
// Observe the real result at the session boundary; a host may withhold a
// gateway rejection until terminal evidence is durable. No result is fabricated.
const allowed=({route_id})=>['RTE-0001','RTE-0002'].includes(route_id);
globalThis[policyKey]=allowed;
const shim='data:text/javascript,'+encodeURIComponent(
 'import {createM1aDemoGateway as real,NPC_CLOCK_FIXTURE_SEED} from '+JSON.stringify(gatewayURL)+';'+
 'export {NPC_CLOCK_FIXTURE_SEED};export function createM1aDemoGateway(opts){const p=globalThis[Symbol.for("godseed-p01-r01-test-outcomes")];let inSubmit=false;const g=real({...opts,canTraverse:q=>inSubmit?globalThis[Symbol.for("godseed-p01-r01-test-route-policy")](q):["RTE-0001","RTE-0002"].includes(q.route_id)});return Object.freeze({...g,submit:async command=>{inSubmit=true;try{const r=await g.submit(command);p.gateway.push({command:{...command},status:r.status});return r;}catch(e){p.gateway.push({command:{...command},status:"threw"});throw e;}finally{inSubmit=false;}}});}'
);
const sessionShim='data:text/javascript,'+encodeURIComponent(
 'import {createM1aPlayerSession as real} from '+JSON.stringify(sessionURL)+';'+
 'export function createM1aPlayerSession(opts){const p=globalThis[Symbol.for("godseed-p01-r01-test-outcomes")],g=opts.gateway;return real({...opts,gateway:{...g,submit:async command=>{try{const r=await g.submit(command);p.session.push({command:{...command},status:r.status});return r;}catch(e){p.session.push({command:{...command},status:"threw"});throw e;}}}});}'
);
const hook=registerHooks({resolve(specifier,context,next){
 if(context.parentURL===hostURL&&specifier==='../tools/m1a_demo_gateway.mjs')return {url:shim,shortCircuit:true};
 if(context.parentURL===hostURL&&specifier==='../tools/m1a_player_session.mjs')return {url:sessionShim,shortCircuit:true};
 return next(specifier,context);
}});
let openMigratedGameplayCandidate;
try{({openMigratedGameplayCandidate}=await import(hostURL));}finally{hook.deregister();}
async function withFixture(worldMode,fn){
 const dir=mkdtempSync(join(tmpdir(),'gs-v3-reject-review-')),path=join(dir,'world.db');
 let old,db,other,host;
 let sequence=0,owner=0;
 const probe={gateway:[],session:[]};globalThis[probeKey]=probe;
 const opts={worldMode,digest,fixture,routeCatalog,assertExclusive:()=>true,journal:{readRaw:()=>null,compareAndClear:()=>false}};
 const open=()=>openMigratedGameplayCandidate(wrap(db),{...opts,owner:'P01-HOST-'+(++owner),newCommandId:()=> 'P01-CMD-'+(++sequence)});
 const row=()=>db.prepare('SELECT * FROM preview_record').get();
 const journal=()=>db.prepare('SELECT * FROM preview_pending_v3').get();
 const invariant=()=>({record:row(),profile:db.prepare('SELECT * FROM preview_profile').get(),manifest:db.prepare('SELECT * FROM preview_manifest').get()});
 try{
  globalThis[policyKey]=allowed;
  db=new DatabaseSync(path);
  const profile={version:1,name:'Migration-only test fixture',age:18,alias:null,background:'family',custom:null,allocation:{'0:0':6},alignment:'Undefined'};
  old=openPreviewStore({...wrap(db),close:()=>{}},{mode:'create',digest,profile,worldMode});
  const gateway=createM1aDemoGateway({store:old,fixture,routeCatalog,...worldMode==='clock'?{npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED}:{}});
  assert.equal((await gateway.submit({choice_id:'WAIT-0',command_id:'LEGACY-ONE'})).status,'committed');
  old.close();old=null;
  const result=await migrateBoundPreviewProfileCandidate(wrap(db),opts);
  assert.equal(result.status,'migrated');
  other=new DatabaseSync(path);host=open();
  await fn({get host(){return host;},get db(){return db;},other,probe,row,journal,invariant,sequence:()=>sequence,abandonStaleFixture:()=>{host=null;},
   reopen:async()=>{host.close();host=null;db.close();db=new DatabaseSync(path);host=open();return host.refresh();}});
  if(host){host.close();host=null;}
 }finally{
  globalThis[policyKey]=allowed;
  // Only disposable fixtures are closed directly on a failed acceptance test.
  old?.close();other?.close();db?.close();delete globalThis[probeKey];rmSync(dir,{recursive:true,force:true});
 }
}
const choice=(state,row)=>{const found=state.view.choices.find(c=>c.id.startsWith(row+'-'));assert.ok(found,'missing '+row);return found.id;};
async function prepare(f,row){
 let s=await f.host.refresh();
 if(row==='RESUME'){
  f.host.select(choice(s,'TRAVEL'));s=await f.host.continue();
  assert.equal(s.pending,false);assert.equal(s.view.revision,2);
 }
 f.host.select(choice(s,row));return s;
}
for(const mode of ['legacy','clock'])for(const row of ['TRAVEL','RESUME']){
 for(const kind of ['availability denial','final denial'])test(mode+' '+row+' '+kind+' clears exact journal without a world commit',()=>withFixture(mode,async f=>{
  await prepare(f,row);const before=f.invariant();let calls=0;
  globalThis[policyKey]=q=>allowed(q)&&kind==='final denial'&&++calls===1;
  const rejected=await f.host.continue();
  assert.equal(f.probe.gateway.at(-1).status,'rejected','observe actual gateway result');
  assert.equal(f.probe.session.at(-1).status,'rejected','terminal response must reach session');
  assert.deepEqual(f.invariant(),before,'definite denial must not change world/profile/manifest');
  assert.equal(rejected.pending,false,'definite rejection must not strand recovery');
  assert.equal(f.journal().bytes,null,'exact durable pending entry must be cleared');
  const rejectedCommand='P01-CMD-'+f.sequence();
  globalThis[policyKey]=allowed;
  const ready=await f.host.refresh();assert.equal(ready.pending,false);
  f.host.select(choice(ready,row));const committed=await f.host.continue();
  assert.equal(committed.pending,false);assert.equal(committed.view.revision,before.record.revision+1);
  const after=f.row(),history=JSON.parse(after.bytes).receipts;
  assert.equal(history.filter(x=>x.command_id===rejectedCommand).length,0);
  assert.equal(history.filter(x=>x.command_id==='P01-CMD-'+f.sequence()).length,1);
  assert.equal(f.journal().bytes,null);
  const reopened=await f.reopen();assert.equal(reopened.pending,false);
  assert.deepEqual(reopened.passages,committed.passages);assert.deepEqual(f.row(),after);
 }));
 test(mode+' '+row+' provider error retains exact command then recovers once',()=>withFixture(mode,async f=>{
  await prepare(f,row);const before=f.invariant();let calls=0;
  globalThis[policyKey]=q=>{if(++calls===2)throw Error('test-only route provider failure');return allowed(q);};
  const uncertain=await f.host.continue();
  assert.equal(f.probe.gateway.at(-1).status,'threw','observe actual provider exception');
  assert.ok(['threw','pending'].includes(f.probe.session.at(-1).status),'must not publish a terminal rejection');
  assert.equal(uncertain.pending,true);assert.deepEqual(f.invariant(),before);
  const saved=JSON.parse(f.journal().bytes).snapshot.pending,original='P01-CMD-'+f.sequence();
  assert.equal(saved.command_id,original);assert.throws(()=>f.host.close(),/unresolved/);
  globalThis[policyKey]=allowed;
  const recovered=await f.host.refresh();assert.equal(recovered.pending,false);
  assert.equal(recovered.view.revision,before.record.revision+1);
  assert.equal(JSON.parse(f.row().bytes).receipts.filter(x=>x.command_id===original).length,1);
  assert.equal(f.journal().bytes,null);const after=f.row();
  const reopened=await f.reopen();assert.deepEqual(reopened.passages,recovered.passages);assert.deepEqual(f.row(),after);
 }));
}
// A SQL fault before final clearing must never convert a published terminal
// rejection into a later committed action. A failure BEFORE durable proof is
// allowed to remain uncertain; a combined atomic proof+cleanup is also valid.
function failCleanup(db){
 db.exec("CREATE TRIGGER p01_fail_clear BEFORE UPDATE ON preview_pending_v3 WHEN OLD.bytes IS NOT NULL AND NEW.bytes IS NULL BEGIN SELECT RAISE(ABORT,'P01 test cleanup failure'); END;");
}
function restoreCleanup(db){db.exec('DROP TRIGGER p01_fail_clear');}
async function rejectWithCleanupFault(f,row){
 await prepare(f,row);const before=f.invariant();failCleanup(f.db);
 globalThis[policyKey]=()=>false;
 const state=await f.host.continue(),call=f.probe.gateway.at(-1),published=f.probe.session.at(-1);
 assert.equal(call.status,'rejected');assert.deepEqual(published.command,call.command);
 assert.ok(['rejected','threw','pending'].includes(published.status));
 assert.equal(state.pending,true,'a failed durable cleanup must remain visibly unresolved');
 assert.deepEqual(f.invariant(),before);assert.notEqual(f.journal().bytes,null);
 return {before,call,published};
}
for(const mode of ['legacy','clock']){
 test(mode+' rejection cleanup fault never replays a published denial',()=>withFixture(mode,async f=>{
  const {before,call,published}=await rejectWithCleanupFault(f,'TRAVEL');
  const calls=f.probe.gateway.length;restoreCleanup(f.db);globalThis[policyKey]=allowed;
  const recovered=await f.host.refresh(),after=f.row();
  assert.equal(recovered.pending,false,'normal recovery must resolve the fault');
  assert.equal(f.journal().bytes,null);
  const matching=JSON.parse(after.bytes).receipts.filter(x=>x.command_id===call.command.command_id);
  if(published.status==='rejected'){
   assert.equal(f.probe.gateway.length,calls,'never resubmit an acknowledged rejection');
   assert.deepEqual(f.invariant(),before);assert.equal(matching.length,0);
  }else if(after.revision===before.record.revision+1){
   // Proof may not have been durably recorded before the error. The only
   // possible committed recovery is the original exact command, once.
   assert.equal(matching.length,1);assert.deepEqual(f.probe.gateway.at(-1).command,call.command);
  }else{
   assert.deepEqual(f.invariant(),before);assert.equal(matching.length,0);
  }
  const reopened=await f.reopen();assert.equal(reopened.pending,false);assert.deepEqual(f.row(),after);
  assert.deepEqual(reopened.passages,recovered.passages);
 }));
 test(mode+' stale generation cannot clear rejected or uncertain pending evidence',()=>withFixture(mode,async f=>{
  const {before}=await rejectWithCleanupFault(f,'TRAVEL');
  restoreCleanup(f.db);globalThis[policyKey]=allowed;
  const prior=f.journal();
  // Deliberate fixture-only lease invalidation from a second connection.
  // Not a production takeover API, not a real save, and not an owner grant.
  const changed=f.other.prepare('UPDATE preview_pending_v3 SET generation=generation+1,revision=revision+1 WHERE singleton=1 AND owner=? AND generation=? AND revision=? AND bytes=?').run(prior.owner,prior.generation,prior.revision,prior.bytes);
  assert.equal(changed.changes,1);
  const fenced=f.journal(),calls=f.probe.gateway.length;
  assert.equal(fenced.generation,prior.generation+1);assert.equal(fenced.bytes,prior.bytes);
  let state,denial;
  try{state=await f.host.refresh();}catch(e){denial=e;}
  if(denial)assert.match(String(denial.message??denial),/stale|exclusive|fenc|lease|ownership/i,'only a recognized ownership refusal is acceptable');
  else assert.equal(state.pending,true,'stale host must not report successful recovery');
  assert.equal(f.probe.gateway.length,calls,'stale host must not reexecute');
  assert.deepEqual(f.journal(),fenced);assert.deepEqual(f.invariant(),before);
  assert.throws(()=>f.host.close());
  // Teardown of intentionally invalidated disposable connection only.
  // The fixture wrapper must not attempt a normal release of this stale host.
  f.abandonStaleFixture();
 }));
}
test.after(()=>{delete globalThis[policyKey];delete globalThis[probeKey];});
