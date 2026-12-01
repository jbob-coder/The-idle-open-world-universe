// Test-only policy and birth: neither is installed in the runtime or saved.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openDurableWorldStore} from './durable_world_store.mjs';
import {openSegmentedWorldStore} from './world_journal_segments.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {projectNaturalBalance,NATURAL_BALANCE_POLICY_VERSION} from './natural_balance_progression.mjs';
import {toTick} from './world_calendar.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const identity={world_id:'M1A-FIX',seed:NPC_CLOCK_FIXTURE_SEED};
const opts={identity,recordFormat:'m1a-demo-gateway-v1',segmentSize:2};
const origin=Object.freeze({world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P',start_ms:toTick(fixture.opening_civil),
 birth_civil:Object.freeze({...fixture.opening_civil,year:fixture.opening_civil.year-17}),balance:8,
 policy:Object.freeze({version:NATURAL_BALANCE_POLICY_VERSION,controlled_ms_per_point:120000})});
const projection=frame=>projectNaturalBalance(frame.view,frame.receipts.map(r=>({receipt_bytes:JSON.stringify(r)})),origin);
for(const [name,open] of [['durable',openDurableWorldStore],['segmented',openSegmentedWorldStore]])test(name+' reference Balance derives only from real committed controlled practice and survives reopen',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'godseed-balance-reference-')),path=join(dir,'world.sqlite');let store,gateway,n=0;
 const bind=()=>gateway=createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:identity.seed});
 const act=async row=>{
  const view=await gateway.readView(),choice=view.choices.find(c=>c.row_id===row);assert.ok(choice,row);
  const command={choice_id:choice.choice_id,command_id:'BAL-NATIVE-'+(++n)};
  const result=await gateway.submit(command);assert.equal(result.status,'committed');return {command,result};
 };
 try{
  store=open(path,{...opts,mode:'create'});bind();
  assert.equal(projection(await gateway.readFrame()).natural_balance,8);
  for(let i=0;i<3;i++)await act('TRAIN_BALANCE');
  assert.equal(projection(await gateway.readFrame()).eligible_controlled_ms,0);
  await act('TRAIN_CONTROL');const partial=projection(await gateway.readFrame());
  assert.equal(partial.natural_balance,8);assert.equal(partial.carry_ms,60000);
  // Recovery intervals do not award natural Balance. Five waits also provide
  // a bounded gap for subsequent cooldown-policy review; this is not a policy.
  for(let i=0;i<5;i++)await act('WAIT_MINUTE');
  assert.deepEqual(projection(await gateway.readFrame()),partial);
  const {command,result}=await act('TRAIN_CONTROL');const frame=await gateway.readFrame(),p=projection(frame);
  assert.equal(p.natural_balance,9);assert.equal(p.points_gained,1);assert.equal(p.carry_ms,0);
  assert.equal(p.eligible_controlled_ms,120000);assert.deepEqual(frame.view.own_status,{});
  const bytes=store.read();assert.equal((await gateway.submit(command)).status,'committed');assert.equal(store.read(),bytes);
  store.close();store=open(path,opts);bind();
  assert.deepEqual(await gateway.submit(command),result);assert.equal(store.read(),bytes);
  assert.deepEqual(projection(await gateway.readFrame()),p);assert.equal(store.read(),bytes);
  const altered=frame.receipts.map(r=>({receipt_bytes:JSON.stringify(r)}));
  assert.equal(projectNaturalBalance(frame.view,altered,{...origin,start_ms:origin.start_ms+1}),null);
  assert.equal(projectNaturalBalance(frame.view,altered,null),null);
  assert.equal(projectNaturalBalance(frame.view,altered,{...origin,policy:null}),null);
 }finally{store?.close();rmSync(dir,{recursive:true,force:true});}
});
