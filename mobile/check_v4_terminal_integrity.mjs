// P01-R01 V4 fault and integrity verification; disposable SQLite fixtures only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {registerHooks} from 'node:module';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {openPreviewStore} from './preview_store.mjs';
import {openFencedPendingJournal} from './fenced_pending_journal_candidate.mjs';
import {canonicalWorldJson as canon} from '../tools/world_persistence_reference.mjs';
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
 let sequence=0,owner=0,forcedId=null,loseTerminalAck=false,wroteTerminal=false;
 const hostPort=()=>({...wrap(db),run:(s,...p)=>{const result=db.prepare(s).run(...p);if(s.startsWith('UPDATE preview_terminal_index'))wroteTerminal=true;return result;},exec:s=>{db.exec(s);if(s==='ROLLBACK')wroteTerminal=false;if(s==='COMMIT'&&wroteTerminal){wroteTerminal=false;if(loseTerminalAck){loseTerminalAck=false;throw Error('injected post-COMMIT lost acknowledgement');}}}});
 const probe={gateway:[],session:[]};globalThis[probeKey]=probe;
 const opts={worldMode,digest,fixture,routeCatalog,assertExclusive:()=>true,journal:{readRaw:()=>null,compareAndClear:()=>false}};
 const open=()=>openMigratedGameplayCandidate(hostPort(),{...opts,owner:'P01-HOST-'+(++owner),newCommandId:()=>{if(forcedId!==null){const id=forcedId;forcedId=null;return id;}return 'P01-CMD-'+(++sequence);}});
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
  await fn({get host(){return host;},get db(){return db;},other,probe,row,journal,invariant,opts,loseAck:()=>{loseTerminalAck=true;},closeHost:()=>{host.close();host=null;},openHost:()=>{host=open();return host;},sequence:()=>sequence,reuseId:id=>{assert.equal(forcedId,null);forcedId=id;},abandonStaleFixture:()=>{host=null;},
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
 if(row==='RESUME'||row==='RETURN'){
  f.host.select(choice(s,'TRAVEL'));s=await f.host.continue();
  assert.equal(s.pending,false);assert.equal(s.view.revision,2);
 }
 if(row==='RETURN'){
  f.host.select(choice(s,'RESUME'));s=await f.host.continue();
  assert.equal(s.pending,false);assert.equal(s.view.revision,3);
 }
 f.host.select(choice(s,row));return s;
}

const index=f=>f.db.prepare('SELECT * FROM preview_terminal_index WHERE singleton=1').get();
const version=f=>f.db.prepare('PRAGMA user_version').get().user_version;
async function deny(f){
 await prepare(f,'TRAVEL');const before=f.invariant();
 globalThis[policyKey]=()=>false;
 const result=await f.host.continue();
 assert.equal(result.pending,false);assert.equal(f.probe.session.at(-1).status,'rejected');
 assert.equal(index(f).count,1);assert.equal(f.journal().bytes,null);assert.deepEqual(f.invariant(),before);
 const doc=JSON.parse(index(f).bytes),proof=doc.entries[0];
 assert.equal(proof.binding.command_id,'P01-CMD-'+f.sequence());
 assert.equal(proof.decision_digest,before.record.digest);assert.equal(proof.kind,'same_head_gateway_denial');
 assert.equal(digest(Buffer.from(index(f).bytes)),index(f).digest);
 return proof;
}
for(const mode of ['legacy','clock']){
 test(mode+' ledger write failure rolls back, retains exact pending and never acknowledges denial',()=>withFixture(mode,async f=>{
  await prepare(f,'TRAVEL');const before=f.invariant(),prior=index(f);
  f.db.exec("CREATE TRIGGER fail_index BEFORE UPDATE ON preview_terminal_index BEGIN SELECT RAISE(ABORT,'injected terminal index fault'); END;");
  globalThis[policyKey]=()=>false;
  const uncertain=await f.host.continue();
  assert.equal(uncertain.pending,true);assert.equal(f.probe.gateway.at(-1).status,'rejected');assert.equal(f.probe.session.at(-1).status,'threw');
  assert.deepEqual(index(f),prior);assert.deepEqual(f.invariant(),before);
  const pending=f.journal(),binding=JSON.parse(pending.bytes).snapshot.pending;
  f.db.exec('DROP TRIGGER fail_index');
  const recovered=await f.host.refresh();assert.equal(recovered.pending,false);assert.equal(f.journal().bytes,null);
  assert.deepEqual(f.invariant(),before);
  const proof=JSON.parse(index(f).bytes).entries[0];assert.deepEqual(proof.binding,binding);assert.equal(proof.pending_digest,digest(Buffer.from(pending.bytes)));
 }));
 test(mode+' cleanup fault rolls back terminal index and pending clear together',()=>withFixture(mode,async f=>{
  await prepare(f,'TRAVEL');const before=f.invariant(),prior=index(f);
  f.db.exec("CREATE TRIGGER fail_clear BEFORE UPDATE ON preview_pending_v3 WHEN OLD.bytes IS NOT NULL AND NEW.bytes IS NULL BEGIN SELECT RAISE(ABORT,'injected atomic clear fault'); END;");
  globalThis[policyKey]=()=>false;
  const uncertain=await f.host.continue();assert.equal(uncertain.pending,true);assert.equal(f.probe.session.at(-1).status,'threw');
  assert.deepEqual(index(f),prior);assert.deepEqual(f.invariant(),before);
  const pending=f.journal();assert.ok(pending.bytes);
  f.db.exec('DROP TRIGGER fail_clear');
  const recovered=await f.host.refresh();assert.equal(recovered.pending,false);assert.equal(f.journal().bytes,null);assert.deepEqual(f.invariant(),before);
  assert.equal(JSON.parse(index(f).bytes).entries[0].pending_digest,digest(Buffer.from(pending.bytes)));
 }));
 test(mode+' lost acknowledgement after actual SQLite COMMIT never re-submits terminal ID',()=>withFixture(mode,async f=>{
  await prepare(f,'TRAVEL');const before=f.invariant();f.loseAck();globalThis[policyKey]=()=>false;
  const uncertain=await f.host.continue();assert.equal(uncertain.pending,true);assert.equal(f.probe.session.at(-1).status,'threw');
  assert.equal(index(f).count,1);assert.equal(f.journal().bytes,null);assert.deepEqual(f.invariant(),before);
  const committedIndex=index(f),calls=f.probe.gateway.length;globalThis[policyKey]=allowed;
  const recovered=await f.host.refresh();assert.equal(recovered.pending,false);assert.equal(f.probe.gateway.length,calls);
  assert.deepEqual(index(f),committedIndex);assert.deepEqual(f.invariant(),before);
  const reopened=await f.reopen();assert.equal(reopened.pending,false);assert.deepEqual(index(f),committedIndex);
 }));
 for(const corruption of ['missing row','bad digest','deleted entry','duplicate entry','foreign scope','altered binding']){
  test(mode+' terminal index '+corruption+' refuses admission without world change',()=>withFixture(mode,async f=>{
   await deny(f);f.closeHost();const before=f.invariant(),prior=index(f),j=f.journal();
   if(corruption==='missing row')f.db.exec('DELETE FROM preview_terminal_index');
   else if(corruption==='bad digest')f.db.prepare('UPDATE preview_terminal_index SET digest=?').run('0'.repeat(64));
   else{
    const doc=JSON.parse(prior.bytes);
    if(corruption==='deleted entry')doc.entries=[];
    if(corruption==='duplicate entry')doc.entries.push({...doc.entries[0],sequence:2});
    if(corruption==='foreign scope')doc.scope.actor_id='FOREIGN';
    if(corruption==='altered binding')doc.entries[0].binding.prepared_ms+=1;
    const bytes=canon(doc),count=corruption==='deleted entry'?prior.count:doc.entries.length;
    f.db.prepare('UPDATE preview_terminal_index SET count=?,bytes=?,digest=?').run(count,bytes,digest(Buffer.from(bytes)));
   }
   const corrupted=index(f);assert.throws(()=>f.openHost(),/terminal/i);
   assert.deepEqual(f.invariant(),before);assert.deepEqual(f.journal(),j);assert.deepEqual(index(f),corrupted);
   f.db.prepare('INSERT OR REPLACE INTO preview_terminal_index VALUES(1,?,?,?)').run(prior.count,prior.bytes,prior.digest);
   assert.equal((await f.openHost().refresh()).pending,false);
  }));
 }
 test(mode+' old V3 journal and V2 preview reader refuse V4 without mutation',()=>withFixture(mode,async f=>{
  await deny(f);f.closeHost();assert.equal(version(f),4);const prior=index(f),before=f.invariant(),j=f.journal();
  assert.throws(()=>openFencedPendingJournal(wrap(f.db),{worldMode:mode}).inspect(),/incompatible journal database/);
  assert.throws(()=>openPreviewStore({...wrap(f.db),close:()=>{}},{mode:'open',digest,worldMode:mode}),/incompatible preview database/);
  assert.deepEqual(f.invariant(),before);assert.deepEqual(index(f),prior);assert.deepEqual(f.journal(),j);
  assert.equal((await f.openHost().refresh()).pending,false);
 }));
 test(mode+' later world revision retains original terminal decision and ID exclusion',()=>withFixture(mode,async f=>{
  const proof=await deny(f);const prior=index(f);globalThis[policyKey]=allowed;
  let ready=await f.host.refresh();f.host.select(choice(ready,'WAIT'));const committed=await f.host.continue();
  assert.equal(committed.pending,false);assert.ok(committed.view.revision>proof.decision_revision);
  assert.deepEqual(index(f),prior);ready=await f.reopen();assert.deepEqual(index(f),prior);
  const calls=f.probe.gateway.length,before=f.invariant();f.reuseId(proof.binding.command_id);f.host.select(choice(ready,'WAIT'));
  const refused=await f.host.continue();assert.equal(refused.pending,false);assert.ok(refused.notice);
  assert.equal(f.probe.gateway.length,calls);assert.deepEqual(f.invariant(),before);assert.equal(f.journal().bytes,null);
 }));
 test(mode+' superseded prepared action records explicit later-head evidence',()=>withFixture(mode,async f=>{
  await prepare(f,'TRAVEL');globalThis[policyKey]=()=>{throw Error('fixture provider failure');};
  const uncertain=await f.host.continue();assert.equal(uncertain.pending,true);
  const pending=f.journal(),binding=JSON.parse(pending.bytes).snapshot.pending;
  // Deliberately simulate an independently advanced deterministic head, only in this disposable fixture.
  const gateway=createM1aDemoGateway({fixture,routeCatalog,...mode==='clock'?{npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED}:{},store:{
   read:()=>f.row().bytes,
   compareAndSwap:(expected,next)=>f.db.prepare('UPDATE preview_record SET revision=?,bytes=?,digest=? WHERE singleton=1 AND bytes=?').run(JSON.parse(next).revision,next,digest(Buffer.from(next)),expected).changes===1
  }});
  const advanced=await gateway.submit({choice_id:'WAIT-'+binding.actor_visible_revision,command_id:'FIXTURE-SUCCESSOR'});
  assert.equal(advanced.status,'committed');const later=f.invariant();globalThis[policyKey]=allowed;
  const recovered=await f.host.refresh();assert.equal(recovered.pending,false);assert.equal(f.journal().bytes,null);assert.deepEqual(f.invariant(),later);
  const proof=JSON.parse(index(f).bytes).entries[0];assert.equal(proof.kind,'proven_superseded');assert.deepEqual(proof.binding,binding);assert.equal(proof.decision_revision,later.record.revision);
  assert.equal(proof.pending_digest,digest(Buffer.from(pending.bytes)));
  const reopened=await f.reopen();assert.equal(reopened.pending,false);assert.equal(index(f).count,1);
 }));
}
test.after(()=>{delete globalThis[policyKey];delete globalThis[probeKey];});
