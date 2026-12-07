// Review-only composition of actual #291 route reducers and #307 encounter.
// No world clock, NPC simulation, authentication or authoritative transaction.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createMeteoriteEncounterReview} from './meteorite_encounter_review.mjs';
const dir=process.env.GODSEED_CLOCK_DIR;
assert(dir,'set pinned Clock source directory');
function pin(path,sha){
  const bytes=readFileSync(resolve(dir,path));
  assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),sha);
  return bytes.toString('utf8');
}
const load=async(path,sha)=>{pin(path,sha);return import(pathToFileURL(resolve(dir,path)).href);};
const {compileLocalRouteDesign}=await load('tools/local_route_design.mjs','714194b72e0156e99510f2722ce0d8805f01737c');
const {stageLocalTravelInterval}=await load('tools/local_travel_interval.mjs','032545f641d29ac4446a9ea0e102cf1afa9dfbbc');
const routes=JSON.parse(pin('data/world/local_route_design.json','1213d7db3dbbbfef43ed3ed77cc376dcbd0b7e83'));
const read=n=>JSON.parse(readFileSync(new URL('../data/abilities/'+n,import.meta.url),'utf8'));
const definition=read('meteorite_encounter_v01.review.json'),catalog=read('pilot_owner_rules_v03.review.json'),policy=read('pilot_mastery_calibration_v01.review.json');
const graph=compileLocalRouteDesign(routes);
const {project,bindPrepared}=createMeteoriteEncounterReview(definition,catalog,policy);
const scope={worldId:'W',epochId:'E',actorId:'A'};
const fragment={worldId:'W',epochId:'E',...definition.initialAllocation,locationId:'LOC-0002',custodianId:null,inert:false};
const version='gregorian-ms-v1',start=100000;
const initial=(from,to,at=start)=>({calendar_version:version,route_id:'RTE-0001',from,to,mode:'walk',started_ms:at,last_ms:at,progress_mm:0,carry:0,paused:false});
const interval=(transit,at=transit.last_ms,access=true)=>stageLocalTravelInterval(graph,transit,{calendar_version:version,start_ms:at,end_ms:at+3000,rate_mm_per_s:1000,can_traverse:access,resume:transit.paused,interrupt_at_end:true});
const frame=(locationId,inTransit,revision)=>({...scope,locationId,inTransit,revision,clock:true,access:true,visible:true,knownFragmentId:null,awakened:false});
const none={choices:[],knownFragment:null};
test('actual six-metre approach exposes encounter only at arrival',()=>{
  assert.equal(graph.route('RTE-0001').distance_m,6);
  assert.deepEqual(project(frame('LOC-0001',false,0),fragment),none);
  const a=interval(initial('LOC-0001','LOC-0002'));
  assert.equal(a.status,'interrupted');assert.equal(a.advanced_mm,3000);
  assert.equal(a.location_id,null);assert.deepEqual(project(frame(a.location_id,true,1),fragment),none);
  const b=interval(a.transit);
  assert.equal(b.status,'arrived');assert.equal(b.location_id,'LOC-0002');assert.equal(b.transit,null);
  const arrived=frame(b.location_id,false,2);
  const choices=project(arrived,fragment).choices;
  assert.deepEqual(choices.map(x=>x.choiceId),['M2_INSPECT-2','M2_CLAIM-2']);
  const p=bindPrepared(arrived,fragment,start+6000,{command_id:'CLAIM',choice_id:'M2_CLAIM-2',row_id:'M2_CLAIM',prepared_ms:start+6000,world_id:'W',epoch_id:'E',actor_id:'A',actor_visible_revision:2});
  assert.equal(p.startMs,start+6000);assert.equal(p.endMs,start+11000);
});
test('return is six seconds of admitted travel, not a one-millisecond relocation',()=>{
  const a=interval(initial('LOC-0002','LOC-0001'));
  assert.equal(a.location_id,null);assert.deepEqual(project(frame(a.location_id,true,3),fragment),none);
  const b=interval(a.transit);assert.equal(b.status,'arrived');assert.equal(b.location_id,'LOC-0001');
  assert.equal(a.elapsed_ms+b.elapsed_ms,6000);assert.deepEqual(project(frame(b.location_id,false,4),fragment),none);
});
test('pause gap grants no movement, denied route cannot expose encounter',()=>{
  const transit=initial('LOC-0001','LOC-0002'),before=JSON.stringify(transit);
  assert.throws(()=>interval(transit,start,false));assert.equal(JSON.stringify(transit),before);
  const a=interval(transit);assert.equal(a.transit.progress_mm,3000);
  const b=interval(a.transit,start+63000);assert.equal(b.advanced_mm,3000);assert.equal(b.location_id,'LOC-0002');
  assert.equal(a.elapsed_ms+b.elapsed_ms,6000);
});
test('prepared encounter action cannot survive actual departure or later revision',()=>{
  const original=frame('LOC-0002',false,2),binding={command_id:'CLAIM',choice_id:'M2_CLAIM-2',row_id:'M2_CLAIM',prepared_ms:start,world_id:'W',epoch_id:'E',actor_id:'A',actor_visible_revision:2};
  assert.equal(bindPrepared(original,fragment,start,binding).kind,'claim');
  const a=interval(initial('LOC-0002','LOC-0001'));
  assert.throws(()=>bindPrepared(frame(a.location_id,true,3),fragment,start+3000,binding));
  assert.throws(()=>bindPrepared(frame('LOC-0002',false,4),fragment,start+6000,binding));
});
