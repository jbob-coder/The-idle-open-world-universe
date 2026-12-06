import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createMeteoriteEncounterReview} from './meteorite_encounter_review.mjs';
const read=n=>JSON.parse(readFileSync(new URL('../data/abilities/'+n,import.meta.url),'utf8'));
const definition=read('meteorite_encounter_v01.review.json'),catalog=read('pilot_owner_rules_v03.review.json'),policy=read('pilot_mastery_calibration_v01.review.json');
const allocation=definition.initialAllocation,project=createMeteoriteEncounterReview(definition,catalog,policy).project;
const frame={worldId:'W',epochId:'E',actorId:'A',revision:3,locationId:'LOC-0002',inTransit:false,clock:true,access:true,visible:true,knownFragmentId:null,awakened:false};
const fragment={worldId:'W',epochId:'E',...allocation,locationId:'LOC-0002',custodianId:null,inert:false};
const rows=r=>r.choices.map(c=>c.rowId);
const none={choices:[],knownFragment:null};
test('inactive authored encounter uses fixed registered Contact Bias E allocation',()=>{
  assert.equal(definition.runtimeAdmission,false);assert.equal(allocation.coreId,'AB-00001');assert.equal(allocation.potentialRank,'E');assert.equal(definition.locationId,'LOC-0002');assert.equal(definition.approachRouteId,'RTE-0001');
  assert.throws(()=>createMeteoriteEncounterReview({...definition,runtimeAdmission:true},catalog,policy));
});
test('no event, remote, transit, inaccessible and unseen fragments reveal nothing',()=>{
  assert.deepEqual(project(frame,null),none);
  for(const patch of [{locationId:'LOC-0001'},{inTransit:true,locationId:null},{clock:false},{access:false},{visible:false}])assert.deepEqual(project({...frame,...patch},fragment),none);
  assert.deepEqual(project(frame,{...fragment,locationId:'LOC-0003'}),none);
});
test('local notice is not inspection, collection, or activation',()=>{
  const before=JSON.stringify([frame,fragment]),r=project(frame,fragment);
  assert.deepEqual(rows(r),['M2_INSPECT','M2_CLAIM']);assert.equal(r.knownFragment,null);
  assert.deepEqual(r.choices.map(c=>c.choiceId),['M2_INSPECT-3','M2_CLAIM-3']);assert.equal(JSON.stringify([frame,fragment]),before);
});
test('confirmed inspected knowledge reveals immutable rank and core name',()=>{
  const known={...frame,knownFragmentId:allocation.fragmentId};
  assert.deepEqual(project(known,fragment).knownFragment,{name:'Contact Bias',potentialRank:'E'});
  assert.deepEqual(rows(project(known,fragment)),['M2_CLAIM']);
  const other={...known,actorId:'B'};assert.deepEqual(project(other,fragment).knownFragment,project(known,fragment).knownFragment);
});
test('collection is not awakening, activation requires owned active inspected fragment',()=>{
  const owned={...fragment,custodianId:'A'},known={...frame,knownFragmentId:allocation.fragmentId};
  assert.deepEqual(rows(project(frame,owned)),['M2_INSPECT']);assert.deepEqual(rows(project(known,owned)),['M2_ACTIVATE']);
  assert.deepEqual(rows(project({...known,awakened:true},owned)),[]);
  assert.deepEqual(project(known,{...owned,inert:true}),none);
  assert.deepEqual(project(known,{...owned,custodianId:'B'}),none);
  // Already-awakened characters can still collect a separate unused fragment.
  assert.deepEqual(rows(project({...known,awakened:true},fragment)),['M2_CLAIM']);
});
test('fragment and world identity cannot be rerolled or substituted',()=>{
  for(const patch of [{worldId:'X'},{epochId:'X'},{eventId:'OTHER'},{fragmentId:'OTHER'},{coreId:'AB-00002'},{potentialRank:'S'},{inert:0},{custodianId:9}])assert.throws(()=>project(frame,{...fragment,...patch}));
  assert.throws(()=>project({...frame,knownFragmentId:'OTHER'},fragment));
  assert.throws(()=>project({...frame,revision:-1},fragment));
  assert.throws(()=>project({...frame,age:18},fragment));
});
test('definitions detached; output mutation cannot create a new ability choice',()=>{
  const d=JSON.parse(JSON.stringify(definition)),c=JSON.parse(JSON.stringify(catalog)),f=createMeteoriteEncounterReview(d,c,policy).project;
  d.initialAllocation.potentialRank='S';c.abilities[0].name='Other';d.choices.claim.label='Awaken';
  const known={...frame,knownFragmentId:allocation.fragmentId},r=f(known,fragment);r.choices[0].label='Fake';r.knownFragment.potentialRank='S';
  assert.deepEqual(f(known,fragment),project(known,fragment));
});
const bind=createMeteoriteEncounterReview(definition,catalog,policy).bindPrepared;
const now=123456;
const binding=(row='M2_CLAIM',patch={})=>({command_id:'CMD-1',choice_id:row+'-3',row_id:row,prepared_ms:now,world_id:'W',epoch_id:'E',actor_id:'A',actor_visible_revision:3,...patch});
test('prepared binding resolves only an eligible row and fixed local target',()=>{
  const b=binding(),before=JSON.stringify([frame,fragment,b]);
  const r=bind(frame,fragment,now,b);
  assert.deepEqual(r,{binding:b,sceneId:definition.sceneId,eventId:allocation.eventId,fragmentId:allocation.fragmentId,kind:'claim',locationId:definition.locationId,startMs:now,endMs:now+5000});
  assert.equal(bind(frame,fragment,now,binding('M2_INSPECT')).kind,'inspect');
  const known={...frame,knownFragmentId:allocation.fragmentId},owned={...fragment,custodianId:'A'};
  assert.equal(bind(known,owned,now,binding('M2_ACTIVATE')).kind,'activate');
  r.binding.command_id='OTHER';assert.equal(bind(frame,fragment,now,b).binding.command_id,'CMD-1');
  assert.equal(JSON.stringify([frame,fragment,b]),before);
});
test('prepared binding refuses foreign, stale, inconsistent and extra identity fields',()=>{
  assert.equal(typeof bind,'function');
  for(const patch of [{world_id:'X'},{epoch_id:'X'},{actor_id:'B'},{actor_visible_revision:2},{prepared_ms:now-1},{choice_id:'M2_CLAIM-2'},{row_id:'M2_INSPECT'},{command_id:''},{command_id:'constructor'},{eligible:true}])assert.throws(()=>bind(frame,fragment,now,binding('M2_CLAIM',patch)));
  assert.throws(()=>bind({...frame,revision:4},fragment,now,binding()));
  assert.throws(()=>bind(frame,fragment,now+1,binding()));
});
test('binding rechecks eligibility, custody and safe clock bounds',()=>{
  assert.equal(typeof bind,'function');
  for(const patch of [{visible:false},{access:false},{inTransit:true,locationId:null},{locationId:'LOC-0001'}])assert.throws(()=>bind({...frame,...patch},fragment,now,binding()));
  for(const target of [null,{...fragment,inert:true},{...fragment,custodianId:'B'}])assert.throws(()=>bind(frame,target,now,binding()));
  assert.throws(()=>bind(frame,fragment,now,binding('M2_ACTIVATE')));
  const known={...frame,knownFragmentId:allocation.fragmentId,awakened:true},owned={...fragment,custodianId:'A'};
  assert.throws(()=>bind(known,owned,now,binding('M2_ACTIVATE')));
  for(const time of [-1,1.5,315537897595000,Number.MAX_SAFE_INTEGER])assert.throws(()=>bind(frame,fragment,time,binding('M2_CLAIM',{prepared_ms:time})));
});
test('reject non-data fields and hidden identity overrides without invoking getters',()=>{
  assert.equal(typeof bind,'function');
  let invoked=false;const b=binding();Object.defineProperty(b,'actor_id',{enumerable:true,get(){invoked=true;return 'A';}});
  assert.throws(()=>bind(frame,fragment,now,b));assert.equal(invoked,false);
  const hidden={...frame};Object.defineProperty(hidden,'private',{value:true});assert.throws(()=>project(hidden,fragment));
  const inherited=Object.assign(Object.create({foreign:true}),fragment);assert.throws(()=>project(frame,inherited));
});
test('actual gateway null location during transit suppresses choices and rejects stale anchor',()=>{
  const moving={...frame,inTransit:true,locationId:null,knownFragmentId:allocation.fragmentId};
  assert.deepEqual(project(moving,fragment),none);
  assert.throws(()=>bind(moving,fragment,now,binding()));
  assert.throws(()=>project({...moving,locationId:'LOC-0002'},fragment));
  assert.throws(()=>project({...frame,locationId:null},fragment));
});
