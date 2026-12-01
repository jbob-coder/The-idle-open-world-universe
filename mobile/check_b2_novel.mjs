import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createM1aDemoGateway} from '../tools/m1a_demo_gateway.mjs';
import {createM1aPlayerSession} from '../tools/m1a_player_session.mjs';
import {createAtomicMemoryStore} from '../tools/world_persistence_reference.mjs';
import {novelPassage,novelPresentation,OPENING,PROSE_VERSION,RECEIPT_CATALOGS} from './b2_novel.mjs';
import {B2_NOVEL_V1} from './narrative_content/b2_novel_v1.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
test('real B2 narrative shows opening, travel, wait and actual arrival without technical units',async()=>{
 const store=createAtomicMemoryStore(),gateway=createM1aDemoGateway({store,fixture,routeCatalog});
 const presentations=new Map();
 const renderPassage=segment=>{
  const before=JSON.stringify(segment),bytes=store.read(),presentation=novelPresentation(segment);
  assert.equal(JSON.stringify(segment),before);assert.equal(store.read(),bytes);
  assert.equal(presentation.text,novelPassage(segment));
  presentations.set(segment.key,presentation);return presentation.text;
 };
 let n=0;const make=(activeGateway=gateway)=>createM1aPlayerSession({gateway:activeGateway,newCommandId:()=> 'NOVEL-'+(++n),renderPassage});
 const session=make();let v=await session.refresh();assert.match(OPENING,/Apartment B2/);
 const initial=store.read();
 session.select(v.view.choices.find(c=>c.id.startsWith('TRAVEL')).id);assert.equal(store.read(),initial);
 v=await session.continue();assert.equal(v.view.location,'In transit');assert.equal(v.passages.length,1);assert.doesNotMatch(v.passages[0].text,/millimeters|seconds|revision/i);
 assert.match(v.passages[0].text,/not reached|distance left|still ahead/i);
 session.select(v.view.choices.find(c=>c.id.startsWith('WAIT')).id);v=await session.continue();
 assert.match(v.passages[1].text,/wait|remain|time pass/i);
 session.select(v.view.choices.find(c=>c.id.startsWith('RESUME')).id);v=await session.continue();
 assert.equal(v.view.location,'Upper-floor landing');assert.match(v.passages[2].text,/upper-floor landing/i);
 const originalPresentations=[...presentations],bytes=store.read();presentations.clear();
 const reopenedGateway=createM1aDemoGateway({store,fixture,routeCatalog});
 const reopened=await make(reopenedGateway).refresh();assert.deepEqual(reopened.passages,v.passages);assert.equal(store.read(),bytes);
 assert.deepEqual([...presentations],originalPresentations);
 assert.deepEqual([...presentations.values()].map(p=>p.variant_id),['progress.farther','wait.time-pass','arrival.upper-floor-landing']);
 const raw=JSON.parse(bytes);assert.equal(raw.revision,3);assert.equal(raw.receipts[0].receipt.own_effects[0].traversed_mm,3000);
 assert.equal(raw.receipts[2].receipt.own_effects[0].kind,'arrival');
 for(const [index,presentation] of [...presentations.values()].entries()){
  const r=raw.receipts[index].receipt;
  assert.equal(presentation.catalog_version,PROSE_VERSION);assert.equal(presentation.supported,true);
  assert.deepEqual(presentation.source_receipt,{content_version:r.content_version,world_id:r.world_id,
   epoch_id:r.epoch_id,actor_id:r.actor_id,receipt_id:r.receipt_id,actor_visible_revision:r.resulting_public_head.actor_visible_revision});
 }
});

const baseReceipt={content_version:'m1a-demo-v1',world_id:'M1A-FIX',epoch_id:'EPOCH-1',actor_id:'FIX-P',receipt_id:'RCPT-CATALOG-1',
 visible_counterparty_response:null,observed_facts:[],source_row_id:'WAIT',outcome:'completed',own_effects:[],resulting_public_head:{actor_visible_revision:1}};
const segmentFor=r=>({text:'canonical fallback',receipt_bytes:JSON.stringify(r)});

test('v1 preserves the pre-extraction fingerprint for all variants, cycles and generic arrival interpolation',()=>{
 // Captured from the unchanged b2_novel.mjs at 43ce915 before catalog extraction.
 const outputs=[OPENING],ids=new Set();
 for(const revision of [1,2,3,4,5,6,Number.MAX_SAFE_INTEGER]){
  const r={...baseReceipt,resulting_public_head:{actor_visible_revision:revision}};
  const render=x=>{
   const segment=segmentFor(x),p=novelPresentation(segment);outputs.push(p.text);ids.add(p.variant_id);
   assert.equal(p.supported,true);assert.equal(p.catalog_version,'b2-novel-v1');
   assert.equal(p.text,novelPassage(segment));assert.deepEqual(novelPresentation(segment),p);
   return p;
  };
  assert.equal(render(r).variant_id,['wait.remain','wait.time-pass','wait.longer'][(revision-1)%3]);
  for(const source_row_id of ['TRAVEL','RESUME']){
   const progress=render({...r,source_row_id,outcome:'interrupted',own_effects:[{kind:'travel_progress',traversed_mm:1,remaining_mm:1}]});
   assert.equal(progress.variant_id,['progress.farther','progress.distance-left','progress.ahead'][(revision-1)%3]);
   for(const [location_label,id] of [['Apartment B2','arrival.apartment-b2'],['Upper-floor landing','arrival.upper-floor-landing'],
    ['Building lobby','arrival.building-lobby'],['Courtyard','arrival.generic'],['','arrival.generic'],['$& {location_label}','arrival.generic']]){
    assert.equal(render({...r,source_row_id,own_effects:[{kind:'arrival',location_label}]}).variant_id,id);
   }
  }
 }
 assert.equal(outputs.length,106);
 assert.equal(createHash('sha256').update(JSON.stringify(outputs)).digest('hex'),'18e2aec2457291b4f46b98cd3ec24bc67076fa31343af0346d2a41f637f1d6f1');
 assert.deepEqual([...ids].sort(),B2_NOVEL_V1.entries.flatMap(e=>e.variants.map(v=>v.id)).sort());
});

test('catalog, version binding and derived provenance are deeply immutable',()=>{
 const checkFrozen=value=>{
  assert.equal(Object.isFrozen(value),true);
  for(const child of Object.values(value))if(child&&typeof child==='object')checkFrozen(child);
 };
 checkFrozen(RECEIPT_CATALOGS);assert.equal(RECEIPT_CATALOGS['m1a-demo-v1'],B2_NOVEL_V1);
 const variants=B2_NOVEL_V1.entries.flatMap(e=>e.variants);
 assert.equal(new Set(variants.map(v=>v.id)).size,variants.length);
 assert.throws(()=>{RECEIPT_CATALOGS['m1a-demo-v1']={};},TypeError);
 assert.throws(()=>{B2_NOVEL_V1.entries[0].variants.reverse();},TypeError);
 assert.throws(()=>{B2_NOVEL_V1.entries[0].eligibility.source_rows.push('WORK');},TypeError);
 assert.throws(()=>{variants[0].text='changed';},TypeError);
 assert.throws(()=>{variants.at(-1).substitutions.push('private_fact');},TypeError);
 const segment=segmentFor(baseReceipt),presentation=novelPresentation(segment);checkFrozen(presentation);
 assert.throws(()=>{presentation.source_receipt.receipt_id='changed';},TypeError);
 const spoofed={...segment,key:'other-key',content_version:'future',variant_id:'changed',text:'different canonical text',
  source_receipt:{receipt_id:'changed'},resulting_public_head:{actor_visible_revision:2}};
 assert.deepEqual(novelPresentation(spoofed),presentation);
 assert.equal(segment.receipt_bytes,JSON.stringify(baseReceipt));
});

test('every unsupported eligibility branch retains canonical text and declines catalog identity',()=>{
 const arrival={...baseReceipt,source_row_id:'TRAVEL',own_effects:[{kind:'arrival',location_label:'Building lobby'}]};
 const progress={...baseReceipt,source_row_id:'RESUME',outcome:'interrupted',own_effects:[{kind:'travel_progress',traversed_mm:1,remaining_mm:1}]};
 const unsupported=[null,[],{},false,1,'receipt',
  {...baseReceipt,content_version:'future'},{...baseReceipt,content_version:['m1a-demo-v1']},
  {...baseReceipt,content_version:{toString:null}},
  {...baseReceipt,content_version:'__proto__'},{...baseReceipt,world_id:'OTHER'},{...baseReceipt,actor_id:'OTHER'},
  {...baseReceipt,visible_counterparty_response:{}},{...baseReceipt,visible_counterparty_response:undefined},
  {...baseReceipt,observed_facts:[{}]},{...baseReceipt,observed_facts:null},{...baseReceipt,own_effects:null},
  {...baseReceipt,own_effects:[{kind:'reward'}]},{...baseReceipt,source_row_id:'WORK'},
  ...['interrupted','refused','failed_actual'].map(outcome=>({...baseReceipt,outcome})),
  ...[undefined,null,0,-1,1.5,'1',Number.MAX_SAFE_INTEGER+1].map(actor_visible_revision=>({...baseReceipt,resulting_public_head:{actor_visible_revision}})),
  {...baseReceipt,resulting_public_head:null},
  {...arrival,outcome:'interrupted'},{...arrival,own_effects:[]},{...arrival,own_effects:[null]},
  {...arrival,own_effects:[{kind:'arrival',location_label:1}]},{...arrival,own_effects:[...arrival.own_effects,{kind:'reward'}]},
  {...progress,outcome:'completed'},{...progress,own_effects:[{kind:'other'}]},
  ...['traversed_mm','remaining_mm'].flatMap(field=>[undefined,0,-1,1.5,'1',Number.MAX_SAFE_INTEGER+1]
   .map(value=>({...progress,own_effects:[{...progress.own_effects[0],[field]:value}]})))
 ];
 for(const receipt of unsupported){
  const segment=segmentFor(receipt),before=JSON.stringify(segment),p=novelPresentation(segment);
  assert.equal(p.text,'canonical fallback',JSON.stringify(receipt));assert.equal(novelPassage(segment),p.text);
  assert.equal(p.supported,false);assert.equal(p.catalog_version,null);assert.equal(p.variant_id,null);
  assert.equal(JSON.stringify(segment),before);
 }
 assert.deepEqual(novelPresentation({text:'canonical fallback',receipt_bytes:'{'}),
  {text:'canonical fallback',supported:false,catalog_version:null,variant_id:null,source_receipt:null});
 const future=novelPresentation(segmentFor({...baseReceipt,content_version:'future'}));
 assert.equal(future.source_receipt.content_version,'future');assert.equal(future.source_receipt.receipt_id,baseReceipt.receipt_id);
});
test('unsupported effects, observations and versions keep validated source instead of inventing prose',()=>{
 const r={content_version:'m1a-demo-v1',world_id:'M1A-FIX',actor_id:'FIX-P',visible_counterparty_response:null,observed_facts:[],source_row_id:'WAIT',outcome:'completed',own_effects:[],resulting_public_head:{actor_visible_revision:1}};
 const render=x=>novelPassage({text:'canonical fallback',receipt_bytes:JSON.stringify(x)});
 assert.notEqual(render(r),'canonical fallback');
 for(const x of [{...r,content_version:'future'},{...r,own_effects:[{kind:'reward'}]},{...r,observed_facts:[{}]},{...r,visible_counterparty_response:{text:'Hi'}},{...r,outcome:'refused'}])assert.equal(render(x),'canonical fallback');
 assert.equal(novelPassage({text:'canonical fallback',receipt_bytes:'{'}),'canonical fallback');
});
