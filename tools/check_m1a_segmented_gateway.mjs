// Native Node + SQLite integration: reuse existing segmented engine for B2.
// Synthetic fixtures only; no production save or migration.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import {openSegmentedWorldStore} from './world_journal_segments.mjs';
import {openDurableWorldStore} from './durable_world_store.mjs';
import {createM1aDemoGateway} from './m1a_demo_gateway.mjs';
import {createNarrativePlayerFlow} from './narrative_player_flow.mjs';
import {canonicalWorldJson as canon} from './world_persistence_reference.mjs';
const identity={world_id:'M1A-FIX',seed:'M1A-FIXTURE-v1'};
const opts={identity,recordFormat:'m1a-demo-gateway-v1',segmentSize:32};
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const gateway=store=>createM1aDemoGateway({store,fixture,routeCatalog});
const open=(path,mode='open')=>openSegmentedWorldStore(path,{...opts,mode});
function temp(t){const dir=mkdtempSync(join(tmpdir(),'godseed-b2-segments-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));return join(dir,'world.sqlite');}
test('260 actual B2 actions cross both old caps, seal eight segments and preserve all receipts on reopen',async t=>{
 const path=temp(t),a=open(path,'create');t.after(()=>a.close());
 const g=gateway(a),first=await g.readView();
 let earliest;
 for(let i=0;i<260;i++){
  const result=await g.submit({choice_id:'WAIT-'+i,command_id:'LONG-'+i});
  assert.equal(result.status,'committed','revision '+i);
  if(i===0)earliest=result;
 }
 const bytes=a.read(),root=JSON.parse(bytes);
 assert.equal(root.revision,260);assert.equal(root.receipts.length,260);
 assert.equal(root.world.now_ms,first.now_ms+260*5000);
 assert.equal(root.world.npc.agreement.earned_minor,650);
 assert.equal(root.world.npc.agreement.paid_minor,0);
 const description=a.describe();
 assert.equal(description.segments.filter(x=>x.sealed).length,8);
 assert.equal(description.active_commands,4);
 a.close();
 const b=open(path);t.after(()=>b.close());const reopened=gateway(b);
 assert.equal(b.read(),bytes);
 assert.deepEqual(await reopened.submit({choice_id:'WAIT-0',command_id:'LONG-0'}),earliest);
 assert.deepEqual(await reopened.reconcile({command_id:'LONG-0'}),earliest);
 assert.equal(b.read(),bytes);
 const p=createNarrativePlayerFlow({gateway:reopened,newCommandId:()=> 'LONG-260'});
 const state=await p.refresh();assert.equal(state.segments.length,260);
 assert.equal(state.segments[0].text,'You spend 5 seconds on the action; it completes.');
 assert.ok(!JSON.stringify(state).includes('earned_minor'));assert.equal(b.read(),bytes);
 p.select('WAIT-260');assert.equal((await p.continueSelection()).status,'committed');
 assert.equal((await p.refresh()).segments.length,261);
});
test('segmented engine rejects history rewrite and stale CAS; SQL rows are append-only',async t=>{
 const path=temp(t),a=open(path,'create'),g=gateway(a);t.after(()=>a.close());
 const old=a.read();await g.submit({choice_id:'WAIT-0',command_id:'FIRST'});
 const saved=a.read();await g.submit({choice_id:'WAIT-1',command_id:'SECOND'});
 const current=a.read();
 assert.equal(a.compareAndSwap(saved,current),false);
 const changed=JSON.parse(current),last=structuredClone(changed.receipts[1]);
 changed.receipts[0].receipt.visible_event_ids=['CHANGED'];
 changed.revision=3;changed.world.revision=3;
 last.command_id='THIRD';last.choice_id='WAIT-2';
 last.receipt.command_id='THIRD';last.receipt.source_choice_id='WAIT-2';
 last.receipt.receipt_id='RCPT-THIRD';last.receipt.start_ms=last.receipt.end_ms;
 last.receipt.end_ms+=5000;last.receipt.resulting_public_head.actor_visible_revision=3;
 changed.world.now_ms=last.receipt.end_ms;changed.receipts.push(last);
 assert.throws(()=>a.compareAndSwap(current,canon(changed)),/historical command/);
 assert.equal(a.read(),current);assert.notEqual(old,current);
 const db=new DatabaseSync(path);try{
  assert.throws(()=>db.exec("UPDATE commands SET bytes='{}' WHERE revision=1"),/append-only/);
  assert.throws(()=>db.exec('DELETE FROM commands WHERE revision=1'),/append-only/);
 }finally{db.close()}
 assert.equal(a.read(),current);
});
test('segmented B2 format is explicit and cannot silently replace existing legacy saves',t=>{
 const path=temp(t),a=open(path,'create');gateway(a);const saved=a.read();a.close();
 assert.throws(()=>openSegmentedWorldStore(path,{identity}),/incompatible/);
 assert.throws(()=>openDurableWorldStore(path,{identity,recordFormat:opts.recordFormat}),/incompatible/);
 assert.throws(()=>open(path,'create'),/EEXIST/);
 const b=open(path);t.after(()=>b.close());assert.equal(b.read(),saved);
});
test('CLI smoke opens a new segmented save with real journal row',t=>{
 const path=temp(t),script=new URL('./play_m1a_b2_demo.mjs',import.meta.url);
 const out=execFileSync(process.execPath,[decodeURIComponent(script.pathname),'--smoke','--segmented-create',path],{encoding:'utf8'});
 assert.match(out,/SMOKE PASS/);
 const a=open(path);t.after(()=>a.close());
 assert.equal(a.describe().revision,1);assert.equal(JSON.parse(a.read()).receipts.length,1);
});
