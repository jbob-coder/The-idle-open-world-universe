// Actual review gateway mixed-version contact lifecycle. Disposable memory worlds only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from '../tools/world_persistence_reference.mjs';
import {createM1aPlayerSession} from '../tools/m1a_player_session.mjs';
import {stageNpcClockWindows} from '../tools/m1a_npc_clock_windows.mjs';
import {planNarrativeActivation,resolveBoundNarrative,validateNarrativeCheckpoint} from './narrative_version_binding.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const bind=(store,narrativeVersionReview=false)=>createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,narrativeVersionReview});
const root=store=>JSON.parse(store.read());
const clone=x=>JSON.parse(JSON.stringify(x));
const admitted=(v,row)=>v.choices.find(c=>c.row_id===row);
for(const boundary of ['before name','after first message'])test('actual mixed contact lifecycle: boundary '+boundary,async()=>{
 const memory=createAtomicMemoryStore();let fail=false,sequence=0;
 const store={read:()=>memory.read(),compareAndSwap:(a,b)=>!fail&&memory.compareAndSwap(a,b)};
 let g=bind(store),review=false;
 const make=()=>createM1aPlayerSession({gateway:g,newCommandId:()=> 'CONTACT-QA-'+(++sequence),renderPassage:s=>resolveBoundNarrative(s).text});
 let session=make(),state=await session.refresh();
 async function act(row){
  const v=await g.readView(),c=admitted(v,row);assert.ok(c,row);
  const r=await g.submit({choice_id:c.choice_id,command_id:'CONTACT-QA-'+(++sequence)});
  assert.equal(r.status,'committed');assert.equal(r.receipt.content_version,review?'m1a-demo-v2':'m1a-demo-v1');
  state=await session.refresh();return r.receipt;
 }
 async function freeWindow(){
  for(let i=0;i<360;i++){
   const w=root(store).world,next=stageNpcClockWindows({npc:w.npc,cursor:w.npc_clock},{start_ms:w.now_ms,end_ms:w.now_ms+5000});
   if(!next.npc.allocations.some(x=>x.start_ms<w.now_ms+5000&&w.now_ms<x.end_ms))return;
   await act('WAIT');
  }
  assert.fail('fixture did not provide free window');
 }
 let prefix,oldPassages;
 async function activate(){
  const bytes=store.read();prefix=root(store);oldPassages=state.passages;
  const next=planNarrativeActivation(prefix,null);
  assert.equal(store.compareAndSwap(bytes,canonicalWorldJson(next)),true);
  await assert.rejects(()=>g.readView(),/invalid fixture checkpoint/);
  review=true;g=bind(store,true);session=make();state=await session.refresh();
  assert.deepEqual(state.passages,oldPassages);assert.deepEqual(root(store).receipts,prefix.receipts);
 }
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','LOOK','GREET'])await act(row);
 await freeWindow();assert.equal((await act('TALK')).outcome,'completed');
 assert.deepEqual(state.contacts,[]);assert.equal(state.whisper.active,false);
 assert.doesNotMatch(JSON.stringify(state),/Mara|FIX-W|earned_minor|npc_clock/);
 if(boundary==='before name')await activate();
 await freeWindow();assert.equal((await act('ASK_NAME')).outcome,'completed');
 assert.deepEqual(state.contacts,[]);assert.equal(state.whisper.active,false);
 await freeWindow();const grant=await act('ASK_CONTACT');assert.equal(grant.outcome,'completed');
 assert.deepEqual(state.contacts,[{id:'LOBBY-PERSON',name:'Mara',status:'permission_granted'}]);
 assert.equal(state.whisper.choices.length,2);assert.deepEqual(state.whisper.history,[]);
 const first=state.whisper.choices[0],second=state.whisper.choices[1];
 state=await session.send(first.id);assert.equal(state.pending,false);assert.equal(state.whisper.history.length,1);
 const firstReceipt=root(store).receipts.at(-1).receipt;
 assert.equal(firstReceipt.content_version,review?'m1a-demo-v2':'m1a-demo-v1');assert.equal(firstReceipt.visible_counterparty_response,null);
 if(boundary==='after first message')await activate();
 assert.equal(state.whisper.history.length,1);assert.equal(state.whisper.active,true);assert.equal(state.whisper.choices.length,1);
 const current=state.whisper.choices[0];assert.equal(current.label,second.label);
 const before=store.read();fail=true;state=await session.send(current.id);
 assert.equal(state.pending,true);assert.equal(store.read(),before);assert.equal(state.whisper.history.length,1);
 fail=false;state=await session.refresh();assert.equal(state.pending,false);assert.equal(state.whisper.history.length,2);
 assert.equal(state.whisper.choices.length,0);assert.equal(state.view.activity.messages_sent,2);
 assert.ok(state.whisper.history.every(x=>x.status==='sent_no_delivery_record'));
 const sent=root(store).receipts.at(-1).receipt,sentBytes=store.read();assert.equal(sent.content_version,'m1a-demo-v2');assert.equal(sent.visible_counterparty_response,null);
 assert.deepEqual((await g.submit({choice_id:sent.source_choice_id,command_id:sent.command_id})).receipt,sent);
 assert.equal(store.read(),sentBytes);
 assert.deepEqual(await g.submit({choice_id:sent.source_row_id+'-'+root(store).revision,command_id:'DUPLICATE'}),{status:'rejected'});assert.equal(store.read(),sentBytes);
 g=bind(store,true);session=make();assert.deepEqual(await session.refresh(),state);assert.equal(store.read(),sentBytes);
 await act('RETURN');assert.ok(!admitted(await g.readView(),'END_CONTACT'));
 await act('RESUME');await act('RESUME');
 const withdrawal=await act('END_CONTACT');assert.equal(withdrawal.content_version,'m1a-demo-v2');assert.equal(withdrawal.visible_counterparty_response,null);
 assert.deepEqual(state.contacts,[]);assert.equal(state.whisper.active,false);assert.equal(state.whisper.history.length,2);assert.deepEqual(state.whisper.choices,[]);
 const final=root(store),bytes=store.read();validateNarrativeCheckpoint(final);
 assert.deepEqual(final.receipts.slice(0,prefix.revision),prefix.receipts);
 assert.deepEqual(state.passages.slice(0,oldPassages.length),oldPassages);
 assert.deepEqual(await g.submit({choice_id:'MSG_HELLO-'+final.revision,command_id:'AFTER-WITHDRAWAL'}),{status:'rejected'});
 assert.deepEqual((await g.submit({choice_id:grant.source_choice_id,command_id:grant.command_id})).receipt,grant);
 assert.equal(store.read(),bytes);
 g=bind(store,true);session=make();assert.deepEqual(await session.refresh(),state);
 assert.doesNotMatch(JSON.stringify(state),/FIX-W|earned_minor|npc_clock|recipient_id/);
 const corrupted=clone(final);corrupted.receipts.find(x=>x.receipt.source_row_id==='ASK_CONTACT').receipt.visible_counterparty_response.text='Unverified contact detail.';
 assert.throws(()=>bind({read:()=>canonicalWorldJson(corrupted),compareAndSwap:()=>assert.fail('must not write')},true));
 assert.equal(store.read(),bytes);
});
