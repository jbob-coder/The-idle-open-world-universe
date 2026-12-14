// D02 design review ONLY. Actual ordinary M3/H1/natural reducer; paper armor is not runtime.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM3EncounterReview} from './m3_encounter_review.mjs';
import {createH1HealthReview} from './h1_health_review.mjs';
import {openNaturalBalance,advanceNaturalBalance} from './b2_training.mjs';
import {backgroundReviewFixture} from '../mobile/background_natural_review_fixture.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const H=createH1HealthReview(read('../data/health/h1_synthetic_policy.review.json'));
const d=read('../data/combat/m3_tactical_counter_native_fixture.review.json');
const epoch='E-0123456789abcdef0123456789abcdef';
const M=createM3EncounterReview(d,H,{expectedEpoch:epoch});
const people=[{actor_id:'FIX-P',current_hp:10,max_hp:10,initialization_id:'INIT-P'},{actor_id:'FIX-W',current_hp:10,max_hp:10,initialization_id:'INIT-W'}];
const eligible=people.map(p=>({actor_id:p.actor_id,allowed:true}));
const short=row=>row.replace('M3_TACTICAL_','');
const av=w=>({world_id:w.world_id,epoch_id:w.epoch_id,revision:w.revision,actor_id:'FIX-P',partner_id:'FIX-W',location_id:'LOC-0003',present:true,consented:true,contact_available:true});
function start(agility,balance){
 const p=backgroundReviewFixture().base_policy;p.initial_values.agility=agility;p.initial_values.balance=balance;p.initial_value=balance;
 const w={world_id:'M1A-FIX',epoch_id:epoch,revision:0,now_ms:86400000,player:{actor_id:'FIX-P',location_id:'LOC-0003',transit:null}};
 w.natural_balance=openNaturalBalance(w,p);
 return {w,e:M.open(w),h:H.open(w,people)};
}
function step(x,row){
 const before=JSON.stringify(x),w=x.w,end=w.now_ms+5000;
 const out=M.advance(w,x.e,x.h,{row_id:row,end_ms:end,availability:av(w),eligible});
 const natural=advanceNaturalBalance(w.natural_balance,{world_id:w.world_id,epoch_id:w.epoch_id,actor_id:'FIX-P',source_row_id:row,source_choice_id:row+'-'+w.revision,start_ms:w.now_ms,end_ms:end,resulting_public_head:{actor_visible_revision:w.revision+1}});
 assert.equal(JSON.stringify(x),before);
 return {w:{...w,revision:w.revision+1,now_ms:end,natural_balance:natural},e:out.encounter,h:out.health,out:out.outcome};
}
function enumerate(agility,balance){
 const entered=step(start(agility,balance),'M3_TACTICAL_ENTER'),complete=[],withdraw=[];
 function walk(x,trace){
  if(x.e.phase==='ended'){
   const row={trace,landed:trace.filter(t=>t.landed_strike).length,loss:10-H.ownHealth(x.w,x.h).health.current,injuries:H.ownInjuries(x.w,x.h).length,elapsed:x.w.now_ms-86400000};
   (x.e.ending==='completed'?complete:withdraw).push(row);return;
  }
  for(const c of M.choices(x.w,x.e,x.h,av(x.w))){
   const n=step(x,c.row_id);walk(n,[...trace,{...n.out}]);
  }
 }
 walk(entered,[]);
 return {complete,withdraw};
}
// Counterfactual only: one armor use on an already-eligible physical ordinary strike.
// Same offensive outcome, ceil(loss/2), conservative unchanged injury. No altered
// future admission, no H1 injection and no proposed canonical cooldown or values.
function paper(paths){
 return paths.flatMap(p=>p.trace.flatMap((t,i)=>t.action==='M3_TACTICAL_STRIKE'&&['light','heavy'].includes(t.threat)?[{slot:i,threat:t.threat,saving:t.own_hp_lost-Math.ceil(t.own_hp_lost/2),loss:p.loss-t.own_hp_lost+Math.ceil(t.own_hp_lost/2),landed:p.landed,injuries:p.injuries,sequence:p.trace.map(q=>short(q.action)).join('/')}]:[]));
}
const profiles=[[7,8],[8,8],[9,8],[12,8],[8,7]];
test('actual ordinary tactical frontier, authored scope and health consequences',()=>{
 for(const [a,b] of profiles){
  const x=enumerate(a,b),expected=(a<8?1:a>=12?3:2)*(b<8?1:2)*2;
  assert.equal(x.complete.length,expected);
  assert.ok(x.withdraw.length>0);
  assert.ok(x.complete.every(p=>p.elapsed===20000&&p.trace.length===3));
  assert.ok(x.complete.some(p=>p.loss===0&&p.injuries===0&&p.landed===0));
  assert.ok(x.withdraw.some(p=>p.elapsed===10000&&p.loss===0));
  assert.ok(x.complete.every(p=>p.loss===p.trace.reduce((n,t)=>n+t.own_hp_lost,0)));
  assert.ok(x.complete.every(p=>p.injuries===Number(p.trace.some(t=>t.threat==='heavy'&&t.action==='M3_TACTICAL_STRIKE'))));
  assert.equal(x.complete.some(p=>p.trace.some(t=>t.action==='M3_TACTICAL_COUNTER')),a>=12);
  assert.equal(x.complete.some(p=>p.trace.some(t=>t.threat==='heavy'&&t.landed_strike)),b>=8);
  assert.equal(x.complete.some(p=>p.trace.some(t=>t.threat==='light'&&t.landed_strike)),a>=8);
  console.log('D02_ACTUAL '+JSON.stringify({agility:a,balance:b,complete:x.complete.length,withdraw:x.withdraw.length,maxStrikes:Math.max(...x.complete.map(p=>p.landed)),minLossAtMax:Math.min(...x.complete.filter(p=>p.landed===Math.max(...x.complete.map(q=>q.landed))).map(p=>p.loss))}));
 }
});
test('paper armor only improves heavy strike; no timing tradeoff in current fixture',()=>{
 for(const [a,b] of profiles){
  const x=enumerate(a,b),p=paper(x.complete),useful=p.filter(q=>q.saving>0);
  assert.ok(p.filter(q=>q.threat==='light').every(q=>q.saving===0));
  assert.ok(useful.every(q=>q.threat==='heavy'&&q.saving===1));
  assert.equal(useful.length>0,b>=8);
  assert.ok(useful.every(q=>q.injuries===1));
  // In any full-offense path, the only useful activation is the same slot.
  assert.ok(useful.every(q=>q.slot===1));
  const max=Math.max(...x.complete.map(q=>q.landed));
  const ordinary=Math.min(...x.complete.filter(q=>q.landed===max).map(q=>q.loss));
  const armored=Math.min(ordinary,...p.filter(q=>q.landed===max).map(q=>q.loss));
  assert.equal(ordinary-armored,b>=8?1:0);
  console.log('D02_PAPER '+JSON.stringify({agility:a,balance:b,variants:p.length,useful:useful.length,maxStrikes:max,ordinaryLoss:ordinary,paperLoss:armored,choice:b>=8?'heavy-only':'none'}));
 }
});
