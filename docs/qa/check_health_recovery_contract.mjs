// HC-v0.2 test-only oracle: synthetic inputs, not production policy or authority.
import test from 'node:test';
import assert from 'node:assert/strict';
const initial=()=>({world:'W',epoch:'E1',actor:'P',policy:'fixture',revision:0,hp:0,max:10,through:0,stock:2,injuries:[{id:'A',site:'leg',kind:'fixture',limits:['sprint'],resolved:false},{id:'B',site:'leg',kind:'fixture',limits:['sprint'],resolved:false}],receipts:[]});
const copy=x=>JSON.parse(JSON.stringify(x));
const limits=s=>[...new Set(s.injuries.filter(i=>!i.resolved).flatMap(i=>i.limits))].sort();
const request=(s,id,fields)=>({world:s.world,epoch:s.epoch,actor:s.actor,policy:s.policy,revision:s.revision,id,...fields});
const check=(ok)=>{if(!ok)throw Error('rejected');};
// Test-only coordinator input for the uncovered suffix, not a request field.
function stage(s,q,worldTick,allowCommit=true,fixtureEligible=true){
 check(q.world===s.world&&q.epoch===s.epoch&&q.actor===s.actor&&q.policy===s.policy);
 const previous=s.receipts.find(r=>r.id===q.id);
 if(previous){check(previous.payload===JSON.stringify(q));return {state:s,receipt:previous};}
 check(typeof q.id==='string'&&q.id.length>0&&q.revision===s.revision);
 check(Number.isSafeInteger(worldTick)&&worldTick>=s.through);
 const next=copy(s);let gain=0,spent=0;
 if(q.kind==='natural'||q.kind==='rest'){
  check([q.start,q.end].every(Number.isSafeInteger)&&q.start>=0&&q.end>=q.start&&q.end<=worldTick&&q.start<=s.through);
  const uncovered=Math.max(0,q.end-s.through);
  // Test-only fixture: one point per unit; no distinct rest bonus.
  check(typeof fixtureEligible==='boolean');
  gain=fixtureEligible?Math.min(s.max-s.hp,uncovered):0;
  next.hp+=gain;next.through=Math.max(s.through,q.end);
 }else if(q.kind==='treat'){
  check(s.through===worldTick);
  const injury=next.injuries.find(i=>i.id===q.target&&!i.resolved);
  check(injury&&injury.site==='leg'&&injury.kind==='fixture'&&q.treatment==='fixture-care'&&q.completed===true&&s.stock>=1);
  injury.resolved=true;next.stock--;spent=1;
 }else if(q.kind==='damage'){
  check(s.through===worldTick);
  check(Number.isSafeInteger(q.amount)&&q.amount>=0&&q.amount<=s.hp);next.hp-=q.amount;
 }else check(false);
 check(allowCommit); // simulated CAS refusal, not a database test
 next.revision++;
 const receipt={id:q.id,payload:JSON.stringify(q),gain,spent};
 next.receipts.push(receipt);return {state:next,receipt};
}
test('overlapping recovery and rest share one cursor; replay and contained interval add nothing',()=>{
 const s=initial();s.max=30;
 const q=request(s,'n',{kind:'natural',start:0,end:10});
 const a=stage(s,q,10);
 const b=stage(a.state,request(a.state,'r',{kind:'rest',start:5,end:15}),15);
 assert.equal(a.receipt.gain,10);assert.equal(b.receipt.gain,5);assert.equal(b.state.hp,15);assert.equal(b.state.through,15);
 const retry=stage(b.state,q,15);assert.equal(retry.state,b.state);assert.deepEqual(retry.receipt,a.receipt);
 const c=stage(b.state,request(b.state,'c',{kind:'natural',start:2,end:9}),15);
 assert.equal(c.receipt.gain,0);assert.equal(c.state.through,15);assert.equal(c.state.hp,15);
 assert.equal(s.hp,0);assert.equal(s.receipts.length,0);
});
test('full HP still consumes time coverage; damage cannot resurrect previously covered healing',()=>{
 const s=initial();s.hp=10;
 const a=stage(s,request(s,'n',{kind:'natural',start:0,end:10}),10);
 assert.equal(a.receipt.gain,0);assert.equal(a.state.through,10);
 const b=stage(a.state,request(a.state,'d',{kind:'damage',amount:4}),10);
 const c=stage(b.state,request(b.state,'r',{kind:'rest',start:0,end:10}),10);
 assert.equal(c.state.hp,6);assert.equal(c.receipt.gain,0);
 assert.throws(()=>stage(c.state,request(c.state,'gap',{kind:'natural',start:11,end:12}),12),/rejected/);
 assert.throws(()=>stage(c.state,request(c.state,'future',{kind:'natural',start:10,end:12}),11),/rejected/);
 assert.throws(()=>stage(c.state,request(c.state,'reverse',{kind:'natural',start:10,end:9}),11),/rejected/);
});
test('overlapping functional restrictions outlive the first treatment',()=>{
 const s=initial();s.hp=10;assert.deepEqual(limits(s),['sprint']);
 const q=request(s,'a',{kind:'treat',target:'A',treatment:'fixture-care',completed:true});
 const a=stage(s,q,0);assert.deepEqual(limits(a.state),['sprint']);assert.equal(a.state.stock,1);assert.equal(a.receipt.spent,1);
 assert.equal(stage(a.state,q,0).state,a.state);
 const b=stage(a.state,request(a.state,'b',{kind:'treat',target:'B',treatment:'fixture-care',completed:true}),0);
 assert.deepEqual(limits(b.state),[]);assert.equal(b.state.stock,0);assert.equal(b.state.hp,10);
 assert.equal(s.stock,2);assert.equal(s.injuries[0].resolved,false);
});
test('invalid treatment and simulated CAS refusal leave source untouched',()=>{
 const s=initial(),before=JSON.stringify(s),q=request(s,'a',{kind:'treat',target:'A',treatment:'fixture-care',completed:true});
 for(const bad of [{...q,target:'missing'},{...q,treatment:'unsupported'},{...q,completed:false}]){
  assert.throws(()=>stage(s,bad,0),/rejected/);assert.equal(JSON.stringify(s),before);
 }
 assert.throws(()=>stage(s,q,0,false),/rejected/);assert.equal(JSON.stringify(s),before);
 const empty={...s,stock:0};assert.throws(()=>stage(empty,q,0),/rejected/);assert.equal(empty.stock,0);assert.deepEqual(limits(empty),['sprint']);
});
test('foreign identity, stale revisions and divergent retry reject without mutation',()=>{
 const s=initial(),q=request(s,'n',{kind:'natural',start:0,end:1}),a=stage(s,q,1),before=JSON.stringify(a.state);
 for(const bad of [{...q,world:'X'},{...q,actor:'N'},{...q,epoch:'E0'},{...q,policy:'other'},{...q,end:0},{...q,id:'different'}]){
  assert.throws(()=>stage(a.state,bad,1),/rejected/);assert.equal(JSON.stringify(a.state),before);
 }
 assert.equal(stage(a.state,q,1).state,a.state);
});

test('damage at a later tick requires preceding coverage; no retroactive healing',()=>{
 const s=initial();s.hp=10;
 const before=JSON.stringify(s);
 const d=request(s,'d',{kind:'damage',amount:4});
 assert.throws(()=>stage(s,d,10),/rejected/);
 assert.equal(JSON.stringify(s),before);
 const a=stage(s,request(s,'n',{kind:'natural',start:0,end:10}),10);
 const q=request(a.state,'d',{kind:'damage',amount:4});
 const b=stage(a.state,q,10);
 assert.equal(b.state.hp,6);
 const c=stage(b.state,request(b.state,'old',{kind:'rest',start:0,end:10}),10);
 assert.equal(c.receipt.gain,0);assert.equal(c.state.hp,6);
 const e=stage(c.state,request(c.state,'new',{kind:'natural',start:10,end:11}),11);
 assert.equal(e.state.hp,7);
 const retry=stage(e.state,q,11);
 assert.equal(retry.state,e.state);assert.deepEqual(retry.receipt,b.receipt);
});
test('treatment at a later tick requires coverage before inventory or limitations change',()=>{
 const s=initial(),before=JSON.stringify(s);
 const fields={kind:'treat',target:'A',treatment:'fixture-care',completed:true};
 assert.throws(()=>stage(s,request(s,'care',fields),10),/rejected/);
 assert.equal(JSON.stringify(s),before);
 const a=stage(s,request(s,'n',{kind:'natural',start:0,end:10}),10);
 const q=request(a.state,'care',fields),b=stage(a.state,q,10);
 assert.equal(b.state.stock,1);assert.deepEqual(limits(b.state),['sprint']);
 assert.equal(b.state.injuries[0].resolved,true);assert.equal(b.state.injuries[1].resolved,false);
 assert.equal(stage(b.state,q,10).state,b.state);
});

test('ineligible fixture time advances coverage without granting or banking HP',()=>{
 const s=initial();s.hp=4;
 const q=request(s,'ineligible',{kind:'natural',start:0,end:3});
 const a=stage(s,q,3,true,false);
 assert.equal(a.state.through,3);
 assert.equal(a.receipt.gain,0);
 assert.equal(a.state.hp,4);
 const b=stage(a.state,request(a.state,'after',{kind:'rest',start:2,end:5}),5);
 assert.equal(b.state.through,5);
 assert.equal(b.receipt.gain,2);
 assert.equal(b.state.hp,6);
 assert.equal(stage(b.state,q,5).receipt.gain,0);
});
