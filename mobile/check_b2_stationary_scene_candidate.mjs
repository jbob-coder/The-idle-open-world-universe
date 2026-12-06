import test from 'node:test';
import assert from 'node:assert/strict';
import {previewStationaryScene,stationaryCandidateRows,STATIONARY_CANDIDATE_VERSION} from './b2_stationary_scene_candidate.mjs';
import {resolveNovelPassage} from './b2_novel.mjs';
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
