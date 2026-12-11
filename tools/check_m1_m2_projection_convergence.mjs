import test from 'node:test';
import assert from 'node:assert/strict';
import {projectB2FinanceHistory} from './b2_finance_history.mjs';
import {projectB2DailyActivity} from './b2_daily_activity_candidate.mjs';
const scope={world_id:'M1A-FIX',epoch_id:'MIX-REVIEW',actor_id:'FIX-P'};
function mixed(){
 const actions=[
 ['TRAVEL',5000,{kind:'arrival',location_label:'Upper-floor landing'}],
 ['TRAVEL',5000,{kind:'arrival',location_label:'Building lobby'}],
 ['APPLY_JOB',5000,{kind:'job_offer',rate_minor_per_hour:1800}],
 ['ACCEPT_JOB',5000,{kind:'job_accepted',rate_minor_per_hour:1800}],
 ['WORK_SHIFT',60000,{kind:'work_wage',earned_minor:30,paid_minor:30,payable_minor:0}],
 ['BUY_SUPPLY',5000,{kind:'purchase',item_id:'ECO-SUPPLY',quantity:1,currency:'CR',unit_price_minor:20,clean_spent_minor:20,dirty_spent_minor:0}],
 ['RETURN',5000,{kind:'arrival',location_label:'Upper-floor landing'}],
 ['M2_INSPECT',5000,{kind:'inspected',fragment:'F-1'}],
 ['M2_CLAIM',5000,{kind:'claim',fragment:'F-1'}],
 ['M2_ACTIVATE',5000,{kind:'awakened',fragment:'F-1',core:'AB-00001',potential:'E',basicUnderstanding:true}],
 ['WAIT',5000,null]];
 let t=86400000-92000;
 return actions.map(([row,duration,e],i)=>{const start=t;t+=duration;return {...scope,receipt_id:'R-'+i,command_id:'C-'+i,source_choice_id:row+'-'+i,source_row_id:row,start_ms:start,end_ms:t,outcome:'completed',visible_event_ids:[],observed_facts:row==='M2_INSPECT'?[{fact_id:'FACT-1',source_id:'F-1',as_of_ms:t}]:[],own_effects:e?[e]:[],visible_counterparty_response:null,activity_view:null,resulting_public_head:{actor_visible_revision:i+1},content_version:row.startsWith('M2_')?'m2-awakening-review-v1':'m1a-demo-v1'};});
}
const frame=(rs,lobby=false)=>({view:{...scope,now_ms:rs.at(-1).end_ms,actor_visible_revision:rs.length,own_status:{credits:{clean_minor:10,dirty_minor:0}},choices:[],location:lobby?{anchor_id:'LOC-0003',label:'Building lobby'}:{anchor_id:'LOC-0002',label:'Upper-floor landing'}},segments:rs.map(r=>({receipt_bytes:JSON.stringify(r)}))});
const report=(fn,rs,lobby=false)=>{const f=frame(rs,lobby);return fn(f.view,f.segments,scope.epoch_id)};
function cases(){
 const rs=mixed(),before=report(projectB2FinanceHistory,rs.slice(0,6),true),after=report(projectB2FinanceHistory,rs),a=report(projectB2DailyActivity,rs);
 const wrong=rs.map(r=>({...r}));wrong[7].content_version='m1a-demo-v1';
 const wrong2=rs.map(r=>({...r}));wrong2[2].content_version='m2-awakening-review-v1';
 return [
 ['finance preserved',!!before&&!!after&&JSON.stringify(before)===JSON.stringify(after)],
 ['paid',after?.paid_minor===30],['spent',after?.clean_spent_minor===20],['purchase',after?.purchases[0]?.quantity===1],
 ['activity available',!!a],['awakening',a?.total.awakening_ms===15000],['movement',a?.total.movement_ms===15000],['employment',a?.total.employment_ms===10000],['work',a?.total.work_ms===60000],['purchase time',a?.total.purchase_ms===5000],['wait',a?.total.wait_ms===5000],['total',a?.total.recorded_ms===110000],['midnight split',a?.recent_days.at(-2)?.awakening_ms===2000&&a?.today.awakening_ms===13000],
 ['wrong M2 version finance',report(projectB2FinanceHistory,wrong)===null],['wrong M2 version activity',report(projectB2DailyActivity,wrong)===null],['wrong M1 version finance',report(projectB2FinanceHistory,wrong2)===null],['wrong M1 version activity',report(projectB2DailyActivity,wrong2)===null],['no natural practice grant',a?.total.practice_ms===0],['reopen projection',JSON.stringify(report(projectB2DailyActivity,JSON.parse(JSON.stringify(rs))))===JSON.stringify(a)]];
}

test('mixed M1/M2 projection preserves committed financial history and partitions time',()=>{for(const [name,pass] of cases())assert.equal(pass,true,name);});
