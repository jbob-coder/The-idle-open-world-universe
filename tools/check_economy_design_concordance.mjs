import test from 'node:test';
import assert from 'node:assert/strict';
import {openB2EconomyReview,economyBalance,economyChoices,stageB2EconomyReview,economyDuration} from './b2_economy_review.mjs';

const p={actor_id:'FIX-P',location_id:'LOC-0003',transit:null};
const w={version:'m1a-clock-h1-review-v1',world_id:'M1A-FIX',epoch_id:'TEST-E',now_ms:0,player:p};
const start=()=>({e:openB2EconomyReview(w),t:0,rev:0});
const step=(x,row)=>{
 const end=x.t+economyDuration(row);
 const result=stageB2EconomyReview(x.e,p,row,x.t,end,x.rev+1);
 return {e:result.state,t:end,rev:x.rev+1,effect:result.effects[0]};
};
const available=(x,row)=>economyChoices(x.e,p,x.t).some(c=>c.row===row);
const sum=e=>[e.worker.accounts.worker,e.worker.accounts.employer,e.shop.seller].flatMap(a=>a.lots).reduce((s,l)=>s+l.amount_minor,0);
const hired=()=>step(step(start(),'APPLY_JOB'),'ACCEPT_JOB');

test('finite clean wages, outstanding payable and stock remain conserved',()=>{
 let x=hired();assert.equal(available(x,'BUY_SUPPLY'),false);
 for(let i=0;i<6;i++)x=step(x,'WORK_SHIFT');
 assert.deepEqual(economyBalance(x.e),{clean_minor:100,dirty_minor:0});
 assert.equal(x.e.worker.agreement.earned_minor,180);
 assert.equal(x.e.worker.agreement.paid_minor,100);
 assert.equal(x.e.worker.agreement.payable_minor,80);
 for(let i=0;i<3;i++){
  x=step(x,'BUY_SUPPLY');assert.equal(x.effect.clean_spent_minor,20);
  assert.equal(x.effect.dirty_spent_minor,0);assert.equal(sum(x.e),100);
 }
 assert.deepEqual(x.e.shop.inventory,[{item_id:'ECO-SUPPLY',quantity:3}]);
 assert.equal(available(x,'BUY_SUPPLY'),false);
 assert.deepEqual(economyBalance(x.e),{clean_minor:40,dirty_minor:0});
});
test('synthetic dirty-only wage lot permits normal payment and retains provenance',()=>{
 let x=hired();
 // Inject a synthetic private funding class only in this detached stage test.
 // This does not create a live dirty income source or a valid canonical history.
 x.e.worker.accounts.employer.lots[0].class='dirty';
 x=step(x,'WORK_SHIFT');
 assert.deepEqual(economyBalance(x.e),{clean_minor:0,dirty_minor:30});
 assert.equal(available(x,'BUY_SUPPLY'),true);
 const before=JSON.stringify(x.e),y=step(x,'BUY_SUPPLY');
 assert.equal(JSON.stringify(x.e),before);
 assert.equal(y.effect.clean_spent_minor,0);
 assert.equal(y.effect.dirty_spent_minor,20);
 assert.deepEqual(economyBalance(y.e),{clean_minor:0,dirty_minor:10});
 assert.equal(y.e.shop.seller.lots[0].class,'dirty');
 assert.equal(y.e.shop.seller.lots[0].origin_event_id,'ECO-OPEN');
 assert.equal(sum(y.e),100);
 assert.equal(available(y,'BUY_SUPPLY'),false);
});
test('synthetic mixed lots retain existing clean-first allocation and conserve funds',()=>{
 const x=step(hired(),'WORK_SHIFT'),lot=x.e.worker.accounts.worker.lots[0];
 // Split an existing detached test balance; no actual ledger event is implied.
 lot.amount_minor=10;
 x.e.worker.accounts.worker.lots.unshift({...lot,id:'SYNTHETIC-DIRTY',class:'dirty',amount_minor:20});
 assert.equal(available(x,'BUY_SUPPLY'),true);
 const y=step(x,'BUY_SUPPLY');
 assert.equal(y.effect.clean_spent_minor,10);
 assert.equal(y.effect.dirty_spent_minor,10);
 assert.deepEqual(economyBalance(y.e),{clean_minor:0,dirty_minor:10});
 assert.deepEqual(y.e.shop.seller.lots.map(l=>[l.class,l.amount_minor]),[['clean',10],['dirty',10]]);
 assert.equal(sum(y.e),100);
 assert.deepEqual(y.e.shop.inventory,[{item_id:'ECO-SUPPLY',quantity:1}]);
 assert.equal(available(y,'BUY_SUPPLY'),false);
});
