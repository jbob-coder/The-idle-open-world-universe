import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from '../tools/world_persistence_reference.mjs';
import {createM1aPlayerSession} from '../tools/m1a_player_session.mjs';
import {resolveNovelPassage} from './b2_novel.mjs';
import {previewLobbyScene} from './b2_lobby_scene_candidate.mjs';
import {previewStationaryScene,previewCommunicationScene} from './b2_stationary_scene_candidate.mjs';
import {previewConsolidatedNarrative,CONSOLIDATED_PREVIEW_VERSION} from './narrative_version_binding.mjs';
import {receiptVersionAt,validateNarrativeCheckpoint,planNarrativeActivation,resolveBoundNarrative,NEXT_RECEIPT_VERSION,NEXT_ROOT_FORMAT,LEGACY_RECEIPT_VERSION} from './narrative_version_binding.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const clone=x=>JSON.parse(JSON.stringify(x));
const bind=store=>createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED});
function setup(){const store=createAtomicMemoryStore(),gateway=bind(store);return {store,gateway};}
async function act(gateway,row,id){const v=await gateway.readView(),c=v.choices.find(x=>x.row_id===row);assert.ok(c,row);const r=await gateway.submit({choice_id:c.choice_id,command_id:id});assert.equal(r.status,'committed');return r.receipt;}
const segment=r=>({text:'Canonical receipt text',content_version:r.content_version,receipt_bytes:JSON.stringify(r)});
test('activation is prospective, nonmutating, single-boundary and refuses pending journals',async()=>{
 const {store,gateway}=setup();
 await act(gateway,'WAIT','WAIT-OLD');const bytes=store.read(),root=JSON.parse(bytes);
 assert.deepEqual(validateNarrativeCheckpoint(root),{activation_revision:null,next_version:LEGACY_RECEIPT_VERSION});
 for(const pending of [{pending:{}},undefined,false])assert.throws(()=>planNarrativeActivation(root,pending),/recover pending/);
 const proposed=planNarrativeActivation(root,null);
 assert.equal(proposed.format,NEXT_ROOT_FORMAT);assert.equal(proposed.narrative_activation_revision,1);
 assert.deepEqual(proposed.receipts,root.receipts);assert.deepEqual(proposed.world,root.world);assert.equal(store.read(),bytes);
 assert.equal(receiptVersionAt(1,0),LEGACY_RECEIPT_VERSION);assert.equal(receiptVersionAt(1,1),NEXT_RECEIPT_VERSION);
 assert.throws(()=>planNarrativeActivation(proposed,null),/already established/);
 assert.throws(()=>receiptVersionAt(-1,0),/invalid/);
 assert.throws(()=>bind({read:()=>canonicalWorldJson(proposed),compareAndSwap:()=>assert.fail('old reader must not write')}),/invalid fixture checkpoint/);
});
test('actual v1 gateway history plus proposed v2 suffix preserves all previous prose and selects by receipt version',async()=>{
 const {store,gateway}=setup();let id=0;
 const captured=new Map(),session=createM1aPlayerSession({gateway,newCommandId:()=> 'BIND-'+(++id),renderPassage:s=>{captured.set(s.key,s);return resolveNovelPassage(s).text;}});
 let m=await session.refresh();
 const go=async row=>{const choice=m.view.choices.find(x=>x.id.startsWith(row+'-'));assert.ok(choice,row);const bytes=store.read();session.select(choice.id);assert.equal(store.read(),bytes);m=await session.continue();};
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','LOOK'])await go(row);
 const oldRoot=JSON.parse(store.read()),oldSegments=[...captured.values()];
 const activated=planNarrativeActivation(oldRoot,null);
 await go('GREET');await go('TALK');await go('WAIT');
 const actualRoot=JSON.parse(store.read()),actualSegments=[...captured.values()];
 // Test oracle only: actual gateway still writes v1. Simulate the future
 // atomic writer tagging only the new suffix, without touching domain facts.
 const proposed={...clone(actualRoot),format:activated.format,narrative_activation_revision:activated.narrative_activation_revision};
 for(const item of proposed.receipts.slice(oldRoot.revision))item.receipt.content_version=NEXT_RECEIPT_VERSION;
 assert.deepEqual(validateNarrativeCheckpoint(proposed),{activation_revision:oldRoot.revision,next_version:NEXT_RECEIPT_VERSION});
 assert.deepEqual(proposed.receipts.slice(0,oldRoot.revision),oldRoot.receipts);
 assert.deepEqual(proposed.world,actualRoot.world);
 for(const s of oldSegments)assert.deepEqual(resolveBoundNarrative(s),resolveNovelPassage(s));
 const suffix=actualSegments.slice(oldSegments.length);
 for(const s of actualSegments){const expected=previewLobbyScene(s);const combined=previewConsolidatedNarrative(s);assert.equal(combined?.variant_id??null,expected?.variant_id??null);if(expected)assert.equal(combined.text,expected.text);}
 const versioned=suffix.map((s,i)=>({...s,content_version:NEXT_RECEIPT_VERSION,receipt_bytes:JSON.stringify(proposed.receipts[oldRoot.revision+i].receipt)}));
 for(let i=0;i<versioned.length;i++){
  const p=resolveBoundNarrative(versioned[i]),scene=previewLobbyScene(suffix[i]);
  assert.equal(p.version,'b2-novel-v2');
  assert.equal(p.text,scene?.text??resolveNovelPassage(suffix[i]).text);
  assert.deepEqual(resolveBoundNarrative(clone(versioned[i])),p);
 }
 assert.match(resolveBoundNarrative(versioned[0]).variant_id,/^lobby\.greet\./);
 assert.match(resolveBoundNarrative(versioned[1]).variant_id,/^lobby\.talk\./);
 assert.match(resolveBoundNarrative(versioned[2]).variant_id,/^legacy\.wait\./);
 // Reopen original, non-migrated authoritative checkpoint.
 const reopened=await createM1aPlayerSession({gateway:bind(store),newCommandId:()=> 'REOPEN',renderPassage:s=>resolveBoundNarrative(s).text}).refresh();
 assert.deepEqual(reopened.passages,m.passages);
 assert.deepEqual(JSON.parse(store.read()),actualRoot);
});
test('version-chain and segment mismatch, reorder, downgrade, scope and future versions fail closed',async()=>{
 const {store,gateway}=setup();await act(gateway,'WAIT','OLD');
 const root=JSON.parse(store.read()),plan=planNarrativeActivation(root,null);
 await act(gateway,'WAIT','NEW');const v2={...JSON.parse(store.read()),format:plan.format,narrative_activation_revision:1};
 v2.receipts[1].receipt.content_version=NEXT_RECEIPT_VERSION;validateNarrativeCheckpoint(v2);
 const mutations=[
  x=>x.receipts[0].receipt.content_version=NEXT_RECEIPT_VERSION,
  x=>x.receipts[1].receipt.content_version=LEGACY_RECEIPT_VERSION,
  x=>x.receipts[1].receipt.content_version='future',
  x=>x.narrative_activation_revision=3,
  x=>x.narrative_activation_revision=0,
  x=>x.receipts[1].receipt.epoch_id='OTHER',
  x=>x.receipts[1].receipt.actor_id='OTHER',
  x=>x.receipts[1].receipt.start_ms++,
  x=>x.receipts.reverse(),
  x=>x.receipts[1].command_id='OTHER',
  x=>x.world.now_ms++,
  x=>delete x.narrative_activation_revision
 ];
 for(const mutate of mutations){const x=clone(v2);mutate(x);assert.throws(()=>validateNarrativeCheckpoint(x));}
 const r=v2.receipts[1].receipt;
 assert.throws(()=>resolveBoundNarrative({...segment(r),content_version:LEGACY_RECEIPT_VERSION}),/divergent/);
 assert.throws(()=>resolveBoundNarrative(segment({...r,content_version:'future'})),/unsupported/);
 assert.throws(()=>resolveBoundNarrative(segment({...r,actor_id:'OTHER'})),/unsupported/);
 assert.throws(()=>resolveBoundNarrative(segment({...r,source_choice_id:'WAIT-999'})),/scope or order/);
 assert.throws(()=>resolveBoundNarrative(segment({...r,end_ms:r.start_ms})),/binding/);
 const unknown=segment({...r,source_row_id:'FUTURE_ROW',source_choice_id:'FUTURE_ROW-1'});
 const fallback=resolveBoundNarrative(unknown);assert.equal(fallback.version,null);assert.equal(fallback.variant_id,null);assert.equal(fallback.text,unknown.text);
});

test('consolidated editorial preview covers all 34 existing identities without changing bound v1/v2 rendering',()=>{
 const seen=new Set(),reply={
  GREET:['Hello.','Not right now, please.'],GREET_AGAIN:['Hello again.','Hello again. Not right now, please.'],
  TALK:['I have a moment. Good to see you.','I cannot talk right now.'],
  ASK_NAME:['My name is Mara.','I would rather not share my name right now.'],
  ASK_CONTACT:['You can contact me through Whisper.','I would rather not exchange contacts right now.']
 };
 const make=(row,rev,outcome='completed',response=null)=>({
  receipt_id:'RCPT-EDITOR-'+rev,command_id:'EDITOR-'+rev,world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P',
  source_choice_id:row+'-'+(rev-1),source_row_id:row,start_ms:1000,end_ms:['TRAIN_BALANCE','TRAIN_CONTROL','WAIT_MINUTE'].includes(row)?61000:6000,
  outcome,visible_event_ids:['FIX-PLAYER-'+rev],observed_facts:[],own_effects:[],
  visible_counterparty_response:response===null?null:{source_id:'LOBBY-PERSON',text:response},activity_view:null,
  resulting_public_head:{actor_visible_revision:rev},content_version:LEGACY_RECEIPT_VERSION
 });
 const look=make('LOOK',1);look.observed_facts=[{fact_id:'FIX-LOOK-1',source_id:'FIX-PLAYER-1',as_of_ms:6000,text:'Someone else is present in the shared lobby.',certainty:'observed'}];
 const records=[look];
 for(const [row,[yes,no]] of Object.entries(reply))records.push(make(row,1,'completed',yes),make(row,1,'refused',no),make(row,1,'failed_actual'));
 for(const row of ['TRAIN_BALANCE','TRAIN_CONTROL','WAIT_MINUTE','MSG_THANKS','MSG_HELLO','END_CONTACT'])for(let rev=1;rev<=3;rev++)records.push(make(row,rev));
 for(const r of records){
  const s={...segment(r),evidence_ids:[...r.visible_event_ids]},before=JSON.stringify(s);
  const actual=previewConsolidatedNarrative(s),expected=previewLobbyScene(s)??previewStationaryScene(s)??previewCommunicationScene(s);
  assert.ok(actual,r.source_row_id);assert.ok(expected);
  assert.equal(actual.version,CONSOLIDATED_PREVIEW_VERSION);assert.equal(actual.catalog_version,expected.version);
  assert.equal(actual.variant_id,expected.variant_id);assert.equal(actual.text,expected.text);
  assert.equal(actual.source_receipt_id,r.receipt_id);assert.deepEqual(actual.evidence_ids,r.visible_event_ids);
  assert.ok(!seen.has(actual.variant_id));seen.add(actual.variant_id);
  assert.deepEqual(previewConsolidatedNarrative(clone(s)),actual);assert.ok(Object.isFrozen(actual)&&Object.isFrozen(actual.evidence_ids));
  assert.deepEqual(resolveBoundNarrative(s),resolveNovelPassage(s));
  const v2=segment({...r,content_version:NEXT_RECEIPT_VERSION});
  assert.equal(previewConsolidatedNarrative(v2),null);
  const oldV2=resolveBoundNarrative(v2),lobby=previewLobbyScene(s);
  assert.equal(oldV2.text,lobby?.text??resolveNovelPassage(s).text);
  assert.equal(oldV2.variant_id,lobby?.variant_id??('legacy.'+resolveNovelPassage(s).variant_id));
  assert.equal(JSON.stringify(s),before);
  assert.equal(previewConsolidatedNarrative({...s,evidence_ids:['OTHER']}),null);
  assert.equal(previewConsolidatedNarrative(segment({...r,receipt_id:'RCPT-OTHER'})),null);
  assert.equal(previewConsolidatedNarrative(segment({...r,visible_event_ids:['OTHER']})),null);
 }
 assert.equal(seen.size,34);
 assert.equal(previewConsolidatedNarrative(segment(make('WAIT',1))),null);
 assert.equal(previewConsolidatedNarrative(segment({...make('WAIT',1),content_version:'future'})),null);
 assert.equal(previewConsolidatedNarrative(null),null);
});
