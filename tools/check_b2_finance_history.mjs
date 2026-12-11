import test from 'node:test';
import assert from 'node:assert/strict';
import {createNarrativePlayerFlow} from './narrative_player_flow.mjs';
import {projectB2FinanceHistory} from './b2_finance_history.mjs';
const scope={world_id:'M1A-FIX',epoch_id:'ECO-DAY-REVIEW',actor_id:'FIX-P'};
function frame(actions,credits={clean_minor:10,dirty_minor:0}){
 let t=100000;
 const receipts=actions.map(([row,duration,effects],i)=>{const start=t;t+=duration;return {...scope,receipt_id:'R-'+i,command_id:'C-'+i,source_choice_id:row+'-'+i,source_row_id:row,start_ms:start,end_ms:t,outcome:'completed',visible_event_ids:[],observed_facts:[],own_effects:effects,visible_counterparty_response:null,activity_view:null,resulting_public_head:{actor_visible_revision:i+1},content_version:'m1a-demo-v1'};});
 return {receipts,view:{...scope,version:'ActorViewM1A-v1',actor_visible_revision:receipts.length,now_ms:t,calendar_version:'gregorian-ms-v1',display_date:'Review date',location:{anchor_id:'LOC-0003',label:'Building lobby'},own_status:credits===null?{}:{credits},visible_facts:[],known_capabilities:[],active_activity:null,choices:[]}};
}
const actions=[['APPLY_JOB',5000,[{kind:'job_offer',rate_minor_per_hour:1800}]],['ACCEPT_JOB',5000,[{kind:'job_accepted',rate_minor_per_hour:1800}]],['WORK_SHIFT',60000,[{kind:'work_wage',earned_minor:30,paid_minor:30,payable_minor:0}]],['BUY_SUPPLY',5000,[{kind:'purchase',item_id:'ECO-SUPPLY',quantity:1,currency:'CR',unit_price_minor:20,clean_spent_minor:20,dirty_spent_minor:0}]]];
async function load(f){
 const flow=createNarrativePlayerFlow({gateway:{readView:async()=>f.view,readFrame:async()=>f,submit:async()=>{throw Error('read only')},reconcile:async()=>{throw Error('read only')}},newCommandId:()=>{throw Error('read only')}});
 await flow.refresh();return flow.state();
}
const project=s=>projectB2FinanceHistory(s.view,s.segments,scope.epoch_id);
test('actual controller committed frame provides wage and purchase history without changing balance',async()=>{
 const f=frame(actions),before=JSON.stringify(f),s=await load(f),p=project(s);
 assert.equal(p.last_job_event,'job_accepted');assert.equal(p.rate_minor_per_hour,1800);assert.equal(p.work_actions,1);
 assert.equal(p.earned_minor,30);assert.equal(p.paid_minor,30);assert.equal(p.last_reported_payable_minor,0);assert.equal(p.clean_spent_minor,20);
 assert.deepEqual(p.purchases,[{item_id:'ECO-SUPPLY',quantity:1,spent_minor:20}]);assert.equal(s.view.own_status.credits.clean_minor,10);
 assert.deepEqual(project(await load(f)),p);assert.equal(JSON.stringify(f),before);
});
test('unknown finances differs from admitted empty receipt history',async()=>{
 assert.equal(project(await load(frame([],null))),null);
 const p=project(await load(frame([],{clean_minor:0,dirty_minor:0})));assert.equal(p.earned_minor,0);assert.equal(p.last_reported_payable_minor,null);assert.deepEqual(p.purchases,[]);
});
test('multiple work and purchase receipts aggregate recorded quantities, not inventory',async()=>{
 const p=project(await load(frame([...actions,...actions.slice(2)])));assert.equal(p.work_actions,2);assert.equal(p.paid_minor,60);assert.equal(p.clean_spent_minor,40);assert.equal(p.purchases[0].quantity,2);
 assert.ok(Object.isFrozen(p)&&Object.isFrozen(p.purchases)&&Object.isFrozen(p.purchases[0]));assert.equal(Object.hasOwn(p,'inventory'),false);
});
test('wrong epoch, truncated and duplicated history are not presented',async()=>{
 const s=await load(frame(actions));assert.equal(projectB2FinanceHistory(s.view,s.segments,'OTHER'),null);assert.equal(projectB2FinanceHistory(s.view,s.segments),null);
 assert.equal(projectB2FinanceHistory(s.view,s.segments.slice(1),scope.epoch_id),null);
 const dup=[...s.segments];dup[3]=dup[2];assert.equal(projectB2FinanceHistory(s.view,dup,scope.epoch_id),null);
});
test('economy effect on unrelated action or contradictory outcome is denied by projection',async()=>{
 const wrong=frame([['WAIT',5000,actions[0][2]]]);assert.equal(project(await load(wrong)),null);
 const refused=frame(actions);refused.receipts[3].outcome='refused';assert.equal(project(await load(refused)),null);
});
test('paid and payable are separate facts, no assumed payment or current job status',async()=>{
 const s=await load(frame([['WORK_SHIFT',60000,[{kind:'work_wage',earned_minor:30,paid_minor:0,payable_minor:30}]]],{clean_minor:0,dirty_minor:0}));const p=project(s);
 assert.equal(p.earned_minor,30);assert.equal(p.paid_minor,0);assert.equal(p.last_reported_payable_minor,30);assert.equal(p.last_job_event,null);
});
