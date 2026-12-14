import test from 'node:test';
import assert from 'node:assert/strict';
import {createBackgroundNaturalReview,createStartingAttributeReview} from './narrative_natural_attributes_review.mjs';
import {startingAttributeReviewFixture,backgroundReviewFixture} from './background_natural_review_fixture.mjs';
import {newAgeFreeDraft,ageFreeProfileFromDraft} from './age_free_creation.mjs';
import {NATURAL_ATTRIBUTE_IDS,openNaturalBalance,projectNaturalBalance,controlledStrikeRequirement} from '../tools/b2_training.mjs';
const profile=background=>ageFreeProfileFromDraft({...newAgeFreeDraft(),name:'Rowan',background,custom:background==='custom'?'My own story':'',allocation:{'0:0':6},alignment:'Undefined'});
const world={world_id:'M1A-FIX',epoch_id:'E-START-ONE',player:{actor_id:'FIX-P'},revision:0,now_ms:100000};
test('all 28 natural attributes begin at one regardless of valid background',()=>{
 const raw=startingAttributeReviewFixture(),review=createBackgroundNaturalReview(raw);
 for(const id of ['machinery','hardship','family','healthcare','moving','custom']){
  const p=review.resolve(profile(id)),s=openNaturalBalance(world,p),v=projectNaturalBalance(s).values;
  assert.equal(Object.keys(v).length,28);
  assert.deepEqual(v,Object.fromEntries(NATURAL_ATTRIBUTE_IDS.map(k=>[k,1])));
  assert.equal(Object.values(v).reduce((a,b)=>a+b,0),28);
  assert.equal(s.value,1);assert.equal(s.endurance_value,1);assert.equal(s.strength_value,1);
  assert.equal(s.toward_next,0);assert.equal(s.strength_toward_next,0);
  assert.equal(Object.isFrozen(p.initial_values),true);
 }
 assert.equal(raw.base_policy.initial_values.strength,8);
 raw.base_policy.initial_values.strength=19;
 assert.equal(review.resolve(profile('moving')).initial_values.strength,1);
 assert.throws(()=>review.resolve({...profile('custom'),age:18}));
 assert.throws(()=>review.resolve(profile('moving'),{strength:20}));
});
test('historical policies remain distinct and old combat gates need recalibration',()=>{
 const old=createBackgroundNaturalReview(backgroundReviewFixture()).resolve(profile('machinery'));
 assert.equal(old.initial_values.strength,9);assert.equal(old.initial_values.agility,7);
 const raw=startingAttributeReviewFixture(),p=createStartingAttributeReview(raw.base_policy),s=openNaturalBalance(world,p);
 assert.deepEqual(controlledStrikeRequirement({...world,natural_balance:s},'light'),{attribute:'Agility',minimum:8});
 assert.deepEqual(controlledStrikeRequirement({...world,natural_balance:s},'heavy'),{attribute:'Balance',minimum:8});
 assert.throws(()=>createBackgroundNaturalReview({...raw,adjustments:{moving:{strength:1}}}));
 assert.throws(()=>createBackgroundNaturalReview({...raw,policy_id:'OLD'}));
 assert.throws(()=>createStartingAttributeReview({...raw.base_policy,version:7}));
});
