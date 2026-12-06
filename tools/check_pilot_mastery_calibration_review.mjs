// Numerical calibration review only. No gameplay imports, receipt admission or state writer.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
const read = name => JSON.parse(readFileSync(new URL('../data/abilities/'+name,import.meta.url),'utf8'));
const policy=read('pilot_mastery_calibration_v01.review.json');
const catalog=read('pilot_owner_rules_v03.review.json');
const MIN=60000, UNIT=4*MIN;
function credits(priorMs,elapsedMs){
  assert(Number.isSafeInteger(priorMs)&&priorMs>=0&&priorMs<=86400000);
  assert(Number.isSafeInteger(elapsedMs)&&elapsedMs>=0&&priorMs+elapsedMs<=86400000);
  let total=0, lower=0;
  for(const band of policy.dailyBands){
    const upper=band.throughMinutes*MIN;
    total+=Math.max(0,Math.min(upper,priorMs+elapsedMs)-Math.max(lower,priorMs))*band.creditsPerMs;
    lower=upper;
  }
  return total;
}
function tier(value){
  assert(Number.isSafeInteger(value)&&value>=0);
  return policy.tiersFullCreditMinutes.filter(m=>value>=m*UNIT).length;
}
function available(a,rank,coreCredit,techCredit){
  const r=policy.ranks.indexOf(rank);
  assert(r>=0&&Number.isSafeInteger(coreCredit)&&coreCredit>=0);
  for(const [key,value] of Object.entries(techCredit)){
    assert(a.techniques.some(n=>n.id===key)&&Number.isSafeInteger(value)&&value>=0&&value<=coreCredit);
  }
  assert(Object.values(techCredit).reduce((x,y)=>x+y,0)<=coreCredit);
  const unlocked=new Set();
  for(let k=0;k<a.techniques.length;k++)for(const n of a.techniques){
    if(r>=policy.ranks.indexOf(n.minimumPotentialRank)&&coreCredit>=n.coreFullCreditMinutes*UNIT&&
       n.requires.every(id=>unlocked.has(id))&&Object.entries(n.priorTechniqueFullCreditMinutes).every(([id,m])=>(techCredit[id]??0)>=m*UNIT))unlocked.add(n.id);
  }
  return a.techniques.filter(n=>unlocked.has(n.id)).map(n=>n.id);
}
test('inactive, pinned catalog and seven separate rank and tier values',()=>{
  assert.equal(policy.runtimeAdmission,false);assert.equal(policy.status,'inactive_review_only');
  assert.equal(policy.source.catalogCommit,'67244ba8a6b27455933c7dc4471fb4447233c0a1');
  assert.deepEqual(policy.ranks,['F','E','D','C','B','A','S']);
  assert.deepEqual(policy.tiersFullCreditMinutes,[0,10,40,120,360,1080,3240]);
  assert.equal(policy.abilities.length,catalog.abilities.length);
  for(let i=0;i<catalog.abilities.length;i++){
    const a=policy.abilities[i],b=catalog.abilities[i];assert.equal(a.coreId,b.id);
    assert.deepEqual(a.techniques.map(n=>n.id),b.nodes.map(n=>n.id));
    for(let j=0;j<b.nodes.length;j++)assert.deepEqual(a.techniques[j].requires,b.nodes[j].requires);
  }
});
test('seven display tiers use inclusive exact boundaries',()=>{
  for(const [i,m] of policy.tiersFullCreditMinutes.entries()){assert.equal(tier(m*UNIT),i+1);if(i)assert.equal(tier(m*UNIT-1),i);}
  assert.equal(tier(9000*UNIT),7);
});
test('daily bands and full-day maximum',()=>{
  assert.equal(credits(0,30*MIN),30*UNIT);
  assert.equal(credits(30*MIN,60*MIN),30*UNIT);
  assert.equal(credits(90*MIN,90*MIN),22.5*UNIT);
  assert.equal(credits(0,86400000),82.5*UNIT);
  assert.equal(credits(180*MIN,60*MIN),0);
});
test('split and fractional interval credit is exact across every boundary',()=>{
  for(const boundary of [30,90,180]){
    const start=boundary*MIN-7;
    assert.equal(credits(start,15),credits(start,7)+credits(start+7,8));
  }
  const segments=[1,59999,1200000,1700031,3000000,5000000];
  let prior=0,total=0;
  for(const elapsed of segments){total+=credits(prior,elapsed);prior+=elapsed;}
  assert.equal(total,credits(0,prior));
});
test('daily reset applies to budget, not accumulated credit',()=>{
  const yesterday=credits(0,180*MIN),today=credits(0,10*MIN);
  assert.equal(yesterday+today,92.5*UNIT);
  assert.equal(credits(180*MIN,10*MIN),0);
});
test('invalid elapsed inputs are refused by arithmetic reference',()=>{
  for(const args of [[-1,1],[0,-1],[0,0.5],[86400000,1],[Infinity,1]])assert.throws(()=>credits(...args));
});
test('eligible evidence classes and explicit exclusions remain distinct',()=>{
  assert.deepEqual(policy.accounting.eligibleKinds,['everyday_use','training','instruction','combat']);
  assert.deepEqual(policy.accounting.eligibleOutcomes,['meaningful_success','meaningful_partial','meaningful_failure']);
  for(const k of ['ordinary_attribute_practice','passive_elapsed_time','inspection','canceled','duplicate','unmeaningful_repetition','locked_technique'])assert(policy.accounting.excluded.includes(k));
});
for(const a of policy.abilities){
  const [root,branch,upgrade]=a.techniques.map(n=>n.id);
  test(a.coreId+' all ranks start with basic only and exact branch threshold',()=>{
    for(const rank of policy.ranks){
      assert.deepEqual(available(a,rank,0,{}),[root]);
      assert.deepEqual(available(a,rank,10*UNIT-1,{[root]:10*UNIT-1}),[root]);
      assert.deepEqual(available(a,rank,10*UNIT,{[root]:10*UNIT}),[root,branch]);
    }
  });
  test(a.coreId+' distinct core and prior mastery gates; E permits upgrade, F does not',()=>{
    assert.deepEqual(available(a,'S',30*UNIT-1,{[root]:15*UNIT}),[root,branch]);
    assert.deepEqual(available(a,'S',30*UNIT,{[root]:15*UNIT-1}),[root,branch]);
    assert.deepEqual(available(a,'F',40*UNIT,{[root]:40*UNIT}),[root,branch]);
    for(const rank of policy.ranks.slice(1))assert.deepEqual(available(a,rank,30*UNIT,{[root]:15*UNIT,[branch]:15*UNIT}),[root,branch,upgrade]);
  });
  test(a.coreId+' scope, overcredit, and unknown rank fail closed in review calculation',()=>{
    assert.throws(()=>available(a,'SSS',0,{}));
    assert.throws(()=>available(a,'E',10*UNIT,{'foreign-node':1}));
    assert.throws(()=>available(a,'E',10*UNIT,{[root]:11*UNIT}));
    assert.throws(()=>available(a,'E',10*UNIT,{[root]:6*UNIT,[branch]:6*UNIT}));
  });
}
