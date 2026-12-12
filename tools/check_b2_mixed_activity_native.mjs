// Regression for the combined #231/#232/#233 playtest, using disposable SQLite worlds.
// No real saves, no production attribute changes, no device claims.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openDurableWorldStore} from './durable_world_store.mjs';
import {openSegmentedWorldStore} from './world_journal_segments.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {novelPassage,resolveNovelPassage} from '../mobile/b2_novel.mjs';
import {projectB2Exploration} from './b2_chronicle.mjs';
import {projectB2PracticeHistory} from './b2_practice_history.mjs';
import {controlSpacingRemaining} from './b2_training.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const identity={world_id:'M1A-FIX',seed:NPC_CLOCK_FIXTURE_SEED};
const opts={identity,recordFormat:'m1a-demo-gateway-v1',segmentSize:2};

for(const [name,open] of [['durable',openDurableWorldStore],['segmented',openSegmentedWorldStore]])test(name+' mixed practice and measured travel survive partial and final reopen',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'godseed-mixed-activity-')),path=join(dir,'world.sqlite');
 let store,gateway,session,n=0;
 const bind=()=>{
  gateway=createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:identity.seed});
  session=createM1aPlayerSession({gateway,newCommandId:()=> 'MIX-'+(++n),renderPassage:novelPassage});
 };
 const reopen=async expected=>{
  const bytes=store.read();store.close();store=open(path,opts);bind();
  const state=await session.refresh();assert.equal(store.read(),bytes);
  assert.deepEqual(state.view.activity,expected.view.activity);assert.deepEqual(state.view.practice,expected.view.practice);
  assert.deepEqual(state.map,expected.map);assert.deepEqual(state.journal,expected.journal);
  assert.deepEqual(state.passages,expected.passages);return state;
 };
 const act=async row=>{
  const before=session.state(),bytes=store.read();
  const choice=before.view.choices.find(c=>c.id.startsWith(row+'-'));assert.ok(choice,row+' not admitted');
  session.select(choice.id);
  assert.equal(store.read(),bytes);assert.deepEqual(session.state().view.activity,before.view.activity);assert.deepEqual(session.state().view.practice,before.view.practice);
  return session.continue();
 };
 try{
  store=open(path,{...opts,mode:'create'});bind();
  let state=await session.refresh();assert.equal(state.view.activity.walked_mm,0);assert.equal(state.view.activity.balance_sessions,0);
  state=await act('TRAIN_BALANCE');assert.equal(state.view.activity.balance_practice_ms,60000);assert.equal(state.view.activity.walked_mm,0);
  state=await act('TRAVEL');assert.equal(state.view.activity.walked_mm,3000);assert.equal(state.map.current,'In transit');
  assert.ok(!state.view.choices.some(c=>c.id.startsWith('TRAIN_BALANCE-')));
  state=await act('WAIT');assert.equal(state.view.activity.walked_mm,3000);assert.equal(state.view.activity.wait_ms,5000);
  state=await reopen(state);state=await act('RESUME');
  assert.equal(state.view.activity.walked_mm,6000);assert.equal(state.map.current,'Upper-floor landing');
  state=await act('RETURN');state=await act('RESUME');
  assert.equal(state.map.current,'Apartment B2');assert.equal(state.view.activity.walked_mm,12000);
  state=await act('TRAIN_BALANCE');
  assert.deepEqual(state.view.activity,{actions:7,elapsed_ms:137000,movement_ms:12000,walked_mm:12000,wait_ms:5000,other_ms:120000,rest_ms:0,work_elapsed_ms:0,arrivals:2,observations:0,accepted_conversations:0,messages_sent:0,balance_practice_ms:120000,balance_sessions:2,balance_foundation_sessions:2,balance_control_sessions:0,control_spacing_remaining_ms:0});
  assert.deepEqual(state.view.ownStatus,{});
  assert.equal(state.map.locations.length,2);assert.equal(state.map.routes.length,1);
  const frame=await gateway.readFrame(),last=frame.receipts.at(-1),bytes=store.read();
  assert.equal(last.source_row_id,'TRAIN_BALANCE');assert.equal(frame.receipts.length,7);
  assert.equal((await gateway.submit({choice_id:last.source_choice_id,command_id:last.command_id})).status,'committed');
  assert.equal(store.read(),bytes);state=await reopen(state);
  assert.equal(state.view.activity.balance_sessions,2);assert.equal(state.view.activity.walked_mm,12000);
  assert.equal(state.view.practice.total_ms,120000);assert.equal(state.view.practice.sessions,2);
  assert.ok(!state.view.choices.some(c=>c.id.startsWith('TRAIN_CONTROL-')));
  state=await act('TRAIN_BALANCE');assert.equal(state.view.activity.balance_foundation_sessions,3);
  assert.ok(state.view.choices.some(c=>c.id.startsWith('TRAIN_CONTROL-')));
  state=await reopen(state);
  state=await act('TRAIN_CONTROL');assert.equal(state.view.activity.balance_control_sessions,1);assert.equal(state.view.activity.control_spacing_remaining_ms,60000);
  state=await act('TRAIN_BALANCE');assert.equal(state.view.activity.balance_foundation_sessions,3);
  assert.deepEqual(state.view.activity,{actions:10,elapsed_ms:317000,movement_ms:12000,walked_mm:12000,wait_ms:5000,other_ms:300000,rest_ms:0,work_elapsed_ms:0,arrivals:2,observations:0,accepted_conversations:0,messages_sent:0,balance_practice_ms:300000,balance_sessions:5,balance_foundation_sessions:3,balance_control_sessions:1,control_spacing_remaining_ms:0});
  assert.equal(state.view.practice.total_ms,300000);assert.equal(state.view.practice.sessions,5);assert.equal(state.view.practice.control_sessions,1);assert.equal(state.view.practice.foundation_sessions,3);
  state=await reopen(state);assert.equal(state.view.activity.balance_control_sessions,1);
  const practice=state.view.practice;
  state=await act('WAIT_MINUTE');
  assert.equal(state.view.activity.wait_ms,65000);assert.equal(state.view.activity.elapsed_ms,377000);
  assert.equal(state.view.activity.actions,11);assert.equal(state.view.activity.walked_mm,12000);
  assert.equal(state.view.activity.other_ms,300000);assert.equal(state.view.practice.total_ms,practice.total_ms);
  assert.equal(state.view.practice.sessions,practice.sessions);
  assert.match(state.passages.at(-1).text,/full minute/);
  state=await reopen(state);assert.equal(state.view.activity.wait_ms,65000);
  assert.deepEqual(state.view.ownStatus,{});
  assert.doesNotMatch(JSON.stringify(state.view.activity),/FIX-W|receipt_bytes|earned_minor|npc_clock/);
 }finally{store?.close();rmSync(dir,{recursive:true,force:true});}
});

for(const [name,open] of [['durable',openDurableWorldStore],['segmented',openSegmentedWorldStore]])test(name+' training projections reject contradictory receipts while preserving cooldown and replay',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'godseed-training-contract-')),path=join(dir,'world.sqlite');
 let store,gateway,session,n=0;
 const bind=()=>{
  gateway=createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:identity.seed});
  session=createM1aPlayerSession({gateway,newCommandId:()=> 'CONTRACT-'+(++n),renderPassage:novelPassage});
 };
 const act=async row=>{
  const before=store.read(),state=session.state(),choice=state.view.choices.find(c=>c.id.startsWith(row+'-'));
  assert.ok(choice,row);session.select(choice.id);assert.equal(store.read(),before);
  return session.continue();
 };
 const reopen=async expected=>{
  const before=store.read();store.close();store=open(path,opts);bind();
  const state=await session.refresh();assert.equal(store.read(),before);
  assert.deepEqual(state.view.activity,expected.view.activity);assert.deepEqual(state.view.practice,expected.view.practice);
  assert.deepEqual(state.passages,expected.passages);assert.deepEqual(state.view.ownStatus,{});
  return state;
 };
 try{
  store=open(path,{...opts,mode:'create'});bind();await session.refresh();
  for(let i=0;i<3;i++)await act('TRAIN_BALANCE');
  let state=await act('TRAIN_CONTROL');
  const frame=await gateway.readFrame(),bytes=store.read(),last=frame.receipts.at(-1);
  const segments=frame.receipts.map(r=>({receipt_bytes:JSON.stringify(r),text:'Canonical fallback.'}));
  const exploration=projectB2Exploration(frame.view,segments);
  assert.equal(exploration.activity.control_spacing_remaining_ms,60000);
  assert.equal(controlSpacingRemaining(last.end_ms,last.end_ms+59999),1);
  assert.equal(controlSpacingRemaining(last.end_ms,last.end_ms+60000),0);
  for(const index of [0,3])for(const activity_view of [undefined,{}, {kind:'transit',remaining_mm:1000}]){
   // Corrupt only detached presentation input, never the stored world.
   const bad=segments.map(s=>({...s}));
   bad[index].receipt_bytes=JSON.stringify({...frame.receipts[index],activity_view});
   assert.equal(projectB2Exploration(frame.view,bad),null);
   assert.equal(projectB2PracticeHistory(frame.view,bad,exploration),null);
   assert.equal(resolveNovelPassage(bad[index]).variant_id,null);
   assert.equal(resolveNovelPassage(bad[index]).text,bad[index].text);
   assert.equal(store.read(),bytes);
  }
  assert.deepEqual((await gateway.submit({choice_id:last.source_choice_id,command_id:last.command_id})).receipt,last);
  assert.equal(store.read(),bytes);
  assert.deepEqual(await gateway.submit({choice_id:'TRAIN_CONTROL-'+state.view.revision,command_id:'TOO-SOON'}),{status:'rejected'});
  assert.equal(store.read(),bytes);state=await reopen(state);
  assert.equal(state.view.activity.control_spacing_remaining_ms,60000);
  assert.ok(!state.view.choices.some(c=>c.id.startsWith('TRAIN_CONTROL-')));
  state=await act('WAIT_MINUTE');assert.equal(state.view.activity.control_spacing_remaining_ms,0);
  assert.ok(state.view.choices.some(c=>c.id.startsWith('TRAIN_CONTROL-')));
  state=await act('TRAIN_CONTROL');assert.equal(state.view.activity.balance_control_sessions,2);
  assert.equal(state.view.activity.control_spacing_remaining_ms,60000);await reopen(state);
 }finally{store?.close();rmSync(dir,{recursive:true,force:true});}
});
