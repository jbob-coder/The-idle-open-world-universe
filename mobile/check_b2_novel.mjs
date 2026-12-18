import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
import {createM1aPlayerSession} from '../tools/m1a_player_session.mjs';
import {createAtomicMemoryStore} from '../tools/world_persistence_reference.mjs';
import {novelPassage,resolveNovelPassage,PROSE_VERSION,OPENING} from './b2_novel.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
test('real B2 narrative shows opening, travel, wait and actual arrival without technical units',async()=>{
 const store=createAtomicMemoryStore(),gateway=createM1aDemoGateway({store,fixture,routeCatalog});
 let n=0;const make=()=>createM1aPlayerSession({gateway,newCommandId:()=> 'NOVEL-'+(++n),renderPassage:novelPassage});
 const session=make();let v=await session.refresh();assert.match(OPENING,/Apartment B2/);
 const initial=store.read();
 session.select(v.view.choices.find(c=>c.id.startsWith('TRAVEL')).id);assert.equal(store.read(),initial);
 v=await session.continue();assert.equal(v.view.location,'In transit');assert.equal(v.passages.length,1);assert.doesNotMatch(v.passages[0].text,/millimeters|seconds|revision/i);
 assert.match(v.passages[0].text,/not reached|distance left|still ahead/i);
 session.select(v.view.choices.find(c=>c.id.startsWith('WAIT')).id);v=await session.continue();
 assert.match(v.passages[1].text,/wait|remain|time pass/i);
 session.select(v.view.choices.find(c=>c.id.startsWith('RESUME')).id);v=await session.continue();
 assert.equal(v.view.location,'Upper-floor landing');assert.match(v.passages[2].text,/upper-floor landing/i);
 const bytes=store.read(),reopened=await make().refresh();assert.deepEqual(reopened.passages,v.passages);assert.equal(store.read(),bytes);
 const raw=JSON.parse(bytes);assert.equal(raw.revision,3);assert.equal(raw.receipts[0].receipt.own_effects[0].traversed_mm,3000);
 assert.equal(raw.receipts[2].receipt.own_effects[0].kind,'arrival');
});
test('unsupported effects, observations and versions keep validated source instead of inventing prose',()=>{
 const r={content_version:'m1a-demo-v1',world_id:'M1A-FIX',actor_id:'FIX-P',visible_counterparty_response:null,observed_facts:[],source_row_id:'WAIT',outcome:'completed',own_effects:[],resulting_public_head:{actor_visible_revision:1}};
 const render=x=>novelPassage({text:'canonical fallback',receipt_bytes:JSON.stringify(x)});
 assert.notEqual(render(r),'canonical fallback');
 for(const x of [{...r,content_version:'future'},{...r,own_effects:[{kind:'reward'}]},{...r,observed_facts:[{}]},{...r,visible_counterparty_response:{text:'Hi'}},{...r,outcome:'refused'}])assert.equal(render(x),'canonical fallback');
 assert.equal(novelPassage({text:'canonical fallback',receipt_bytes:'{'}),'canonical fallback');
});

test('catalog identity and all v1 variants remain stable, unknown version uses canonical fallback',()=>{
 const root={content_version:'m1a-demo-v1',world_id:'M1A-FIX',actor_id:'FIX-P',visible_counterparty_response:null,observed_facts:[],source_row_id:'WAIT',outcome:'completed',own_effects:[]};
 const expected=['You remain where you are for a moment.','You let a little time pass without moving from your present location.','You wait a little longer, staying where you are.'];
 for(let i=1;i<=6;i++){
  const s={text:'canonical',receipt_bytes:JSON.stringify({...root,resulting_public_head:{actor_visible_revision:i}})};
  const v=resolveNovelPassage(s);
  assert.deepEqual(v,{text:expected[(i-1)%3],version:PROSE_VERSION,variant_id:'wait.'+((i-1)%3),facts:[],reply_source_id:null,reason:null});
  assert.equal(novelPassage(s),v.text);assert.ok(Object.isFrozen(v));
 }
 assert.equal(resolveNovelPassage({text:'canonical',receipt_bytes:JSON.stringify({...root,content_version:'future'})}).variant_id,null);
});
test('actual gateway reaches lobby through both direct and wait-interleaved paths; replay keeps variant IDs and prose',async()=>{
 for(const withWait of [false,true]){
  const store=createAtomicMemoryStore(),gateway=createM1aDemoGateway({store,fixture,routeCatalog,npcPolicy:()=> 'refuse'});
  let n=0;const records=new Map(),render=s=>{const v=resolveNovelPassage(s);records.set(s.key,v);return v.text;};
  const make=()=>createM1aPlayerSession({gateway,newCommandId:()=> 'PATH-'+(++n),renderPassage:render});
  const session=make();let m=await session.refresh();
  const go=async row=>{const c=m.view.choices.find(x=>x.id.startsWith(row+'-'));assert.ok(c);const before=store.read();session.select(c.id);assert.equal(store.read(),before);m=await session.continue();};
  await go('TRAVEL');if(withWait)await go('WAIT');await go('RESUME');
  assert.equal(m.view.location,'Upper-floor landing');
  await go('TRAVEL');await go('RESUME');await go('RESUME');
  assert.equal(m.view.location,'Building lobby');
  const prior=JSON.stringify([...records]),bytes=store.read(),history=m.passages;
  records.clear();m=await make().refresh();
  assert.deepEqual(m.passages,history);assert.equal(JSON.stringify([...records]),prior);assert.equal(store.read(),bytes);
  assert.equal(m.passages.length,withWait?6:5);
  assert.equal([...records.values()].at(-1).variant_id,'arrival.lobby');
  for(const v of records.values()){assert.equal(v.version,PROSE_VERSION);assert.doesNotMatch(v.text,/millimeters|revision|FIX-REST|refus|earned_minor/i);}
 }
});
test('unrecognized evidence or effects never receive a false catalog identity',()=>{
 const r={content_version:'m1a-demo-v1',world_id:'M1A-FIX',actor_id:'FIX-P',visible_counterparty_response:null,observed_facts:[],source_row_id:'TRAVEL',outcome:'interrupted',own_effects:[null],resulting_public_head:{actor_visible_revision:1}};
 assert.equal(resolveNovelPassage({text:'canonical',receipt_bytes:JSON.stringify(r)}).variant_id,null);
});

const replayReceipt={content_version:'m1a-demo-v1',world_id:'M1A-FIX',actor_id:'FIX-P',
 visible_counterparty_response:null,observed_facts:[],source_row_id:'WAIT',outcome:'completed',
 own_effects:[],resulting_public_head:{actor_visible_revision:1}};

test('receipt catalog version must be a known string without property-key coercion',()=>{
 for(const content_version of [undefined,null,false,1,[],['m1a-demo-v1'],{},
  {toString:null},{toString:'m1a-demo-v1'},'future','__proto__','constructor']){
  const segment={text:'canonical fallback',receipt_bytes:JSON.stringify({...replayReceipt,content_version})};
  const before=JSON.stringify(segment);
  assert.deepEqual(resolveNovelPassage(segment),{text:'canonical fallback',version:null,
   variant_id:null,reason:'unsupported_scope_or_version'},JSON.stringify(content_version));
  assert.equal(novelPassage(segment),'canonical fallback');
  assert.equal(JSON.stringify(segment),before);
 }
});

test('published movement prose and identities survive revision cycles and RETURN without mutation',()=>{
 // Golden strings from owner-playtest c9fbb60, independent of renderer constants.
 assert.equal(OPENING,'You are in Apartment B2. The apartment has a bedroom, a bathroom, a kitchen and a living area. Beyond the apartment is the shared upper-floor landing.');
 const waits=['You remain where you are for a moment.',
  'You let a little time pass without moving from your present location.',
  'You wait a little longer, staying where you are.'];
 const progress=['You make your way a little farther along the route. You have not reached your destination yet.',
  'You move farther along the way, but there is still some distance left to cover.',
  'You continue along the route. Your destination is still ahead.'];
 const arrivals=[
  ['Apartment B2','arrival.b2','You reach Apartment B2.'],
  ['Upper-floor landing','arrival.landing','You reach the upper-floor landing, a shared corridor with access to the stairs.'],
  ['Building lobby','arrival.lobby','You reach the building lobby, the shared entrance hall on the ground floor.'],
  ['Courtyard','arrival.named','You arrive at Courtyard.'],
  ['$& {location_label}','arrival.named','You arrive at $& {location_label}.']
 ];
 for(const revision of [1,2,3,4,5,6,Number.MAX_SAFE_INTEGER]){
  const receipt={...replayReceipt,resulting_public_head:{actor_visible_revision:revision}},slot=(revision-1)%3;
  const check=(r,variant_id,text)=>{
   const segment={text:'canonical fallback',receipt_bytes:JSON.stringify(r)},before=JSON.stringify(segment);
   const expected={text,version:'b2-novel-v1',variant_id,facts:[],reply_source_id:null,reason:null};
   const result=resolveNovelPassage(segment);
   assert.deepEqual(result,expected);assert.equal(novelPassage(segment),text);
   assert.ok(Object.isFrozen(result));assert.ok(Object.isFrozen(result.facts));
   assert.equal(JSON.stringify(segment),before);
   // Presentation is reconstructed from committed bytes, never mutable cache metadata.
   assert.deepEqual(resolveNovelPassage({...segment,text:'spoofed',version:'future',variant_id:'spoofed',
    resulting_public_head:{actor_visible_revision:revision+1}}),expected);
   assert.deepEqual(resolveNovelPassage(JSON.parse(before)),expected);
  };
  check(receipt,'wait.'+slot,waits[slot]);
  for(const source_row_id of ['TRAVEL','RESUME','RETURN']){
   check({...receipt,source_row_id,outcome:'interrupted',own_effects:[{kind:'travel_progress',traversed_mm:1,remaining_mm:1}]},'progress.'+slot,progress[slot]);
   for(const [location_label,variant_id,text] of arrivals)
    check({...receipt,source_row_id,own_effects:[{kind:'arrival',location_label}]},variant_id,text);
  }
 }
});

test('stationary practice and minute wait preserve authored v1 identity and reject unsupported effects',()=>{
 const expected=[
  ['TRAIN_BALANCE','practice.balance.v1','You spend a minute practising balance in the apartment, shifting your weight slowly and concentrating on steady movement. Your practice is recorded.'],
  ['TRAIN_CONTROL','practice.control.v1','You work through a sequence of controlled weight shifts, moving deliberately and pausing between positions. Your controlled practice is recorded.'],
  ['WAIT_MINUTE','wait.minute.v1','You remain in the apartment for a full minute. The time passes while you stay where you are.']
 ];
 for(const [source_row_id,variant_id,text] of expected){
  const r={...replayReceipt,source_row_id,start_ms:1000,end_ms:61000,activity_view:null};
  const s={text:'canonical fallback',receipt_bytes:JSON.stringify(r)};
  const before=JSON.stringify(s),v=resolveNovelPassage(s);
  assert.deepEqual(v,{text,version:'b2-novel-v1',variant_id,facts:[],reply_source_id:null,reason:null});
  assert.deepEqual(resolveNovelPassage(JSON.parse(before)),v);
  assert.equal(JSON.stringify(s),before);
  for(const bad of [{...r,end_ms:60999},{...r,outcome:'refused'},
   {...r,own_effects:[{kind:'reward'}]},{...r,observed_facts:[{fact_id:'F1',source_id:'S1',as_of_ms:1000,text:'A fact.',certainty:'observed'}]},
   {...r,visible_counterparty_response:{source_id:'NPC1',text:'Hello.'}}]){
   const rejected=resolveNovelPassage({text:'canonical fallback',receipt_bytes:JSON.stringify(bad)});
   assert.equal(rejected.variant_id,null);assert.equal(rejected.text,'canonical fallback');
  }
 }
});

test('actual clock gateway: stationary narrative replays after cooldown and exact retry without invented rewards',async()=>{
 const store=createAtomicMemoryStore();
 const bind=()=>createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED});
 let gateway=bind(),n=0;const rendered=new Map();
 const make=()=>createM1aPlayerSession({gateway,newCommandId:()=> 'NOVEL-TRAIN-'+(++n),renderPassage:s=>{
  const v=resolveNovelPassage(s);rendered.set(s.key,v);return v.text;
 }});
 const session=make();let m=await session.refresh();
 const rows=['TRAIN_BALANCE','TRAIN_BALANCE','TRAIN_BALANCE','TRAIN_CONTROL','WAIT_MINUTE','TRAIN_CONTROL'];
 const ids=['practice.balance.v1','practice.balance.v1','practice.balance.v1','practice.control.v1','wait.minute.v1','practice.control.v1'];
 const opening=(await gateway.readView()).now_ms;
 for(let i=0;i<rows.length;i++){
  const row=rows[i],choice=m.view.choices.find(c=>c.id.startsWith(row+'-'));assert.ok(choice,row);
  const before=store.read();session.select(choice.id);assert.equal(store.read(),before);
  m=await session.continue();assert.equal(m.passages.length,i+1);
  assert.equal(m.view.location,'Apartment B2');
  assert.equal(rendered.get(m.passages.at(-1).key).variant_id,ids[i]);
  assert.doesNotMatch(m.passages.at(-1).text,/XP|attribute gain|improved balance|credits|millisecond|revision/i);
  const f=await gateway.readFrame(),r=f.receipts.at(-1);
  assert.equal(r.source_row_id,row);assert.equal(r.end_ms-r.start_ms,60000);assert.deepEqual(r.own_effects,[]);
  assert.equal(f.view.now_ms,opening+(i+1)*60000);
  const bytes=store.read();
  assert.equal((await gateway.submit({choice_id:r.source_choice_id,command_id:r.command_id})).status,'committed');
  assert.equal(store.read(),bytes);
  if(i===3){
   assert.ok(!m.view.choices.some(c=>c.id.startsWith('TRAIN_CONTROL-')));
   assert.deepEqual(await gateway.submit({choice_id:'TRAIN_CONTROL-'+f.view.actor_visible_revision,command_id:'NOVEL-TRAIN-TOO-SOON'}),{status:'rejected'});
   assert.equal(store.read(),bytes);
  }
 }
 const bytes=store.read(),passages=m.passages,identities=[...rendered.entries()];
 assert.equal(identities.length,rows.length);assert.equal(m.view.activity.balance_sessions,5);
 gateway=bind();rendered.clear();m=await make().refresh();
 assert.deepEqual(m.passages,passages);assert.deepEqual([...rendered.entries()],identities);assert.equal(store.read(),bytes);
});
