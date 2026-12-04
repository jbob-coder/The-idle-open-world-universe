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
import {migratePreviewProfileCandidate} from './atomic_profile_migration_candidate.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const digest=b=>createHash('sha256').update(b).digest('hex');
const wrap=d=>({exec:s=>d.exec(s),get:(s,...p)=>d.prepare(s).get(...p),run:(s,...p)=>d.prepare(s).run(...p),inTransaction:()=>d.isTransaction,close:()=>d.close()});
const hostURL=new URL('./migrated_gameplay_candidate.mjs',import.meta.url).href;
const gatewayURL=new URL('../tools/m1a_demo_gateway.mjs',import.meta.url).href;
const policyKey=Symbol.for('godseed-p01-r01-test-route-policy');
const allowed=({route_id})=>['RTE-0001','RTE-0002'].includes(route_id);
globalThis[policyKey]=allowed;
const shim='data:text/javascript,'+encodeURIComponent(
 'import {createM1aDemoGateway as real,NPC_CLOCK_FIXTURE_SEED} from '+JSON.stringify(gatewayURL)+';'+
 'export {NPC_CLOCK_FIXTURE_SEED};export function createM1aDemoGateway(opts){return real({...opts,canTraverse:q=>globalThis[Symbol.for("godseed-p01-r01-test-route-policy")](q)});}'
);
const hook=registerHooks({resolve(specifier,context,next){
 if(context.parentURL===hostURL&&specifier==='../tools/m1a_demo_gateway.mjs')return {url:shim,shortCircuit:true};
 return next(specifier,context);
}});
let openMigratedGameplayCandidate;
try{({openMigratedGameplayCandidate}=await import(hostURL));}finally{hook.deregister();}
async function withFixture(worldMode,fn){
 const dir=mkdtempSync(join(tmpdir(),'gs-v3-reject-review-')),path=join(dir,'world.db');
 let old,db,host;
 let sequence=0,owner=0;
 const opts={worldMode,digest,fixture,routeCatalog,assertExclusive:()=>true};
 const open=()=>openMigratedGameplayCandidate(wrap(db),{...opts,owner:'P01-HOST-'+(++owner),newCommandId:()=> 'P01-CMD-'+(++sequence)});
 const row=()=>db.prepare('SELECT * FROM preview_record').get();
 const journal=()=>db.prepare('SELECT * FROM preview_pending_v3').get();
 const invariant=()=>({record:row(),profile:db.prepare('SELECT * FROM preview_profile').get(),manifest:db.prepare('SELECT * FROM preview_manifest').get()});
 try{
  globalThis[policyKey]=allowed;
  old=openPreviewStore(wrap(new DatabaseSync(path)),{mode:'create',digest,profile:null,worldMode});
  const gateway=createM1aDemoGateway({store:old,fixture,routeCatalog,...worldMode==='clock'?{npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED}:{}});
  assert.equal((await gateway.submit({choice_id:'WAIT-0',command_id:'LEGACY-ONE'})).status,'committed');
  db=new DatabaseSync(path);
  const result=await migratePreviewProfileCandidate(wrap(db),{...opts,store:old,gateway,journal:{readRaw:()=>null,compareAndClear:()=>false}});
  assert.equal(result.status,'migrated');
  old.close();old=null;host=open();
  await fn({get host(){return host;},row,journal,invariant,sequence:()=>sequence,
   reopen:async()=>{host.close();host=null;db.close();db=new DatabaseSync(path);host=open();return host.refresh();}});
  host.close();host=null;
 }finally{
  globalThis[policyKey]=allowed;
  // Only disposable fixtures are closed directly on a failed acceptance test.
  old?.close();db?.close();rmSync(dir,{recursive:true,force:true});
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
test.after(()=>{delete globalThis[policyKey];});
