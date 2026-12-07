import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from '../tools/world_persistence_reference.mjs';
import {createM1aPlayerSession} from '../tools/m1a_player_session.mjs';
import {resolveNovelPassage} from './b2_novel.mjs';
import {previewLobbyScene} from './b2_lobby_scene_candidate.mjs';
import {previewStationaryScene,previewCommunicationScene,previewMovementScene} from './b2_stationary_scene_candidate.mjs';
import {previewConsolidatedNarrative,CONSOLIDATED_PREVIEW_VERSION,resolveProspectiveNarrative,PROPOSED_RECEIPT_VERSION,PROPOSED_PROSE_VERSION} from './narrative_version_binding.mjs';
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
 for(const s of actualSegments){const expected=previewLobbyScene(s)??previewMovementScene(s);const combined=previewConsolidatedNarrative(s);assert.equal(combined?.variant_id??null,expected?.variant_id??null);if(expected)assert.equal(combined.text,expected.text);}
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

test('consolidated editorial preview covers all 49 existing identities without changing bound v1/v2 rendering',()=>{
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
 for(let rev=1;rev<=3;rev++){
  records.push(make('WAIT',rev));
  const move={...make('TRAVEL',rev,'interrupted'),end_ms:4000,own_effects:[{kind:'travel_progress',traversed_mm:3000,remaining_mm:3000}],activity_view:{remaining_mm:3000}};
  records.push(move);
  for(const location_label of ['Apartment B2','Upper-floor landing','Building lobby'])records.push({...make('RESUME',rev),end_ms:4000,own_effects:[{kind:'arrival',location_label}]});
 }
 for(const r of records){
  const s={...segment(r),evidence_ids:[...r.visible_event_ids]},before=JSON.stringify(s);
  const actual=previewConsolidatedNarrative(s),expected=previewLobbyScene(s)??previewStationaryScene(s)??previewCommunicationScene(s)??previewMovementScene(s);
  assert.ok(actual,r.source_row_id);assert.ok(expected);
  if(actual.variant_id.startsWith('movement.'))assert.doesNotMatch(actual.text,/another stretch|a little longer|own starting space/i);
  assert.equal(actual.version,CONSOLIDATED_PREVIEW_VERSION);assert.equal(actual.catalog_version,expected.version);
  assert.equal(actual.variant_id,expected.variant_id);assert.equal(actual.text,expected.text);
  assert.equal(actual.source_receipt_id,r.receipt_id);assert.deepEqual(actual.evidence_ids,r.visible_event_ids);
  assert.ok(!seen.has(actual.variant_id));seen.add(actual.variant_id);
  assert.deepEqual(previewConsolidatedNarrative(clone(s)),actual);assert.ok(Object.isFrozen(actual)&&Object.isFrozen(actual.evidence_ids));
  assert.deepEqual(resolveBoundNarrative(s),resolveNovelPassage(s));
  assert.deepEqual(resolveProspectiveNarrative(s),resolveBoundNarrative(s));
  const v3={...s,content_version:PROPOSED_RECEIPT_VERSION,receipt_bytes:JSON.stringify({...r,content_version:PROPOSED_RECEIPT_VERSION})};
  const v3Before=JSON.stringify(v3),next=resolveProspectiveNarrative(v3);
  assert.equal(next.version,PROPOSED_PROSE_VERSION);assert.equal(next.text,actual.text);assert.equal(next.variant_id,actual.variant_id);
  assert.deepEqual(next.facts,actual.facts);assert.equal(next.reply_source_id,actual.reply_source_id);
  assert.deepEqual(resolveProspectiveNarrative(clone(v3)),next);assert.equal(JSON.stringify(v3),v3Before);
  assert.throws(()=>resolveBoundNarrative(v3),/unsupported/);
  assert.throws(()=>resolveProspectiveNarrative({...v3,content_version:LEGACY_RECEIPT_VERSION}),/divergent/);
  assert.throws(()=>resolveProspectiveNarrative({...v3,evidence_ids:['OTHER']}),/evidence/);
  for(const patch of [{receipt_id:'RCPT-OTHER'},{actor_id:'OTHER'},{source_choice_id:r.source_row_id+'-99'},{end_ms:r.start_ms},{visible_event_ids:['OTHER']}]){
   assert.throws(()=>resolveProspectiveNarrative(segment({...r,...patch,content_version:PROPOSED_RECEIPT_VERSION})));
  }
  const v2=segment({...r,content_version:NEXT_RECEIPT_VERSION});
  assert.equal(previewConsolidatedNarrative(v2),null);
  const oldV2=resolveBoundNarrative(v2),lobby=previewLobbyScene(s);
  assert.deepEqual(resolveProspectiveNarrative(v2),oldV2);
  assert.equal(oldV2.text,lobby?.text??resolveNovelPassage(s).text);
  assert.equal(oldV2.variant_id,lobby?.variant_id??('legacy.'+resolveNovelPassage(s).variant_id));
  assert.equal(JSON.stringify(s),before);
  assert.equal(previewConsolidatedNarrative({...s,evidence_ids:['OTHER']}),null);
  assert.equal(previewConsolidatedNarrative(segment({...r,receipt_id:'RCPT-OTHER'})),null);
  assert.equal(previewConsolidatedNarrative(segment({...r,visible_event_ids:['OTHER']})),null);
 }
 assert.equal(seen.size,49);
 assert.equal(previewConsolidatedNarrative(segment(make('FUTURE',1))),null);
 assert.equal(previewConsolidatedNarrative(segment({...make('WAIT',1),content_version:'future'})),null);
 assert.equal(previewConsolidatedNarrative(null),null);
 const wait=segment(make('WAIT',1)),v3wait=segment({...make('WAIT',1),content_version:PROPOSED_RECEIPT_VERSION});
 assert.equal(resolveProspectiveNarrative(v3wait).variant_id,'movement.wait.0');assert.equal(resolveProspectiveNarrative(v3wait).text,previewMovementScene(wait).text);
 const unknown=segment({...make('FUTURE',1),content_version:PROPOSED_RECEIPT_VERSION});assert.equal(resolveProspectiveNarrative(unknown).variant_id,null);assert.equal(resolveProspectiveNarrative(unknown).text,unknown.text);
});

test('actual migrated V4 SQLite host preserves v1 story and consolidated editorial selections through SQL recovery and reopen',async()=>{
 const {DatabaseSync}=await import('node:sqlite');
 const {mkdtempSync,rmSync}=await import('node:fs');
 const {tmpdir}=await import('node:os');
 const {join}=await import('node:path');
 const {createHash}=await import('node:crypto');
 const {openPreviewStore}=await import('./preview_store.mjs');
 const {migratePreviewProfileCandidate}=await import('./atomic_profile_migration_candidate.mjs');
 const {openMigratedGameplayCandidate}=await import('./migrated_gameplay_candidate.mjs');
 const digest=b=>createHash('sha256').update(b).digest('hex');
 const wrap=d=>({exec:s=>d.exec(s),get:(s,...p)=>d.prepare(s).get(...p),run:(s,...p)=>d.prepare(s).run(...p),inTransaction:()=>d.isTransaction,close:()=>d.close()});
 const dir=mkdtempSync(join(tmpdir(),'gs-narrative-v4-')),path=join(dir,'world.db');
 const profile={version:1,name:'Narrative fixture',age:18,alias:null,background:'family',custom:null,allocation:{'0:0':6},alignment:'Undefined'};
 const worldMode='clock',opts={worldMode,digest,fixture,routeCatalog,assertExclusive:()=>true};
 let old,db,host,seq=0,owner=0;
 const previews=new Map(),rendered=new Map(),prospective=new Map();
 const renderPassage=s=>{
  const p=previewConsolidatedNarrative(s);
  if(p)previews.set(s.key,p);
  const r=JSON.parse(s.receipt_bytes);
  const projected=resolveProspectiveNarrative({...s,content_version:PROPOSED_RECEIPT_VERSION,receipt_bytes:JSON.stringify({...r,content_version:PROPOSED_RECEIPT_VERSION})});
  prospective.set(s.key,projected);
  if(p){assert.equal(projected.variant_id,p.variant_id);assert.equal(projected.text,p.text);}
  const old=resolveBoundNarrative(s);rendered.set(s.key,old);return old.text;
 };
 const rows=()=>({record:db.prepare('SELECT * FROM preview_record').get(),profile:db.prepare('SELECT * FROM preview_profile').get(),manifest:db.prepare('SELECT * FROM preview_manifest').get(),journal:db.prepare('SELECT * FROM preview_pending_v3').get()});
 const open=()=>openMigratedGameplayCandidate(wrap(db),{...opts,owner:'NARR-HOST-'+(++owner),newCommandId:()=> 'NARR-V4-'+(++seq),renderPassage});
 try{
  old=openPreviewStore(wrap(new DatabaseSync(path)),{mode:'create',digest,profile,worldMode});
  const legacy=bind(old);
  const legacyReceipt=await act(legacy,'WAIT','NARR-LEGACY');
  const oldBytes=old.read(),oldStory=await createM1aPlayerSession({gateway:legacy,newCommandId:()=> 'UNUSED',renderPassage:s=>resolveNovelPassage(s).text}).refresh();
  db=new DatabaseSync(path);
  const migration=await migratePreviewProfileCandidate(wrap(db),{...opts,store:old,gateway:legacy,journal:{readRaw:()=>null,compareAndClear:()=>false}});
  assert.equal(migration.status,'migrated');
  host=open();let m=await host.refresh();
  assert.equal(db.prepare('PRAGMA user_version').get().user_version,4);
  assert.deepEqual(m.passages,oldStory.passages);
  const start=rows();assert.equal(start.record.bytes,oldBytes);
  const root=JSON.parse(start.record.bytes);
  const proposal=planNarrativeActivation(root,null);
  assert.equal(proposal.format,NEXT_ROOT_FORMAT);
  assert.deepEqual(proposal.receipts,root.receipts);
  assert.throws(()=>bind({read:()=>canonicalWorldJson(proposal),compareAndSwap:()=>assert.fail('must not write')}),/invalid fixture checkpoint/);
  assert.deepEqual(rows(),start);
  const go=async(row,prefix)=>{
   const c=m.view.choices.find(x=>x.id.startsWith(row+'-'));assert.ok(c,row);
   const before=rows();host.select(c.id);assert.deepEqual(rows(),before);
   m=await host.continue();assert.equal(m.pending,false);assert.equal(m.view.revision,before.record.revision+1);
   const after=rows(),last=JSON.parse(after.record.bytes).receipts.at(-1).receipt;
   assert.equal(last.source_row_id,row);assert.equal(last.content_version,LEGACY_RECEIPT_VERSION);
   assert.equal(after.journal.bytes,null);assert.deepEqual(after.profile,start.profile);assert.deepEqual(after.manifest,start.manifest);
   const p=previews.get(m.passages.at(-1).key);
   if(prefix){assert.ok(p,row);assert.ok(p.variant_id.startsWith(prefix));assert.equal(p.source_receipt_id,last.receipt_id);}
   else assert.equal(p,undefined);
   assert.equal(m.passages.at(-1).text,rendered.get(m.passages.at(-1).key).text);
  };
  const first=m.view.choices.find(c=>c.id.startsWith('TRAIN_BALANCE-'));assert.ok(first);
  host.select(first.id);
  db.exec("CREATE TRIGGER narr_fail BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected narrative world write failure'); END;");
  m=await host.continue();assert.equal(m.pending,true);
  assert.deepEqual(rows().record,start.record);assert.equal(previews.size,1);assert.deepEqual(m.passages,oldStory.passages);
  const pending=JSON.parse(rows().journal.bytes).snapshot.pending;assert.equal(pending.command_id,'NARR-V4-1');
  db.exec('DROP TRIGGER narr_fail');
  m=await host.refresh();assert.equal(m.pending,false);assert.equal(m.view.revision,2);assert.equal(seq,1);
  const recovered=JSON.parse(rows().record.bytes).receipts.at(-1).receipt;
  assert.equal(recovered.command_id,pending.command_id);assert.equal(previews.size,2);
  assert.equal(previews.get(m.passages.at(-1).key).source_receipt_id,recovered.receipt_id);
  await go('TRAIN_BALANCE','stationary.train_balance.');
  await go('TRAIN_BALANCE','stationary.train_balance.');
  await go('TRAIN_CONTROL','stationary.train_control.');
  await go('WAIT_MINUTE','stationary.wait_minute.');
  for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])await go(row,'movement.');
  await go('LOOK','lobby.look.');
  assert.equal(rows().record.revision,12);assert.equal(previews.size,12);
  const {stageNpcClockWindows}=await import('../tools/m1a_npc_clock_windows.mjs');
  // Find a naturally free window; never override the NPC's schedule or policy.
  const waitForFree=async()=>{
   for(let i=0;i<360;i++){
    const w=JSON.parse(rows().record.bytes).world,next=stageNpcClockWindows({npc:w.npc,cursor:w.npc_clock},{start_ms:w.now_ms,end_ms:w.now_ms+5000});
    if(!next.npc.allocations.some(a=>a.start_ms<w.now_ms+5000&&w.now_ms<a.end_ms))return;
    await go('WAIT','movement.wait.');
   }
   assert.fail('no naturally free window');
  };
  await go('GREET','lobby.greet.');
  for(const row of ['TALK','ASK_NAME','ASK_CONTACT']){
   await waitForFree();await go(row,'lobby.'+row.toLowerCase()+'.');
   assert.equal(JSON.parse(rows().record.bytes).receipts.at(-1).receipt.outcome,'completed');
  }
  assert.equal(m.contacts.length,1);assert.equal(m.whisper.choices.length,2);
  for(const row of ['MSG_THANKS','MSG_HELLO']){
   const c=m.whisper.choices.find(x=>x.id.startsWith(row+'-'));assert.ok(c,row);
   const before=rows();m=await host.send(c.id);
   const after=rows(),receipt=JSON.parse(after.record.bytes).receipts.at(-1).receipt;
   assert.equal(after.record.revision,before.record.revision+1);assert.equal(receipt.source_row_id,row);
   assert.equal(receipt.content_version,LEGACY_RECEIPT_VERSION);assert.equal(receipt.visible_counterparty_response,null);
   assert.equal(after.journal.bytes,null);assert.deepEqual(after.profile,start.profile);assert.deepEqual(after.manifest,start.manifest);
   const p=previews.get(m.passages.at(-1).key);assert.equal(p.source_receipt_id,receipt.receipt_id);assert.ok(p.variant_id.startsWith('communication.'));
  }
  assert.equal(m.whisper.history.length,2);assert.ok(m.whisper.history.every(x=>x.status==='sent_no_delivery_record'));
  await go('END_CONTACT','communication.end_contact.');
  assert.equal(m.whisper.active,false);assert.equal(m.whisper.history.length,2);assert.equal(m.contacts.length,0);
  const prior=rows().record,history=m.passages,priorPreviews=[...previews],priorRendered=[...rendered],priorProspective=[...prospective],priorWhisper=m.whisper;
  assert.equal(priorPreviews.length,prior.revision);
  assert.equal(priorProspective.length,prior.revision);
  assert.ok(JSON.parse(prior.bytes).receipts.every(x=>x.receipt.content_version===LEGACY_RECEIPT_VERSION));
  assert.deepEqual(JSON.parse(prior.bytes).receipts[0].receipt,legacyReceipt);
  host.close();host=null;db.close();db=null;
  old.close();old=null;
  db=new DatabaseSync(path);previews.clear();rendered.clear();prospective.clear();host=open();m=await host.refresh();
  assert.deepEqual(rows().record,prior);assert.deepEqual(m.passages,history);
  assert.deepEqual([...previews],priorPreviews);assert.deepEqual([...rendered],priorRendered);
  assert.deepEqual([...prospective],priorProspective);assert.deepEqual(m.whisper,priorWhisper);
  assert.equal(rows().journal.bytes,null);
  assert.deepEqual(rows().profile,start.profile);
  host.close();host=null;
 }finally{
  try{host?.close();}finally{db?.close();old?.close();rmSync(dir,{recursive:true,force:true});}
 }
});

test('actual Clock return path and waits during transit retain accurate movement identities',async()=>{
 const {store,gateway}=setup();let seq=0;const seen=new Map();
 const make=()=>createM1aPlayerSession({gateway:bind(store),newCommandId:()=> 'MOVEMENT-'+(++seq),renderPassage:s=>{
  const p=previewMovementScene(s);assert.ok(p);assert.deepEqual(previewConsolidatedNarrative(s),{...p,version:CONSOLIDATED_PREVIEW_VERSION,catalog_version:p.version,facts:[],reply_source_id:null});
  seen.set(s.key,p);return resolveBoundNarrative(s).text;
 }});
 const session=make();let m=await session.refresh();
 const go=async(row,prefix)=>{
  const c=m.view.choices.find(c=>c.id.startsWith(row+'-'));assert.ok(c,row);
  const bytes=store.read();session.select(c.id);assert.equal(store.read(),bytes);
  m=await session.continue();
  const p=seen.get(m.passages.at(-1).key);assert.ok(p.variant_id.startsWith(prefix),p.variant_id);
  assert.equal(p.source_receipt_id,(await gateway.readFrame()).receipts.at(-1).receipt_id);
  return p;
 };
 await go('TRAVEL','movement.progress.');assert.equal(m.view.location,'In transit');
 await go('WAIT','movement.wait.');assert.equal(m.view.location,'In transit');
 await go('RESUME','movement.arrival.landing.');assert.equal(m.view.location,'Upper-floor landing');
 await go('TRAVEL','movement.progress.');await go('RESUME','movement.progress.');
 await go('RESUME','movement.arrival.lobby.');assert.equal(m.view.location,'Building lobby');
 await go('RETURN','movement.progress.');await go('RESUME','movement.progress.');
 await go('RESUME','movement.arrival.landing.');await go('RETURN','movement.progress.');
 await go('RESUME','movement.arrival.b2.');assert.equal(m.view.location,'Apartment B2');
 const raw=store.read(),history=m.passages,prior=[...seen],frame=await gateway.readFrame();
 const progress=frame.receipts[0],wait=frame.receipts[1],arrival=frame.receipts[2];
 for(const r of [progress,wait,arrival]){
  for(const patch of [{end_ms:r.end_ms+1},{visible_counterparty_response:{source_id:'NPC',text:'Hello'}},{observed_facts:[{fact_id:'F',source_id:'NPC',as_of_ms:r.end_ms,text:'Someone is here.',certainty:'observed'}]}])
   assert.equal(previewMovementScene(segment({...r,...patch})),null);
 }
 assert.equal(previewMovementScene(segment({...progress,activity_view:{remaining_mm:6000}})),null);
 assert.equal(previewMovementScene(segment({...progress,own_effects:[{kind:'travel_progress',traversed_mm:2999,remaining_mm:3000}]})),null);
 assert.equal(previewMovementScene(segment({...arrival,own_effects:[{kind:'arrival',location_label:'Unknown site'}]})),null);
 assert.equal(previewMovementScene(segment({...arrival,activity_view:{remaining_mm:3000}})),null);
 seen.clear();m=await make().refresh();assert.deepEqual(m.passages,history);assert.deepEqual([...seen],prior);assert.equal(store.read(),raw);
});

test('proposed v3 never assigns a legacy authored identity to unsupported catalog evidence',()=>{
 const make=(row,patch={})=>({receipt_id:'RCPT-FALLBACK',command_id:'FALLBACK',world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P',
  source_choice_id:row+'-0',source_row_id:row,start_ms:1000,end_ms:6000,outcome:'completed',visible_event_ids:['FIX-PLAYER-1'],
  observed_facts:[],own_effects:[],visible_counterparty_response:null,activity_view:null,resulting_public_head:{actor_visible_revision:1},
  content_version:LEGACY_RECEIPT_VERSION,...patch});
 const reply={source_id:'LOBBY-PERSON',text:'A different reply.'};
 const fact={fact_id:'OTHER-F',source_id:'FIX-PLAYER-1',as_of_ms:6000,text:'Other information.',certainty:'observed'};
 const cases=[
  ['short wait with wrong duration',make('WAIT',{end_ms:5000})],
  ['short wait with unsupported activity',make('WAIT',{activity_view:{remaining_mm:1000}})],
  ['message with wrong duration',make('MSG_THANKS',{end_ms:5000})],
  ['message with additional observation',make('MSG_HELLO',{observed_facts:[fact]})],
  ['contact withdrawal with unexpected reply',make('END_CONTACT',{visible_counterparty_response:reply})],
  ['greeting with unsupported reply',make('GREET',{visible_counterparty_response:reply})],
  ['observation missing required fact',make('LOOK')],
  ['movement with inconsistent remaining distance',make('TRAVEL',{end_ms:4000,outcome:'interrupted',own_effects:[{kind:'travel_progress',traversed_mm:3000,remaining_mm:3000}],activity_view:{remaining_mm:6000}})],
  ['arrival at unsupported location',make('RESUME',{end_ms:4000,own_effects:[{kind:'arrival',location_label:'Unknown site'}]})],
  ['arrival with active transit',make('RESUME',{end_ms:4000,own_effects:[{kind:'arrival',location_label:'Apartment B2'}],activity_view:{remaining_mm:3000}})]
 ];
 for(const [label,r] of cases){
  const original=segment(r),v2=segment({...r,content_version:NEXT_RECEIPT_VERSION}),v3=segment({...r,content_version:PROPOSED_RECEIPT_VERSION});
  assert.equal(previewConsolidatedNarrative(original),null,label);
  assert.ok(resolveNovelPassage(original).variant_id,label+' historical fallback control');
  assert.deepEqual(resolveProspectiveNarrative(original),resolveBoundNarrative(original),label);
  assert.deepEqual(resolveProspectiveNarrative(v2),resolveBoundNarrative(v2),label);
  const before=JSON.stringify(v3),result=resolveProspectiveNarrative(v3);
  assert.deepEqual(result,{text:v3.text,version:null,variant_id:null,reason:'unsupported_catalog_evidence'},label);
  assert.ok(Object.isFrozen(result));assert.equal(JSON.stringify(v3),before);
 }
});
