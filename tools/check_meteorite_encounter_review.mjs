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
  for(const patch of [{locationId:'LOC-0001'},{inTransit:true},{clock:false},{access:false},{visible:false}])assert.deepEqual(project({...frame,...patch},fragment),none);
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
