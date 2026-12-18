import test from 'node:test';
import assert from 'node:assert/strict';
import * as old from './natural_attributes_v10.mjs';
import * as next from './natural_attributes_v11.mjs';
const requirement=(id,minimum=1)=>({kind:'minimum',attribute_id:id,minimum});
test('V11 keeps exactly fourteen stable values, and retires Empathy only',()=>{
 assert.equal(next.NATURAL_SCHEMA,11);
 assert.equal(old.NATURAL_SCHEMA,10);
 assert.equal(old.NATURAL_IDS.length,15);
 assert.equal(next.NATURAL_IDS.length,14);
 assert.deepEqual(next.NATURAL_IDS,old.NATURAL_IDS.filter(id=>id!=='empathy'));
 assert.deepEqual(next.NATURAL_GROUPS.social,['charisma','leadership','deception','intimidation']);
 assert.deepEqual(next.RETIRED_IDS,[...old.RETIRED_IDS,'empathy']);
 assert.equal(new Set([...next.NATURAL_IDS,...next.RETIRED_IDS]).size,28);
 assert.ok(Object.isFrozen(next.NATURAL_IDS));
 assert.ok(Object.isFrozen(next.NATURAL_GROUPS.social));
});
test('fresh sheets are all-one, immutable, and cannot contain Empathy',()=>{
 const v=next.freshNaturalValues();
 assert.equal(Object.keys(v).length,14);assert.ok(Object.isFrozen(v));
 assert.ok(Object.values(v).every(x=>x===1));assert.ok(next.validNaturalValues(v));
 assert.equal(next.validNaturalValues({...v,empathy:1}),false);
 assert.equal(next.validNaturalValues(old.freshNaturalValues()),false);
 assert.equal(old.validNaturalValues(v),false);
 for(const id of next.NATURAL_IDS){
  assert.equal(next.validNaturalValues({...v,[id]:20}),true);
  for(const invalid of [0,21,1.5,null,'1',NaN])assert.equal(next.validNaturalValues({...v,[id]:invalid}),false);
  const missing={...v};delete missing[id];assert.equal(next.validNaturalValues(missing),false);
 }
});
test('every retained stat has preserved threshold semantics at every rank',()=>{
 for(const id of next.NATURAL_IDS)for(let rank=1;rank<=20;rank++)for(let minimum=1;minimum<=20;minimum++){
  const nv={...next.freshNaturalValues(),[id]:rank};
  const ov={...old.freshNaturalValues(),[id]:rank};
  assert.equal(next.evaluateNaturalRequirement(nv,requirement(id,minimum)),rank>=minimum);
  assert.equal(next.evaluateNaturalRequirement(nv,requirement(id,minimum)),old.evaluateNaturalRequirement(ov,requirement(id,minimum)));
 }
});
test('retired Empathy and other retired IDs fail closed even within groups',()=>{
 const v=next.freshNaturalValues();
 for(const id of next.RETIRED_IDS){
  assert.throws(()=>next.evaluateNaturalRequirement(v,requirement(id)),/invalid natural minimum/);
  for(const kind of ['all','any'])assert.throws(()=>next.evaluateNaturalRequirement(v,{kind,conditions:[{kind:'always'},requirement(id)]}),/invalid natural minimum/);
 }
 assert.throws(()=>next.selectNaturalOutcome(v,[{outcome_id:'obsolete',requirement:requirement('empathy',5)},{outcome_id:'fallback',requirement:{kind:'always'}}]),/invalid natural minimum/);
 assert.equal(old.evaluateNaturalRequirement({...old.freshNaturalValues(),empathy:5},requirement('empathy',5)),true);
});
test('normal V10 preflight retains other stats and immutable exact source',()=>{
 for(const kind of ['player','npc']){
  const v={...old.freshNaturalValues(),strength:kind==='player'?4:8,leadership:3};
  const original=JSON.stringify(v);const result=next.stageV10NaturalValues(v);
  assert.equal(result.ready,true);assert.equal(result.schema,11);
  assert.ok(next.validNaturalValues(result.active));assert.equal(Object.hasOwn(result.active,'empathy'),false);
  assert.equal(result.active.strength,v.strength);assert.equal(result.active.leadership,3);
  assert.deepEqual(result.legacy,v);assert.equal(JSON.stringify(v),original);
  assert.ok(Object.isFrozen(result.legacy));assert.ok(Object.isFrozen(result.active));
 }
});
test('invested Empathy blocks conversion instead of deleting or reassigning historic value',()=>{
 for(let empathy=2;empathy<=20;empathy++){
  const oldSheet={...old.freshNaturalValues(),empathy,strength:6};
  const c=next.stageV10NaturalValues(oldSheet);
  assert.equal(c.ready,false);assert.deepEqual(c.retiredNonBaseline,['empathy']);
  assert.equal(c.legacy.empathy,empathy);assert.equal(c.legacy.strength,6);
  assert.equal(Object.hasOwn(c,'active'),false);
  assert.deepEqual(c.legacy,oldSheet);
 }
 for(const bad of [null,{},next.freshNaturalValues(),{...old.freshNaturalValues(),empathy:0}])assert.throws(()=>next.stageV10NaturalValues(bad),/invalid V10/);
});
test('older 28-stat preflight preserves full history and flags nonbaseline Empathy',()=>{
 const old28=Object.fromEntries([...old.NATURAL_IDS,...old.RETIRED_IDS].map(id=>[id,1]));
 const valid=next.stageLegacyNaturalValues(old28);assert.ok(valid.ready);assert.equal(valid.schema,11);assert.deepEqual(valid.legacy,old28);
 assert.equal(Object.hasOwn(valid.active,'empathy'),false);
 const invested=next.stageLegacyNaturalValues({...old28,empathy:8});
 assert.equal(invested.ready,false);assert.deepEqual(invested.retiredNonBaseline,['empathy']);assert.equal(invested.legacy.empathy,8);
});
test('HP and authored outcomes remain unchanged for retained stats',()=>{
 for(let i=1;i<=20;i++)assert.equal(next.naturalMaxHp(i),old.naturalMaxHp(i));
 const variants=[{outcome_id:'advanced',requirement:requirement('intelligence',5)},{outcome_id:'basic',requirement:{kind:'always'}}];
 assert.equal(next.selectNaturalOutcome(next.freshNaturalValues(),variants),'basic');
 assert.equal(next.selectNaturalOutcome({...next.freshNaturalValues(),intelligence:5},variants),'advanced');
});
