// Numerical calibration review only. No gameplay imports, receipt admission or state writer.
import {createPilotMasteryReview,MAX_REVIEW_TICK} from './pilot_mastery_review.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
const read = name => JSON.parse(readFileSync(new URL('../data/abilities/'+name,import.meta.url),'utf8'));
const policy=read('pilot_mastery_calibration_v01.review.json');
const catalog=read('pilot_owner_rules_v03.review.json');
const MIN=60000, UNIT=4*MIN;
const mastery=createPilotMasteryReview(policy);
const {credits,tier}=mastery;
const available=(a,rank,coreCredit,techCredit)=>mastery.available(a.coreId,rank,coreCredit,techCredit);
const replayReview=(a,rank,slices)=>mastery.replay(a.coreId,rank,slices,{awakenedAtMs:0,asOfMs:MAX_REVIEW_TICK});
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
    assert.deepEqual(available(a,'S',30*UNIT-1,{[root]:15*UNIT,[branch]:15*UNIT-1}),[root,branch]);
    assert.deepEqual(available(a,'S',30*UNIT,{[root]:15*UNIT-1,[branch]:15*UNIT+1}),[root,branch]);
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

const a=policy.abilities[0], [root,branch,upgrade]=a.techniques.map(n=>n.id);
const slice=(id,technique,start,end,dayStart=0)=>({id,technique,start,end,dayStart});
test('reject peer impossible snapshots',()=>{
  assert.throws(()=>available(a,'F',1,{[upgrade]:1}));
  assert.throws(()=>available(a,'E',UNIT,{[branch]:UNIT}));
  assert.throws(()=>available(a,'E',30*UNIT,{}));
  assert.throws(()=>available(a,'E',30*UNIT,{[upgrade]:30*UNIT}));
});
test('historical order matters even for aggregates consistent at final threshold',()=>{
  const legitimate=[slice('r',root,0,15*MIN),slice('b',branch,15*MIN,30*MIN)];
  const impossible=[slice('b',branch,0,15*MIN),slice('r',root,15*MIN,30*MIN)];
  assert.deepEqual(replayReview(a,'E',legitimate).available,[root,branch,upgrade]);
  assert.throws(()=>replayReview(a,'E',impossible));
  assert.throws(()=>replayReview(a,'E',[slice('u',upgrade,0,30*MIN)]));
  assert.throws(()=>replayReview(a,'F',[...legitimate,slice('u',upgrade,30*MIN,31*MIN)]));
});
test('reject duplicate and overlapping day-sliced evidence',()=>{
  assert.throws(()=>replayReview(a,'E',[slice('r',root,0,MIN),slice('r',root,MIN,2*MIN)]));
  assert.throws(()=>replayReview(a,'E',[slice('r',root,0,MIN),slice('r2',root,MIN-1,2*MIN)]));
  assert.throws(()=>replayReview(a,'E',[slice('r',root,86399000,86401000)]));
});
test('one-minute drill only credits six actual five-second pulses, not reset intervals',()=>{
  const drill=(block,technique)=>Array.from({length:6},(_,i)=>slice('drill-'+block+'-'+i,technique,block*MIN+i*10000,block*MIN+i*10000+5000));
  const blocks=Array.from({length:60},(_,i)=>drill(i,root)).flat();
  const before=replayReview(a,'E',blocks.slice(0,119));
  assert.deepEqual(before.available,[root]);
  const first=replayReview(a,'E',blocks.slice(0,120));
  assert.equal(first.core,10*UNIT);assert.deepEqual(first.available,[root,branch]);
  const final=replayReview(a,'E',blocks);
  assert.equal(final.core,30*UNIT);assert.deepEqual(final.available,[root,branch,upgrade]);
  assert.deepEqual(replayReview(a,'F',blocks).available,[root,branch]);
});
test('day slices reset allowance only and retain previous mastery',()=>{
  const midnight=86400000;
  const r=replayReview(a,'E',[slice('first',root,midnight-180*MIN,midnight),slice('next',root,midnight,midnight+10*MIN,midnight)]);
  assert.equal(r.core,92.5*UNIT);assert.equal(r.totals[root],r.core);
});

test('replay is bounded by actual acquisition and visible time',()=>{
  const s=slice('use',root,1000,6000);
  const run=bounds=>mastery.replay(a.coreId,'E',[s],bounds);
  assert.equal(run({awakenedAtMs:1000,asOfMs:6000}).core,20000);
  for(const bounds of [{awakenedAtMs:1001,asOfMs:6000},{awakenedAtMs:0,asOfMs:5999},
    {awakenedAtMs:-1,asOfMs:6000},{awakenedAtMs:6000,asOfMs:1000},
    {awakenedAtMs:0,asOfMs:MAX_REVIEW_TICK+1},{awakenedAtMs:0,asOfMs:6000,extra:true},null])
    assert.throws(()=>run(bounds));
});
test('reject foreign core, malformed slices and unauthorised extra data',()=>{
  const bounds={awakenedAtMs:0,asOfMs:6000},s=slice('use',root,1000,6000);
  assert.throws(()=>mastery.replay('UNKNOWN','E',[s],bounds));
  assert.throws(()=>mastery.replay(policy.abilities[1].coreId,'E',[s],bounds));
  for(const evidence of [null,{},[null],[{...s,extra:true}],[{...s,end:Infinity}]])
    assert.throws(()=>mastery.replay(a.coreId,'E',evidence,bounds));
});
test('factory detaches admitted policy and returns a fresh result on each replay',()=>{
  const input=JSON.parse(JSON.stringify(policy)),m=createPilotMasteryReview(input);
  const s=slice('use',root,0,10*MIN),bounds={awakenedAtMs:0,asOfMs:10*MIN};
  input.abilities[0].techniques[1].coreFullCreditMinutes=0;
  const first=m.replay(a.coreId,'E',[s],bounds);
  assert.equal(first.core,10*UNIT);assert.deepEqual(first.available,[root,branch]);
  first.available.length=0;first.totals[root]=0;
  assert.deepEqual(m.replay(a.coreId,'E',[s],bounds),{core:10*UNIT,totals:{[root]:10*UNIT},available:[root,branch]});
  assert.deepEqual(m.replay(a.coreId,'E',[],bounds).available,[root]);
  assert.throws(()=>createPilotMasteryReview({...policy,runtimeAdmission:true}));
});
