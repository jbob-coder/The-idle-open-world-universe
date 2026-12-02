import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from '../tools/world_persistence_reference.mjs';
import {createM1aPlayerSession} from '../tools/m1a_player_session.mjs';
import {planNarrativeActivation,resolveBoundNarrative,validateNarrativeCheckpoint} from './narrative_version_binding.mjs';
import {novelPassage} from './b2_novel.mjs';

const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const bind=(store,narrativeVersionReview=false)=>createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,narrativeVersionReview});
const clone=x=>JSON.parse(JSON.stringify(x));
const read=store=>JSON.parse(store.read());
const activate=store=>{const before=store.read(),next=planNarrativeActivation(JSON.parse(before),null);assert.equal(store.compareAndSwap(before,canonicalWorldJson(next)),true);return next;};
async function act(g,row,id){const v=await g.readView(),c=v.choices.find(x=>x.row_id===row);assert.ok(c,row);const result=await g.submit({choice_id:c.choice_id,command_id:id});assert.equal(result.status,'committed');return result.receipt;}
test('actual gateway commits v2 atomically, preserves v1 prefix, world equivalence, replay and projections',async()=>{
 const store=createAtomicMemoryStore(),legacy=bind(store),twinStore=createAtomicMemoryStore(),twin=bind(twinStore);
 for(const [i,row] of ['TRAIN_BALANCE','TRAIN_BALANCE','TRAIN_BALANCE'].entries()){
  assert.deepEqual(await act(legacy,row,'OLD-'+i),await act(twin,row,'OLD-'+i));
 }
 const before=store.read(),prefix=read(store),oldSession=await createM1aPlayerSession({gateway:legacy,newCommandId:()=> 'OLD-UNUSED',renderPassage:novelPassage}).refresh();
 assert.throws(()=>bind(store,true),/invalid fixture checkpoint/);assert.equal(store.read(),before);
 const plan=activate(store);
 assert.deepEqual(plan.receipts,prefix.receipts);assert.deepEqual(plan.world,prefix.world);
 await assert.rejects(()=>legacy.readView(),/invalid fixture checkpoint/);
 const gateway=bind(store,true);let n=0;const session=createM1aPlayerSession({gateway,newCommandId:()=> 'NEW-'+(++n),renderPassage:s=>resolveBoundNarrative(s).text,clockObjectives:true});let state=await session.refresh();
 assert.deepEqual(state.passages,oldSession.passages);assert.equal(state.view.practice.sessions,3);
 for(const row of ['TRAIN_CONTROL','WAIT_MINUTE','TRAIN_CONTROL','TRAVEL','RESUME','TRAVEL','RESUME','RESUME','LOOK','GREET','TALK']){
  const c=state.view.choices.find(x=>x.id.startsWith(row+'-'));assert.ok(c,row);const bytes=store.read();session.select(c.id);assert.equal(store.read(),bytes);state=await session.continue();assert.equal(state.pending,false);assert.ok(state.view, row+' missing view');
  const receipt=read(store).receipts.at(-1).receipt;assert.equal(receipt.content_version,'m1a-demo-v2');
  const expected=await act(twin,row,'NEW-'+n);assert.deepEqual({...receipt,content_version:'m1a-demo-v1'},expected);assert.deepEqual(read(store).world,read(twinStore).world);
  assert.ok(state.journal);assert.ok(state.map);assert.ok(state.view.practice);
 }
 const bytes=store.read(),root=read(store);validateNarrativeCheckpoint(root);assert.deepEqual(root.receipts.slice(0,prefix.revision),prefix.receipts);
 assert.deepEqual(state.passages.slice(0,oldSession.passages.length),oldSession.passages);assert.equal(state.view.practice.sessions,5);assert.equal(state.map.current,'Building lobby');assert.match(state.passages.at(-1).text,/You ask whether the person has a moment to talk/);
 const last=root.receipts.at(-1),again=await gateway.submit({choice_id:last.choice_id,command_id:last.command_id});assert.equal(again.status,'committed');assert.deepEqual(again.receipt,last.receipt);assert.equal(store.read(),bytes);
 const restored=await createM1aPlayerSession({gateway:bind(store,true),newCommandId:()=> 'REOPEN',renderPassage:s=>resolveBoundNarrative(s).text,clockObjectives:true}).refresh();assert.deepEqual(restored,state);assert.equal(store.read(),bytes);
});
test('failed CAS leaves exact mixed checkpoint intact; pending v2 recovery commits only once',async()=>{
 const inner=createAtomicMemoryStore();let reject=false;const store={read:()=>inner.read(),compareAndSwap:(a,b)=>reject?false:inner.compareAndSwap(a,b)};
 const legacy=bind(store);await act(legacy,'WAIT','OLD');activate(store);const gateway=bind(store,true);let journal=null;
 const pendingStore={read:()=>journal,write:x=>{journal=x===null?null:clone(x)}};
 const session=createM1aPlayerSession({gateway,newCommandId:()=> 'RETRY-V2',pendingStore,renderPassage:s=>resolveBoundNarrative(s).text});
 let m=await session.refresh();const c=m.view.choices.find(x=>x.id.startsWith('WAIT-'));const before=store.read();
 session.select(c.id);reject=true;m=await session.continue();assert.equal(m.pending,true);assert.equal(store.read(),before);assert.equal(journal.pending.command_id,'RETRY-V2');
 reject=false;const restored=createM1aPlayerSession({gateway:bind(store,true),newCommandId:()=>assert.fail('must recover same command'),pendingStore,renderPassage:s=>resolveBoundNarrative(s).text});
 m=await restored.refresh();assert.equal(m.pending,true);assert.equal(store.read(),before);
 m=await restored.refresh();assert.equal(m.pending,false);assert.equal(journal,null);assert.equal(read(store).revision,2);assert.equal(read(store).receipts.at(-1).receipt.content_version,'m1a-demo-v2');
 const after=store.read();await restored.refresh();assert.equal(store.read(),after);assert.equal(m.passages.length,2);
});
test('actual causal audit rejects tampered version, effects and boundary; default reader fails closed',async()=>{
 const store=createAtomicMemoryStore(),legacy=bind(store);await act(legacy,'WAIT','OLD');activate(store);const g=bind(store,true);await act(g,'WAIT','NEW');const root=read(store);
 const corruptions=[
  x=>x.receipts[0].receipt.content_version='m1a-demo-v2',
  x=>x.receipts[1].receipt.content_version='m1a-demo-v1',
  x=>x.narrative_activation_revision=0,
  x=>x.receipts[1].receipt.own_effects=[{kind:'arrival',location_label:'Building lobby'}],
  x=>x.receipts[1].receipt.end_ms++,
  x=>x.receipts[1].receipt.visible_counterparty_response={source_id:'LOBBY-PERSON',text:'Invented.'}
 ];
 for(const change of corruptions){const x=clone(root);change(x);assert.throws(()=>bind({read:()=>canonicalWorldJson(x),compareAndSwap:()=>assert.fail('must not write')},true));}
 assert.throws(()=>bind(store),/invalid fixture checkpoint/);
 const changed=clone(root);changed.narrative_activation_revision=0;changed.receipts[0].receipt.content_version='m1a-demo-v2';
 assert.equal(store.compareAndSwap(store.read(),canonicalWorldJson(changed)),true);await assert.rejects(()=>g.readView(),/invalid narrative review boundary/);
 // Structural validation alone cannot authenticate a coordinated rewrite on a fresh reader.
 // Durable trusted boundary/migration admission remains an explicit integration dependency.
 assert.throws(()=>bind(createAtomicMemoryStore(),true),/review checkpoint must already exist/);
});

test('mixed narrative history preserves reviewed strict stationary validation in all readers',async()=>{
 const {projectB2Exploration}=await import('../tools/b2_chronicle.mjs');
 const {projectB2PracticeHistory}=await import('../tools/b2_practice_history.mjs');
 const {validTrainingReceipt}=await import('../tools/b2_training.mjs');
 const store=createAtomicMemoryStore(),legacy=bind(store);
 for(let i=0;i<3;i++)await act(legacy,'TRAIN_BALANCE','FOUND-'+i);
 activate(store);const gateway=bind(store,true);
 await act(gateway,'TRAIN_BALANCE','V2-BALANCE');await act(gateway,'TRAIN_CONTROL','V2-CONTROL');
 const frame=await gateway.readFrame(),view=frame.view;
 const segment=r=>({text:'Canonical receipt fallback.',content_version:r.content_version,receipt_bytes:JSON.stringify(r)});
 const receipts=frame.receipts,segments=receipts.map(segment);
 const exploration=projectB2Exploration(view,segments);
 assert.equal(exploration.activity.balance_sessions,5);
 assert.equal(exploration.activity.balance_control_sessions,1);
 assert.equal(exploration.activity.control_spacing_remaining_ms,60000);
 const practice=projectB2PracticeHistory(view,segments,exploration);
 assert.equal(practice.total_ms,300000);
 assert.equal(practice.foundation_sessions,3);
 assert.equal(practice.control_sessions,1);
 for(const index of [0,3,4]){
  const receipt=receipts[index],s=segments[index],v2=receipt.content_version==='m1a-demo-v2';
  assert.equal(validTrainingReceipt(receipt),true);
  const passage=resolveBoundNarrative(s);
  assert.equal(passage.variant_id,(v2?'legacy.':'')+(receipt.source_row_id==='TRAIN_CONTROL'?'practice.control.v1':'practice.balance.v1'));
  for(const activity_view of [undefined,{}, {remaining_mm:1000,route_id:'RTE-0001'}]){
   const corrupt={...receipt,activity_view},bad=segment(corrupt),history=segments.map((v,i)=>i===index?bad:v);
   assert.equal(validTrainingReceipt(corrupt),false);
   assert.equal(projectB2Exploration(view,history),null);
   assert.equal(projectB2PracticeHistory(view,history,exploration),null);
   if(activity_view?.remaining_mm===1000){
    const result=resolveBoundNarrative(bad);
    assert.equal(result.variant_id,null);assert.equal(result.text,bad.text);
   }else assert.throws(()=>resolveBoundNarrative(bad),/invalid scoped receipt/);
  }
 }
 for(const content_version of ['m1a-demo-v3','future']){
  const bad=segment({...receipts.at(-1),content_version}),history=[...segments.slice(0,-1),bad];
  assert.equal(projectB2Exploration(view,history),null);
  assert.equal(projectB2PracticeHistory(view,history,exploration),null);
  assert.throws(()=>resolveBoundNarrative(bad),/unsupported/);
 }
});
