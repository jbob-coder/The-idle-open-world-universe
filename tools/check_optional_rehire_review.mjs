import test from 'node:test';
import assert from 'node:assert/strict';
import {openB2EconomyReview,stageB2EconomyReview,economyChoices,economyDuration,economyBalance,assertB2OpeningFinance} from './b2_economy_review.mjs';
import {stageB2FixtureJobReapply} from './b2_employment_reapplication_review.mjs';
import {REHIRE_JOB_ROW,EMPLOYMENT_REHIRE_VERSION,validEmploymentRehireReceipt} from './b2_employment_exit.mjs';
const p={actor_id:'FIX-P',location_id:'LOC-0003',transit:null};
const world={version:'m1a-clock-review-v1',world_id:'M1A-FIX',epoch_id:'REHIRE-REVIEW',revision:0,now_ms:100000,player:p};
function game(){let state=openB2EconomyReview(world),now=world.now_ms,rev=0;return {get state(){return state},get now(){return now},get revision(){return rev},rows(on=true){return economyChoices(state,p,now,true,on).map(c=>c.row)},act(row,on=true){const end=now+economyDuration(row),result=stageB2EconomyReview(state,p,row,now,end,rev+1,null,true,on);state=result.state;now=end;rev++;return result.effects[0]},wait(ms){now+=ms;rev++},retryExpired(){const end=now+5000;state=stageB2FixtureJobReapply(state,p,now,end,rev+1).state;now=end;rev++}};}
const start=(g,n)=>{g.act('APPLY_JOB');g.act('ACCEPT_JOB');for(let i=0;i<n;i++)g.act('WORK_SHIFT');g.act('RESIGN_JOB');};
test('funded repeat employment: new agreement, same actual account and history',()=>{
 const g=game();start(g,2);const before=JSON.stringify(g.state),prior=g.state.worker.agreement;assert.equal(g.rows(false).includes(REHIRE_JOB_ROW),false);assert.ok(g.rows().includes(REHIRE_JOB_ROW));assert.equal(g.rows().includes('WORK_SHIFT'),false);
 assert.throws(()=>stageB2EconomyReview(g.state,p,REHIRE_JOB_ROW,g.now,g.now+5000,g.revision+1,null,true,false));assert.equal(JSON.stringify(g.state),before);
 assert.deepEqual(g.act(REHIRE_JOB_ROW),{kind:'job_rehire_offer',rate_minor_per_hour:1800,prior_payable_minor:0});
 const after=g.state;assert.deepEqual(after.ended_employment_history[0].agreement,prior);assert.deepEqual(after.worker.accounts,JSON.parse(before).worker.accounts);assert.deepEqual(after.worker.allocations,JSON.parse(before).worker.allocations);assert.deepEqual(after.worker.settlements,JSON.parse(before).worker.settlements);assert.equal(after.worker.agreement,null);assert.equal(g.rows().includes('WORK_SHIFT'),false);assert.equal(g.rows().includes(REHIRE_JOB_ROW),false);
 g.act('ACCEPT_JOB');assert.notEqual(g.state.worker.agreement.id,prior.id);assert.equal(g.state.worker.agreement.earned_minor,0);assert.equal(g.act('WORK_SHIFT').paid_minor,30);assert.equal(economyBalance(g.state).clean_minor,90);assert.equal(g.state.worker.allocations.length,3);assert.equal(g.state.worker.allocations.at(-1).agreement_id,g.state.worker.agreement.id);assertB2OpeningFinance(g.state);assert.deepEqual(g.state.ended_employment_history[0].agreement,prior);
});
test('unpaid wages stay recorded across two subsequent contracts, no fabricated income',()=>{
 const g=game();start(g,4);const old=g.state.worker.agreement;assert.equal(old.payable_minor,20);assert.equal(g.act(REHIRE_JOB_ROW).prior_payable_minor,20);g.act('ACCEPT_JOB');assert.deepEqual(g.act('WORK_SHIFT'),{kind:'work_wage',earned_minor:30,paid_minor:0,payable_minor:30});g.act('RESIGN_JOB');assert.equal(g.act(REHIRE_JOB_ROW).prior_payable_minor,50);g.act('ACCEPT_JOB');
 assert.equal(g.state.ended_employment_history.length,2);assert.deepEqual(g.state.ended_employment_history[0].agreement,old);assert.equal(g.state.ended_employment_history[1].agreement.payable_minor,30);assert.equal(economyBalance(g.state).clean_minor,100);assert.equal(new Set([...g.state.ended_employment_history.map(x=>x.agreement.id),g.state.worker.agreement.id]).size,3);assertB2OpeningFinance(g.state);
});
test('expired new offer uses existing recovery; location and clock gates apply',()=>{
 const g=game();start(g,1);const prior=g.state.worker.agreement;assert.equal(economyChoices(g.state,{...p,location_id:'LOC-0001'},g.now,true,true).some(c=>c.row===REHIRE_JOB_ROW),false);
 assert.equal(economyChoices(g.state,p,g.state.vacancy.closes_ms,true,true).some(c=>c.row===REHIRE_JOB_ROW),false);
 g.act(REHIRE_JOB_ROW);g.wait(60000);assert.equal(g.rows().includes('ACCEPT_JOB'),false);g.retryExpired();g.act('ACCEPT_JOB');assert.deepEqual(g.state.ended_employment_history[0].agreement,prior);assert.equal(g.state.employment_history.length,1);assertB2OpeningFinance(g.state);
});
test('receipt contract denies fabricated debt and wrong row/version',()=>{
 const r={source_row_id:REHIRE_JOB_ROW,content_version:EMPLOYMENT_REHIRE_VERSION,epoch_id:'REHIRE-REVIEW',start_ms:0,end_ms:5000,outcome:'completed',own_effects:[{kind:'job_rehire_offer',rate_minor_per_hour:1800,prior_payable_minor:20}],observed_facts:[],visible_counterparty_response:null,activity_view:null};assert.ok(validEmploymentRehireReceipt(r));for(const patch of [{content_version:'m1a-demo-v1'},{source_row_id:'APPLY_JOB'},{end_ms:6000},{outcome:'refused'},{own_effects:[{...r.own_effects[0],prior_payable_minor:-1}]}])assert.equal(validEmploymentRehireReceipt({...r,...patch}),false);
});
