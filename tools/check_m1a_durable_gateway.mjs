// Shared SQLite engine + B2 authority: disk reopen, retry, isolation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {openDurableWorldStore} from './durable_world_store.mjs';
import {createM1aDemoGateway} from './m1a_demo_gateway.mjs';
import {canonicalWorldJson} from './world_persistence_reference.mjs';
const identity={world_id:'M1A-FIX',seed:'M1A-FIXTURE-v1'};
const format='m1a-demo-gateway-v1';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const make=store=>createM1aDemoGateway({store,fixture,routeCatalog,seed:identity.seed});
const open=(path,mode='open')=>openDurableWorldStore(path,{mode,identity,recordFormat:format});
function temp(t){const dir=mkdtempSync(join(tmpdir(),'godseed-b2-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));return join(dir,'world.sqlite');}
test('committed movement, private wage, clock and receipt survive separate process restart',async t=>{
 const path=temp(t),a=open(path,'create');
 const g=make(a),command={choice_id:'TRAVEL-0',command_id:'PERSIST-1'};
 const result=await g.submit(command),saved=a.read();
 assert.equal(result.status,'committed');
 const root=JSON.parse(saved);
 assert.equal(root.revision,1);assert.equal(root.world.npc.agreement.earned_minor,1);
 a.close();
 const source=`
 import {openDurableWorldStore} from ${JSON.stringify(new URL('./durable_world_store.mjs',import.meta.url).href)};
 import {createM1aDemoGateway} from ${JSON.stringify(new URL('./m1a_demo_gateway.mjs',import.meta.url).href)};
 const store=openDurableWorldStore(process.argv[1],{identity:${JSON.stringify(identity)},recordFormat:${JSON.stringify(format)}});
 const gateway=createM1aDemoGateway({store,fixture:${JSON.stringify(fixture)},routeCatalog:${JSON.stringify(routeCatalog)}});
 const command=${JSON.stringify(command)};
 console.log(JSON.stringify({view:await gateway.readView(),reconciled:await gateway.reconcile({command_id:command.command_id}),retry:await gateway.submit(command)}));
 store.close();`;
 const out=JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',source,path],{encoding:'utf8'}));
 assert.equal(out.view.now_ms,root.world.now_ms);
 assert.equal(out.view.active_activity.remaining_mm,3000);
 assert.deepEqual(out.reconciled,result);assert.deepEqual(out.retry,result);
 assert.ok(!JSON.stringify(out).includes('earned_minor'));
 const b=open(path);t.after(()=>b.close());
 assert.equal(b.read(),saved);
 const continued=await make(b).submit({choice_id:'RESUME-1',command_id:'PERSIST-2'});
 assert.equal(continued.status,'committed');
 assert.equal(JSON.parse(b.read()).world.player.location_id,'LOC-0002');
});
test('stale concurrent CAS and skipped revisions do not overwrite committed state',async t=>{
 const path=temp(t),a=open(path,'create'),g=make(a),b=open(path);
 t.after(()=>{a.close();b.close();});
 const old=b.read();
 await g.submit({choice_id:'TRAVEL-0',command_id:'PERSIST-1'});
 const saved=a.read(),candidate=JSON.parse(saved);
 assert.equal(b.compareAndSwap(old,saved),false);
 candidate.revision=3;candidate.world.revision=3;candidate.receipts.push(candidate.receipts[0],candidate.receipts[0]);
 assert.throws(()=>b.compareAndSwap(saved,canonicalWorldJson(candidate)),/nonsequential/);
 assert.equal(b.read(),saved);
});
test('wrong format and identity cannot open B2 database; existing create never truncates',t=>{
 const path=temp(t),a=open(path,'create');make(a);const saved=a.read();a.close();
 assert.throws(()=>openDurableWorldStore(path,{identity}),/incompatible/);
 assert.throws(()=>openDurableWorldStore(path,{identity:{...identity,seed:'OTHER'},recordFormat:format}),/identity/);
 assert.throws(()=>open(path,'create'),/EEXIST/);
 const b=open(path);t.after(()=>b.close());assert.equal(b.read(),saved);
});
test('legacy world-reference-v1 default remains usable and cannot be opened as B2',t=>{
 const path=temp(t),a=openDurableWorldStore(path,{mode:'create',identity});
 const bytes=canonicalWorldJson({format:'world-reference-v1',...identity,revision:0});
 assert.equal(a.compareAndSwap(null,bytes),true);a.close();
 assert.throws(()=>open(path),/incompatible/);
 const b=openDurableWorldStore(path,{identity});t.after(()=>b.close());assert.equal(b.read(),bytes);
});
test('fixture failure leaves entire disk transaction unchanged',async t=>{
 const path=temp(t),a=open(path,'create');t.after(()=>a.close());
 const g=createM1aDemoGateway({store:a,fixture,routeCatalog,npcPolicy:()=> 'invalid'});
 const saved=a.read();await assert.rejects(()=>g.submit({choice_id:'TRAVEL-0',command_id:'BAD'}),/NPC intent/);
 assert.equal(a.read(),saved);
});
test('actual CLI smoke can create a persistent session and reopen its committed head',t=>{
 const path=temp(t),script=new URL('./play_m1a_b2_demo.mjs',import.meta.url);
 const out=execFileSync(process.execPath,[decodeURIComponent(script.pathname),'--smoke','--save-create',path],{encoding:'utf8'});
 assert.match(out,/SMOKE PASS/);
 const b=open(path);t.after(()=>b.close());
 const root=JSON.parse(b.read());
 assert.equal(root.revision,1);assert.equal(root.receipts.length,1);
 assert.equal(root.world.player.transit.progress_mm,3000);
});

test('controller rebuilds exact committed transcript after disk reopen; reads do not advance time',async t=>{
 const path=temp(t),a=open(path,'create');
 const {createNarrativePlayerFlow}=await import('./narrative_player_flow.mjs');
 const g=make(a);let serial=0;
 const p=createNarrativePlayerFlow({gateway:g,newCommandId:()=> 'HIST-'+(++serial)});
 await p.refresh();p.select('TRAVEL-0');await p.continueSelection();
 await p.refresh();p.select('WAIT-1');await p.continueSelection();
 const expected=(await p.refresh()).segments, saved=a.read();
 assert.equal(expected.length,2);a.close();
 const b=open(path);t.after(()=>b.close());
 const recovered=createNarrativePlayerFlow({gateway:make(b),newCommandId:()=> 'HIST-3'});
 const state=await recovered.refresh();
 assert.deepEqual(state.segments,expected);
 assert.equal(b.read(),saved);
 assert.ok(!JSON.stringify(state).includes('earned_minor'));
 await recovered.refresh();assert.equal(recovered.state().segments.length,2);
 recovered.select('RESUME-2');const result=await recovered.continueSelection();
 assert.equal(result.status,'committed');
 assert.equal((await recovered.refresh()).segments.length,3);
});

test('malformed frame fails atomically; accepted history cannot be erased',async t=>{
 const path=temp(t),store=open(path,'create');t.after(()=>store.close());
 const g=make(store);await g.submit({choice_id:'TRAVEL-0',command_id:'HIST-1'});
 const {createNarrativePlayerFlow}=await import('./narrative_player_flow.mjs');
 let corrupt=false;
 const p=createNarrativePlayerFlow({gateway:{...g,readFrame:async()=>{
   const frame=await g.readFrame();
   if(corrupt)frame.receipts[0].own_effects[0].private_canary='secret';
   return frame;
 }},newCommandId:()=> 'HIST-2'});
 await p.refresh();const before=p.state(),bytes=store.read();corrupt=true;
 await assert.rejects(()=>p.refresh(),/invalid scoped receipt/);
 assert.deepEqual(p.state(),before);assert.equal(store.read(),bytes);
 const stale=createNarrativePlayerFlow({gateway:{...g,readFrame:async()=>{
   const frame=await g.readFrame();frame.receipts=[];return frame;
 }},newCommandId:()=> 'HIST-2'});
 await assert.rejects(()=>stale.refresh(),/history length/);
 assert.equal(stale.state().segments.length,0);
});

test('shared SQLite engine retains accepted Unicode guards in B2 and legacy modes',t=>{
 const path=temp(t);
 assert.throws(()=>openDurableWorldStore(path,{mode:'create',identity:{...identity,seed:'bad\u0000seed'},recordFormat:format}),/identity/);
 const a=open(path,'create');t.after(()=>a.close());make(a);const before=a.read();
 assert.throws(()=>a.compareAndSwap(before,before+'\ud800'),/Unicode/);
 assert.equal(a.read(),before);
});

test('separate process restores the exact narrative and does not recommit any action',async t=>{
 const path=temp(t),a=open(path,'create'),g=make(a);
 const {createNarrativePlayerFlow}=await import('./narrative_player_flow.mjs');
 const p=createNarrativePlayerFlow({gateway:g,newCommandId:()=> 'PROCESS-1'});
 await p.refresh();p.select('TRAVEL-0');await p.continueSelection();
 const expected=(await p.refresh()).segments,saved=a.read();a.close();
 const source=`
 import {openDurableWorldStore} from ${JSON.stringify(new URL('./durable_world_store.mjs',import.meta.url).href)};
 import {createM1aDemoGateway} from ${JSON.stringify(new URL('./m1a_demo_gateway.mjs',import.meta.url).href)};
 import {createNarrativePlayerFlow} from ${JSON.stringify(new URL('./narrative_player_flow.mjs',import.meta.url).href)};
 const store=openDurableWorldStore(process.argv[1],{identity:${JSON.stringify(identity)},recordFormat:${JSON.stringify(format)}});
 const gateway=createM1aDemoGateway({store,fixture:${JSON.stringify(fixture)},routeCatalog:${JSON.stringify(routeCatalog)}});
 const player=createNarrativePlayerFlow({gateway,newCommandId:()=>{throw Error('history must not issue commands')}});
 console.log(JSON.stringify((await player.refresh()).segments));store.close();`;
 const actual=JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',source,path],{encoding:'utf8'}));
 assert.deepEqual(actual,expected);
 const b=open(path);t.after(()=>b.close());assert.equal(b.read(),saved);
});

test('gateway refuses malformed private receipt before returning view, frame or retry',async t=>{
 const path=temp(t),a=open(path,'create');t.after(()=>a.close());
 const g=make(a),cmd={choice_id:'TRAVEL-0',command_id:'POISON-1'};
 await g.submit(cmd);
 const poisoned=JSON.parse(a.read());
 poisoned.receipts[0].receipt.own_effects[0].private_canary='never visible';
 // Synthetic corrupted checkpoint supplied through a read-only fake store.
 // No real SQLite file or production save is altered.
 const raw=canonicalWorldJson(poisoned);
 const invalid={read:()=>raw,compareAndSwap:()=>{throw Error('must not write')}};
 assert.throws(()=>make(invalid),/invalid scoped receipt/);
 let switched=false;
 const live=make({read:()=>switched?raw:a.read(),compareAndSwap:(old,next)=>a.compareAndSwap(old,next)});
 switched=true;
 await assert.rejects(()=>live.readFrame(),/invalid scoped receipt/);
 await assert.rejects(()=>live.readView(),/invalid scoped receipt/);
 await assert.rejects(()=>live.reconcile({command_id:cmd.command_id}),/invalid scoped receipt/);
 await assert.rejects(()=>live.submit(cmd),/invalid scoped receipt/);
});

test('legacy record mode retains the main Unicode fix and leaves previous bytes intact',t=>{
 const path=temp(t);
 assert.throws(()=>openDurableWorldStore(path,{mode:'create',identity:{...identity,seed:'bad\ud800'}}),/identity/);
 const a=openDurableWorldStore(path,{mode:'create',identity});t.after(()=>a.close());
 const bytes=canonicalWorldJson({format:'world-reference-v1',...identity,revision:0});
 assert.equal(a.compareAndSwap(null,bytes),true);
 assert.throws(()=>a.compareAndSwap(bytes,bytes+'\ud800'),/Unicode/);
 assert.equal(a.read(),bytes);
});
