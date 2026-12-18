import test from 'node:test';
import assert from 'node:assert/strict';
import {createBackgroundNaturalReview} from './narrative_natural_attributes_review.mjs';
import {backgroundReviewFixture} from './background_natural_review_fixture.mjs';
import {newAgeFreeDraft,ageFreeProfileFromDraft} from './age_free_creation.mjs';
import {openNaturalBalance,projectNaturalBalance,controlledStrikeRequirement} from '../tools/b2_training.mjs';
const profile=(background='machinery',extra={})=>ageFreeProfileFromDraft({...newAgeFreeDraft(),name:'Rowan',background,custom:background==='custom'?'My own story':'',allocation:{'0:0':6},alignment:'Undefined',...extra});
const world={world_id:'M1A-FIX',epoch_id:'E-BG',player:{actor_id:'FIX-P'},revision:0,now_ms:100000};
test('reviewed background is bound to actual natural state without changing total or mastery',()=>{
 const raw=backgroundReviewFixture(),review=createBackgroundNaturalReview(raw),sum=p=>Object.values(p.initial_values).reduce((a,b)=>a+b,0);
 for(const id of Object.keys(raw.adjustments)){
  const p=review.resolve(profile(id)),s=openNaturalBalance(world,p);
  assert.equal(sum(p),224);assert.deepEqual(projectNaturalBalance(s).values,p.initial_values);assert.equal(Object.keys(p.initial_values).length,28);assert.equal(Object.isFrozen(p.initial_values),true);
 }
 const a=review.resolve(profile('machinery')),b=review.resolve(profile('moving'));
 assert.equal(a.initial_values.agility,7);assert.equal(a.initial_values.strength,9);assert.equal(b.initial_values.agility,9);assert.equal(b.initial_values.strength,7);
 assert.deepEqual(controlledStrikeRequirement({...world,natural_balance:openNaturalBalance(world,a)},'light'),{attribute:'Agility',minimum:8});
 assert.equal(controlledStrikeRequirement({...world,natural_balance:openNaturalBalance(world,b)},'light'),null);
 assert.equal(controlledStrikeRequirement({...world,natural_balance:openNaturalBalance(world,a)},'heavy'),null);
 raw.base_policy.initial_values.agility=0;raw.adjustments.moving.agility=99;
 assert.deepEqual(review.resolve(profile('moving')),b);
 assert.deepEqual(review.resolve(profile('moving',{name:'Another',alignment:'Hero',allocation:{'0:1':6}})),b);
 assert.deepEqual(review.resolve(profile('custom',{custom:'I was exceptionally strong'})),review.resolve(profile('custom')));
 assert.throws(()=>review.resolve(profile(),{strength:20}));assert.throws(()=>review.resolve({...profile(),age:18}));
});
test('reject incomplete, inflated, invalid and custom-text mappings',()=>{
 for(const mutate of [
  x=>delete x.adjustments.moving,x=>x.adjustments.machinery.strength=2,x=>x.adjustments.custom={strength:1,agility:-1},
  x=>x.adjustments.machinery={age:1,strength:-1},x=>x.adjustments.machinery={strength:3,agility:-3},
  x=>x.base_policy.initial_values.strength=20,x=>x.base_policy.initial_values.balance=0,x=>x.base_policy.version=7,
  x=>x.adjustments.machinery={},x=>x.adjustments.family={empathy:1.5,perception:-1.5},
  x=>x.extra=true,x=>x.adjustments[Symbol('unknown')]={}
 ]){const bad=backgroundReviewFixture();mutate(bad);assert.throws(()=>createBackgroundNaturalReview(bad));}
});
