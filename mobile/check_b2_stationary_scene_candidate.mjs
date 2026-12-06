import test from 'node:test';
import assert from 'node:assert/strict';
import {previewStationaryScene,stationaryCandidateRows,STATIONARY_CANDIDATE_VERSION,previewCommunicationScene,COMMUNICATION_CANDIDATE_VERSION} from './b2_stationary_scene_candidate.mjs';
import {resolveNovelPassage} from './b2_novel.mjs';
import {previewConsolidatedNarrative} from './narrative_version_binding.mjs';
const make=(row,rev=1)=>({receipt_id:'RCPT-CMD'+rev,command_id:'CMD'+rev,world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P',
 source_choice_id:row+'-'+(rev-1),source_row_id:row,start_ms:1000,end_ms:61000,outcome:'completed',
 visible_event_ids:['FIX-PLAYER-'+rev],observed_facts:[],own_effects:[],visible_counterparty_response:null,
 activity_view:null,resulting_public_head:{actor_visible_revision:rev},content_version:'m1a-demo-v1'});
const wrap=r=>({text:'canonical fallback',content_version:r.content_version,evidence_ids:[...r.visible_event_ids],receipt_bytes:JSON.stringify(r)});
test('nine distinct authored variants, deterministic per committed revision and immutable evidence',()=>{
 const seen=new Set();
 assert.deepEqual(stationaryCandidateRows,['TRAIN_BALANCE','TRAIN_CONTROL','WAIT_MINUTE']);
 for(const row of stationaryCandidateRows)for(let rev=1;rev<=6;rev++){
  const s=wrap(make(row,rev)),before=JSON.stringify(s),result=previewStationaryScene(s);
  assert.ok(result);assert.equal(result.version,STATIONARY_CANDIDATE_VERSION);
  assert.equal(result.variant_id,'stationary.'+row.toLowerCase()+'.'+((rev-1)%3));
  assert.equal(result.source_receipt_id,'RCPT-CMD'+rev);
  assert.deepEqual(result.evidence_ids,['FIX-PLAYER-'+rev]);
  assert.ok(Object.isFrozen(result)&&Object.isFrozen(result.evidence_ids));
  assert.ok(result.text.startsWith('You ')||result.text.startsWith('This time,')||result.text.startsWith('For the next'));
  assert.doesNotMatch(result.text,/XP|credits|attribute gain|mastery|rank|health restored|Mara|meteorite|revision|FIX-PLAYER/i);
  assert.ok(result.text.split(/\s+/).length>=(row==='WAIT_MINUTE'?8:45));
  assert.deepEqual(previewStationaryScene(JSON.parse(before)),result);
  assert.equal(JSON.stringify(s),before);
  if(rev<=3)seen.add(result.text);
 }
 assert.equal(seen.size,9);
});
test('existing v1 rendering remains exact, future/unknown versions stay outside preview',()=>{
 const expected=['You spend a minute practising balance in the apartment, shifting your weight slowly and concentrating on steady movement. Your practice is recorded.',
 'You work through a sequence of controlled weight shifts, moving deliberately and pausing between positions. Your controlled practice is recorded.',
 'You remain in the apartment for a full minute. The time passes while you stay where you are.'];
 stationaryCandidateRows.forEach((row,i)=>{
  const s=wrap(make(row)),before=resolveNovelPassage(s);
  assert.equal(before.text,expected[i]);assert.equal(before.version,'b2-novel-v1');
  assert.notEqual(previewStationaryScene(s).text,before.text);
  assert.deepEqual(resolveNovelPassage(s),before);
  for(const version of ['m1a-demo-v2','future'])assert.equal(previewStationaryScene(wrap({...make(row),content_version:version})),null);
 });
});
test('invalid scope, duration, effects, dialogue, observation, evidence and revision fail closed',()=>{
 for(const row of stationaryCandidateRows){
  const r=make(row);
  const cases=[{world_id:'OTHER'},{epoch_id:'E2'},{actor_id:'OTHER'},{source_row_id:'WAIT'},{source_choice_id:row+'-9'},
   {receipt_id:'RCPT-OTHER'},{command_id:'bad id'},{start_ms:-1},{end_ms:60999},{outcome:'refused'},{outcome:'interrupted'},
   {own_effects:[{kind:'arrival',location_label:'Apartment B2'}]},{activity_view:{remaining_mm:1}},
   {observed_facts:[{fact_id:'F1',source_id:'S1',as_of_ms:1000,text:'Other person',certainty:'observed'}]},
   {visible_counterparty_response:{source_id:'NPC',text:'Hello'}},{visible_event_ids:[]},{visible_event_ids:['PRIVATE']},
   {visible_event_ids:['FIX-PLAYER-1','OTHER']},{resulting_public_head:{actor_visible_revision:0}},{extra_private:'secret'}];
  for(const delta of cases){const s=wrap({...r,...delta}),before=JSON.stringify(s);assert.equal(previewStationaryScene(s),null,JSON.stringify(delta));assert.equal(JSON.stringify(s),before);}
  assert.equal(previewStationaryScene({...wrap(r),evidence_ids:['OTHER']}),null);
  assert.equal(previewStationaryScene({...wrap(r),content_version:'future'}),null);
 }
 assert.equal(previewStationaryScene(null),null);
 assert.equal(previewStationaryScene({text:'fallback',receipt_bytes:'{'}),null);
});

 // Actual gateway integration acceptance, separate from the pure receipt tests.
 // Disposable memory store; no save schema changes or Android activation.
test('actual Clock gateway admits stationary scenes and reproduces exact v1 history after retry and reopen',async()=>{
 const {readFileSync}=await import('node:fs');
 const {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED}=await import('../tools/m1a_demo_gateway.mjs');
 const {createAtomicMemoryStore}=await import('../tools/world_persistence_reference.mjs');
 const {createM1aPlayerSession}=await import('../tools/m1a_player_session.mjs');
 const {novelPassage}=await import('./b2_novel.mjs');
 const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
 const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
 const store=createAtomicMemoryStore();
 const bind=()=>createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED});
 let gateway=bind(),n=0;
 const previews=new Map(),live=new Map();
 const makeSession=()=>createM1aPlayerSession({gateway,newCommandId:()=> 'STATIONARY-'+(++n),renderPassage:s=>{
  const preview=previewStationaryScene(s);if(preview){const c=previewConsolidatedNarrative(s);assert.equal(c.variant_id,preview.variant_id);assert.equal(c.text,preview.text);previews.set(s.key,preview);}
  const old=novelPassage(s);live.set(s.key,old);return old;
 }});
 const session=makeSession();let m=await session.refresh();
 const initial=(await gateway.readView()).now_ms;
 const rows=['TRAIN_BALANCE','TRAIN_BALANCE','TRAIN_BALANCE','TRAIN_CONTROL','WAIT_MINUTE','TRAIN_CONTROL','WAIT_MINUTE','WAIT_MINUTE'];
 for(const [i,row] of rows.entries()){
  const choice=m.view.choices.find(c=>c.id.startsWith(row+'-'));assert.ok(choice,row);
  const before=store.read();session.select(choice.id);assert.equal(store.read(),before);
  m=await session.continue();
  const frame=await gateway.readFrame(),receipt=frame.receipts.at(-1),last=m.passages.at(-1);
  assert.equal(receipt.source_row_id,row);assert.equal(receipt.end_ms-receipt.start_ms,60000);
  assert.equal(frame.view.now_ms,initial+(i+1)*60000);assert.equal(m.passages.length,i+1);
  assert.equal(m.view.location,'Apartment B2');assert.deepEqual(receipt.own_effects,[]);
  assert.equal(previews.get(last.key).source_receipt_id,receipt.receipt_id);
  assert.equal(last.text,live.get(last.key));assert.notEqual(previews.get(last.key).text,last.text);
  const bytes=store.read();
  assert.equal((await gateway.submit({choice_id:receipt.source_choice_id,command_id:receipt.command_id})).status,'committed');
  assert.equal(store.read(),bytes);
 }
 const bytes=store.read(),history=m.passages,priorPreviews=[...previews],priorLive=[...live];
 gateway=bind();previews.clear();live.clear();m=await makeSession().refresh();
 assert.deepEqual(m.passages,history);assert.deepEqual([...previews],priorPreviews);assert.deepEqual([...live],priorLive);
 assert.equal(store.read(),bytes);
});

// The global receipt revision is not a count of previous training sessions.
const assumesEarlierSession=/\banother set of balance exercises\b|\bthis time\b|\bas before\b|\bprevious (?:practice|session|exercise)\b|\byour (?:first|second|third) (?:session|practice)\b/i;
test('all training variants are safe without a prior session of the same type',()=>{
 for(const row of ['TRAIN_BALANCE','TRAIN_CONTROL'])for(const rev of [1,2,3,4,5,6]){
  const v=previewStationaryScene(wrap(make(row,rev)));
  assert.ok(v);assert.doesNotMatch(v.text,assumesEarlierSession,row+' '+rev);
 }
});
test('actual first balance and controlled practice may land in every global revision slot',async()=>{
 const {readFileSync}=await import('node:fs');
 const {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED}=await import('../tools/m1a_demo_gateway.mjs');
 const {createAtomicMemoryStore}=await import('../tools/world_persistence_reference.mjs');
 const {createM1aPlayerSession}=await import('../tools/m1a_player_session.mjs');
 const {novelPassage}=await import('./b2_novel.mjs');
 const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
 const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
 const seenBalance=new Set(),seenControl=new Set();
 for(const waits of [0,1,2]){
  const store=createAtomicMemoryStore(),gateway=createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED});
  const rendered=new Map();let seq=0;
  const session=createM1aPlayerSession({gateway,newCommandId:()=> 'FIRST-'+(++seq),renderPassage:s=>{
   const v=previewStationaryScene(s);if(v)rendered.set(s.key,v);return novelPassage(s);
  }});
  let m=await session.refresh();
  const go=async row=>{
   const choice=m.view.choices.find(c=>c.id.startsWith(row+'-'));assert.ok(choice,row);
   const prior=store.read();session.select(choice.id);assert.equal(store.read(),prior);
   m=await session.continue();return rendered.get(m.passages.at(-1).key);
  };
  for(let i=0;i<waits;i++)await go('WAIT_MINUTE');
  assert.equal((await gateway.readFrame()).receipts.filter(r=>r.source_row_id==='TRAIN_BALANCE').length,0);
  const first=await go('TRAIN_BALANCE');
  assert.equal(first.variant_id,'stationary.train_balance.'+waits);
  assert.doesNotMatch(first.text,assumesEarlierSession);
  seenBalance.add(first.variant_id);
  await go('TRAIN_BALANCE');await go('TRAIN_BALANCE');
  assert.equal((await gateway.readFrame()).receipts.filter(r=>r.source_row_id==='TRAIN_CONTROL').length,0);
  const control=await go('TRAIN_CONTROL');
  assert.equal(control.variant_id,'stationary.train_control.'+waits);
  assert.doesNotMatch(control.text,assumesEarlierSession);
  seenControl.add(control.variant_id);
 }
 assert.equal(seenBalance.size,3);assert.equal(seenControl.size,3);
});

const communicationRows=['MSG_THANKS','MSG_HELLO','END_CONTACT'];
const communicationReceipt=(row,rev=1)=>({...make(row,rev),end_ms:6000});
test('nine communication variants preserve the exact authored outgoing message or withdrawal',async()=>{
 const {b2MessageText}=await import('../tools/b2_whisper.mjs');
 const seen=new Set();
 for(const row of communicationRows)for(const rev of [1,2,3,4,5,6]){
  const s=wrap(communicationReceipt(row,rev)),before=JSON.stringify(s),v=previewCommunicationScene(s);
  assert.ok(v);assert.equal(v.version,COMMUNICATION_CANDIDATE_VERSION);
  assert.equal(v.variant_id,'communication.'+row.toLowerCase()+'.'+((rev-1)%3));
  assert.equal(v.source_receipt_id,'RCPT-CMD'+rev);assert.deepEqual(v.evidence_ids,['FIX-PLAYER-'+rev]);
  assert.ok(Object.isFrozen(v)&&Object.isFrozen(v.evidence_ids));
  if(row==='END_CONTACT')assert.doesNotMatch(v.text,/Mara|deleted|blocked|angry|your earlier outgoing messages/i);
  else assert.ok(v.text.includes('“'+b2MessageText(row)+'”'));
  assert.doesNotMatch(v.text,/she (?:read|replied|received|felt|thinks)|relationship (?:increased|decreased)/i);
  assert.equal(previewStationaryScene(s),null);
  assert.notEqual(v.text,resolveNovelPassage(s).text);
  assert.deepEqual(previewCommunicationScene(JSON.parse(before)),v);
  assert.equal(JSON.stringify(s),before);
  if(rev<=3)seen.add(v.text);
 }
 assert.equal(seen.size,9);
});
test('communication receipt rejects unsupported evidence, timing, response and effects',()=>{
 for(const row of communicationRows){
  const r=communicationReceipt(row);
  for(const patch of [{outcome:'refused'},{outcome:'failed_actual'},{end_ms:6001},{start_ms:-1},
    {visible_counterparty_response:{source_id:'LOBBY-PERSON',text:'Hello'}},
    {observed_facts:[{fact_id:'F',source_id:'S',as_of_ms:6000,text:'Read',certainty:'observed'}]},
    {own_effects:[{kind:'arrival',location_label:'Building lobby'}]},{activity_view:{remaining_mm:1}},
    {visible_event_ids:['PRIVATE']},{epoch_id:'OTHER'},{actor_id:'OTHER'},{world_id:'OTHER'},
    {source_choice_id:row+'-99'},{receipt_id:'RCPT-OTHER'},{content_version:'m1a-demo-v2'},{private_state:'x'}]){
   assert.equal(previewCommunicationScene(wrap({...r,...patch})),null,JSON.stringify(patch));
  }
  assert.equal(previewCommunicationScene({...wrap(r),evidence_ids:[]}),null);
 }
 assert.equal(previewCommunicationScene(wrap(make('TRAIN_BALANCE'))),null);
});
test('actual Clock conversation grants contact, sends both templates, withdraws and restores history',async()=>{
 const {readFileSync}=await import('node:fs');
 const {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED}=await import('../tools/m1a_demo_gateway.mjs');
 const {createAtomicMemoryStore}=await import('../tools/world_persistence_reference.mjs');
 const {createM1aPlayerSession}=await import('../tools/m1a_player_session.mjs');
 const {stageNpcClockWindows}=await import('../tools/m1a_npc_clock_windows.mjs');
 const {novelPassage}=await import('./b2_novel.mjs');
 const {b2MessageText}=await import('../tools/b2_whisper.mjs');
 const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
 const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
 const store=createAtomicMemoryStore(),bind=()=>createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED});
 let gateway=bind(),seq=0;
 const previews=new Map(),makeSession=()=>createM1aPlayerSession({gateway,newCommandId:()=> 'COMM-'+(++seq),renderPassage:s=>{
  const p=previewCommunicationScene(s);if(p){const c=previewConsolidatedNarrative(s);assert.equal(c.variant_id,p.variant_id);assert.equal(c.text,p.text);previews.set(s.key,p);}return novelPassage(s);
 }});
 let session=makeSession(),m=await session.refresh();
 const go=async row=>{
  const c=m.view.choices.find(x=>x.id.startsWith(row+'-'));assert.ok(c,row);
  const bytes=store.read();session.select(c.id);assert.equal(store.read(),bytes);
  m=await session.continue();const r=(await gateway.readFrame()).receipts.at(-1);assert.equal(r.source_row_id,row);return r;
 };
 const waitForFree=async()=>{
  for(let i=0;i<360;i++){
   const w=JSON.parse(store.read()).world,next=stageNpcClockWindows({npc:w.npc,cursor:w.npc_clock},{start_ms:w.now_ms,end_ms:w.now_ms+5000});
   if(!next.npc.allocations.some(a=>a.start_ms<w.now_ms+5000&&w.now_ms<a.end_ms))return;
   await go('WAIT');
  }
  assert.fail('no naturally free window');
 };
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','LOOK','GREET'])await go(row);
 assert.equal((await go('TALK')).outcome,'refused');
 assert.equal(m.contacts.length,0);assert.equal(previews.size,0);
 for(const row of ['TALK','ASK_NAME','ASK_CONTACT']){await waitForFree();assert.equal((await go(row)).outcome,'completed');}
 assert.equal(m.contacts.length,1);assert.equal(m.whisper.choices.length,2);
 // Branch from the genuine grant checkpoint; withdrawal need not follow a send.
 const grantBytes=store.read(),branchStore=createAtomicMemoryStore();
 assert.equal(branchStore.compareAndSwap(null,grantBytes),true);
 const branchGateway=createM1aDemoGateway({store:branchStore,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED});
 const branchPreviews=new Map(),branchSession=createM1aPlayerSession({gateway:branchGateway,newCommandId:()=> 'COMM-WITHDRAW-FIRST',renderPassage:s=>{
  const p=previewCommunicationScene(s);if(p)branchPreviews.set(s.key,p);return novelPassage(s);
 }});
 let branchModel=await branchSession.refresh();
 assert.equal(branchModel.whisper.history.length,0);
 const end=branchModel.view.choices.find(x=>x.id.startsWith('END_CONTACT-'));assert.ok(end);
 branchSession.select(end.id);branchModel=await branchSession.continue();
 assert.equal(branchModel.whisper.active,false);assert.equal(branchModel.whisper.history.length,0);
 assert.equal(branchModel.contacts.length,0);
 const branchPreview=branchPreviews.get(branchModel.passages.at(-1).key);assert.ok(branchPreview);
 assert.doesNotMatch(branchPreview.text,/your earlier outgoing messages/i);
 assert.equal(store.read(),grantBytes);
 for(const row of communicationRows.slice(0,2)){
  const c=m.whisper.choices.find(x=>x.id.startsWith(row+'-'));assert.ok(c);
  m=await session.send(c.id);const receipt=(await gateway.readFrame()).receipts.at(-1),p=previews.get(m.passages.at(-1).key);
  assert.equal(receipt.source_row_id,row);assert.equal(receipt.visible_counterparty_response,null);
  assert.equal(p.source_receipt_id,receipt.receipt_id);assert.ok(p.text.includes('“'+b2MessageText(row)+'”'));
  const bytes=store.read();assert.equal((await gateway.submit({choice_id:c.id,command_id:receipt.command_id})).status,'committed');assert.equal(store.read(),bytes);
 }
 assert.equal(m.whisper.history.length,2);assert.ok(m.whisper.history.every(x=>x.status==='sent_no_delivery_record'));
 const withdrawal=await go('END_CONTACT');
 assert.equal(previews.get(m.passages.at(-1).key).source_receipt_id,withdrawal.receipt_id);
 assert.equal(m.contacts.length,0);assert.equal(m.whisper.active,false);assert.equal(m.whisper.history.length,2);assert.equal(m.whisper.choices.length,0);
 const bytes=store.read(),history=m.passages,prior=[...previews],whisper=m.whisper;
 assert.deepEqual(await gateway.submit({choice_id:'MSG_HELLO-'+m.view.revision,command_id:'NO-PERMISSION'}),{status:'rejected'});
 assert.equal(store.read(),bytes);assert.equal(previews.size,3);
 gateway=bind();previews.clear();session=makeSession();m=await session.refresh();
 assert.deepEqual(m.passages,history);assert.deepEqual([...previews],prior);assert.deepEqual(m.whisper,whisper);assert.equal(store.read(),bytes);
});
