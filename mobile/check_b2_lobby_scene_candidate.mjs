import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from '../tools/world_persistence_reference.mjs';
import {stageNpcClockWindows} from '../tools/m1a_npc_clock_windows.mjs';
import {createM1aPlayerSession} from '../tools/m1a_player_session.mjs';
import {previewLobbyScene,lobbyCandidateKeys,LOBBY_CANDIDATE_VERSION} from './b2_lobby_scene_candidate.mjs';
import {novelPassage} from './b2_novel.mjs';
const replies={
 GREET:['Hello.','Not right now, please.'],
 GREET_AGAIN:['Hello again.','Hello again. Not right now, please.'],
 TALK:['I have a moment. Good to see you.','I cannot talk right now.'],
 ASK_NAME:['My name is Mara.','I would rather not share my name right now.'],
 ASK_CONTACT:['You can contact me through Whisper.','I would rather not exchange contacts right now.']
};
const base={content_version:'m1a-demo-v1',world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P',start_ms:0,end_ms:5000,activity_view:null,own_effects:[],observed_facts:[],visible_counterparty_response:null,resulting_public_head:{actor_visible_revision:1}};
const wrap=r=>({text:'canonical fallback',receipt_bytes:JSON.stringify(r)});
const receipt=(row,outcome,reply=null)=>({...base,source_row_id:row,source_choice_id:row+'-0',outcome,visible_counterparty_response:reply===null?null:{source_id:'LOBBY-PERSON',text:reply}});
const look=()=>({...receipt('LOOK','completed'),observed_facts:[{fact_id:'FIX-LOOK-1',source_id:'FIX-PLAYER-1',as_of_ms:5000,text:'Someone else is present in the shared lobby.',certainty:'observed'}]});
test('every candidate is bound to exact authored dialogue or observed evidence',()=>{
 const seen=new Set();
 const records=[look()];
 for(const [row,[yes,no]] of Object.entries(replies))records.push(receipt(row,'completed',yes),receipt(row,'refused',no),receipt(row,'failed_actual'));
 for(const r of records){
  const s=wrap(r),before=JSON.stringify(s),v=previewLobbyScene(s);
  assert.ok(v,r.source_row_id+'.'+r.outcome);assert.equal(v.version,LOBBY_CANDIDATE_VERSION);
  assert.equal(v.variant_id,'lobby.'+(r.source_row_id+'.'+r.outcome).toLowerCase());
  assert.ok(!seen.has(v.variant_id));seen.add(v.variant_id);
  assert.ok(v.text.startsWith('You '));assert.doesNotMatch(v.text,/FIX-W|LOBBY-PERSON|revision|earned_minor|millisecond|experience points/);
  if(r.visible_counterparty_response)assert.ok(v.text.includes('“'+r.visible_counterparty_response.text+'”'));
  else assert.equal(v.reply_source_id,null);
  if(!(r.source_row_id==='ASK_NAME'&&r.outcome==='completed'))assert.doesNotMatch(v.text,/Mara/);
  assert.deepEqual(previewLobbyScene(JSON.parse(before)),v);assert.equal(JSON.stringify(s),before);
  assert.ok(Object.isFrozen(v));assert.notEqual(novelPassage(s),v.text);
 }
 assert.equal(seen.size,16);assert.equal(lobbyCandidateKeys.length,16);
});
test('wrong scope, uncommitted-shaped results, unsupported replies and changed facts fail closed',()=>{
 const r=receipt('TALK','completed',replies.TALK[0]),f=look();
 const invalid=[
 {...r,epoch_id:'E2'},{...r,actor_id:'OTHER'},{...r,world_id:'OTHER'},{...r,content_version:'future'},
 {...r,source_choice_id:'TALK-9'},{...r,resulting_public_head:{actor_visible_revision:0}},
 {...r,activity_view:{remaining_mm:1}},{...r,own_effects:[{kind:'reward'}]},{...r,end_ms:0},
 {...r,visible_counterparty_response:null},{...r,outcome:'refused'},{...r,visible_counterparty_response:{source_id:'OTHER',text:replies.TALK[0]}},
 {...r,visible_counterparty_response:{...r.visible_counterparty_response,private_motive:'hidden'}},
 {...r,visible_counterparty_response:{source_id:'LOBBY-PERSON',text:'Invented dialogue.'}},
 {...r,observed_facts:f.observed_facts},{...f,observed_facts:[]},
 {...f,observed_facts:[{...f.observed_facts[0],certainty:'reported'}]},
 {...f,observed_facts:[{...f.observed_facts[0],text:'A shopkeeper is here.'}]},
 {...f,observed_facts:[{...f.observed_facts[0],as_of_ms:4999}]},
 {...f,observed_facts:[{...f.observed_facts[0],source_id:'PRIVATE'}]},
 receipt('WAIT','completed'),receipt('TALK','failed_actual','Hello.')
 ];
 for(const x of invalid)assert.equal(previewLobbyScene(wrap(x)),null,JSON.stringify(x));
 assert.equal(previewLobbyScene(null),null);assert.equal(previewLobbyScene({text:'fallback',receipt_bytes:'{'}),null);
});
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
test('actual gateway provides eligible observation, refusal, consent, name and contact passages; v1 replay stays unchanged',async()=>{
 const store=createAtomicMemoryStore();
 const bind=()=>createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED});
 let gateway=bind(),n=0;const observed=new Map(),original=new Map();
 const make=()=>createM1aPlayerSession({gateway,newCommandId:()=> 'LOBBY-PREVIEW-'+(++n),renderPassage:s=>{
  const p=previewLobbyScene(s);if(p)observed.set(s.key,p);
  const v=novelPassage(s);original.set(s.key,v);return v;
 }});
 const session=make();let m=await session.refresh();
 const go=async row=>{
  const c=m.view.choices.find(c=>c.id.startsWith(row+'-'));assert.ok(c,row);
  const before=store.read();session.select(c.id);assert.equal(store.read(),before);
  m=await session.continue();return (await gateway.readFrame()).receipts.at(-1);
 };
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','LOOK','GREET'])await go(row);
 assert.equal(observed.get(m.passages.at(-2).key).variant_id,'lobby.look.completed');
 assert.doesNotMatch(JSON.stringify([...observed.values()]),/Mara/);
 assert.equal((await go('TALK')).outcome,'refused');
 assert.equal(observed.get(m.passages.at(-1).key).variant_id,'lobby.talk.refused');
 assert.ok(!m.view.choices.some(c=>c.id.startsWith('ASK_NAME-')));
 const waitForFree=async()=>{
  for(let i=0;i<360;i++){
   const w=JSON.parse(store.read()).world,next=stageNpcClockWindows({npc:w.npc,cursor:w.npc_clock},{start_ms:w.now_ms,end_ms:w.now_ms+5000});
   if(!next.npc.allocations.some(a=>a.start_ms<w.now_ms+5000&&w.now_ms<a.end_ms))return;
   await go('WAIT');
  }
  assert.fail('no naturally free window');
 };
 await waitForFree();assert.equal((await go('TALK')).outcome,'completed');
 assert.equal(observed.get(m.passages.at(-1).key).variant_id,'lobby.talk.completed');
 await waitForFree();assert.equal((await go('ASK_NAME')).outcome,'completed');
 assert.match(observed.get(m.passages.at(-1).key).text,/My name is Mara/);
 await waitForFree();assert.equal((await go('ASK_CONTACT')).outcome,'completed');
 assert.equal(observed.get(m.passages.at(-1).key).variant_id,'lobby.ask_contact.completed');
 assert.equal(m.contacts.length,1);
 const bytes=store.read(),history=m.passages,previews=[...observed],v1=[...original];
 gateway=bind();observed.clear();original.clear();m=await make().refresh();
 assert.deepEqual(m.passages,history);assert.deepEqual([...observed],previews);assert.deepEqual([...original],v1);
 assert.equal(store.read(),bytes);
});
