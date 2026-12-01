import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway} from '../tools/m1a_demo_gateway.mjs';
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
