import test from 'node:test';
import assert from 'node:assert/strict';
import {novelPassage,resolveNovelPassage,PROSE_VERSION} from './b2_novel.mjs';
const base={content_version:'m1a-demo-v1',world_id:'M1A-FIX',actor_id:'FIX-P',visible_counterparty_response:null,observed_facts:[],source_row_id:'WAIT',outcome:'completed',own_effects:[],end_ms:5000,resulting_public_head:{actor_visible_revision:1}};
const segment=r=>({text:'canonical fallback',receipt_bytes:JSON.stringify(r)});
const resolve=r=>resolveNovelPassage(segment(r));
test('v1 text and variant identity are stable across replay',()=>{
 const expected=['You remain where you are for a moment.','You let a little time pass without moving from your present location.','You wait a little longer, staying where you are.'];
 for(let i=0;i<6;i++){
  const r={...base,resulting_public_head:{actor_visible_revision:i+1}};
  const v=resolve(r);assert.equal(v.text,expected[i%3]);assert.equal(v.version,PROSE_VERSION);assert.equal(v.variant_id,'wait.'+(i%3));assert.deepEqual(v,resolve(JSON.parse(JSON.stringify(r))));
 }
});
test('movement and arrival select only matching effects',()=>{
 const p={...base,source_row_id:'TRAVEL',outcome:'interrupted',own_effects:[{kind:'travel_progress',traversed_mm:3000,remaining_mm:3000}]};
 assert.equal(resolve(p).variant_id,'progress.0');assert.match(novelPassage(segment(p)),/not reached/);
 const a={...base,source_row_id:'RESUME',own_effects:[{kind:'arrival',location_label:'Upper-floor landing'}]};
 assert.equal(resolve(a).variant_id,'arrival.landing');assert.match(resolve(a).text,/shared corridor/);
 assert.equal(resolve({...a,source_row_id:'WAIT'}).reason,'unsupported_effect');
 assert.equal(resolve({...a,outcome:'interrupted'}).reason,'unsupported_effect');
});
test('observations retain certainty, wording and provenance',()=>{
 const v=resolve({...base,observed_facts:[
 {fact_id:'F1',source_id:'S1',as_of_ms:1000,text:'The doorway is open.',certainty:'observed'},
 {fact_id:'F2',source_id:'S2',as_of_ms:2000,text:'The shop may close.',certainty:'reported'},
 {fact_id:'F3',source_id:'S3',as_of_ms:3000,text:'Someone may be arriving.'}]});
 assert.match(v.text,/You observe: “The doorway is open\.”/);
 assert.match(v.text,/A report states: “The shop may close\.”/);
 assert.match(v.text,/unverified information: “Someone may be arriving\.”/);
 assert.deepEqual(v.facts.map(f=>[f.fact_id,f.source_id,f.certainty]),[['F1','S1','observed'],['F2','S2','reported'],['F3','S3','unknown']]);
 assert.doesNotMatch(v.text,/F1|S1|S2|S3/);
});
test('attributed reply is preserved; no reply is invented',()=>{
 const v=resolve({...base,visible_counterparty_response:{source_id:'NPC-1',text:'Not now.'}});
 assert.match(v.text,/You hear the reply: “Not now\.”/);assert.equal(v.reply_source_id,'NPC-1');assert.doesNotMatch(v.text,/NPC-1/);
 assert.doesNotMatch(resolve(base).text,/reply/);
});
test('unsupported effects and malformed observations retain fallback',()=>{
 const f={fact_id:'F1',source_id:'S1',as_of_ms:1000,text:'A fact.',certainty:'observed'};
 for(const r of [{...base,content_version:'future'},{...base,actor_id:'OTHER'},{...base,own_effects:[{kind:'reward'}]},
 {...base,observed_facts:[{...f,as_of_ms:6000}]},{...base,observed_facts:[f,f]},{...base,observed_facts:[{...f,private_motive:'hidden'}]},
 {...base,observed_facts:[{...f,text:undefined}]},{...base,visible_counterparty_response:{text:'Hi'}},{...base,outcome:'refused'}]){
  const v=resolve(r);assert.equal(v.text,'canonical fallback');assert.equal(v.variant_id,null);assert.ok(v.reason);
 }
});

test('return movement uses the same pinned prose catalog without falling back',()=>{
 const p={...base,source_row_id:'RETURN',outcome:'interrupted',own_effects:[{kind:'travel_progress',traversed_mm:3000,remaining_mm:3000}]};
 assert.equal(resolve(p).variant_id,'progress.0');
 assert.equal(resolve({...p,outcome:'completed',own_effects:[{kind:'arrival',location_label:'Apartment B2'}]}).variant_id,'arrival.b2');
});
