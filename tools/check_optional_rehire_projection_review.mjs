import test from 'node:test';
import assert from 'node:assert/strict';
import {REHIRE_JOB_ROW} from './b2_employment_exit.mjs';
import {clockContentVersion} from './b2_m2_receipt_contract.mjs';
import {projectB2FinanceHistory} from './b2_finance_history.mjs';
import {resolveNovelPassage} from '../mobile/b2_novel.mjs';
const scope={world_id:'M1A-FIX',epoch_id:'REHIRE-REVIEW',actor_id:'FIX-P'};
const offer={kind:'job_offer',rate_minor_per_hour:1800},accept={kind:'job_accepted',rate_minor_per_hour:1800};
const rehire=n=>({kind:'job_rehire_offer',rate_minor_per_hour:1800,prior_payable_minor:n});
const wage=(paid,payable)=>({kind:'work_wage',earned_minor:30,paid_minor:paid,payable_minor:payable});
const rows=[['APPLY_JOB',offer],['ACCEPT_JOB',accept],...Array.from({length:3},()=>['WORK_SHIFT',wage(30,0)]),['WORK_SHIFT',wage(10,20)],['RESIGN_JOB',{kind:'job_resigned',payable_minor:20}],[REHIRE_JOB_ROW,rehire(20)],['ACCEPT_JOB',accept],['WORK_SHIFT',wage(0,30)],['RESIGN_JOB',{kind:'job_resigned',payable_minor:30}],[REHIRE_JOB_ROW,rehire(50)],['ACCEPT_JOB',accept]];
function frame(actions){let t=100000;const receipts=actions.map(([row,e],i)=>{const start=t;t+=row==='WORK_SHIFT'?60000:5000;return {...scope,receipt_id:'R-'+i,command_id:'C-'+i,source_choice_id:row+'-'+i,source_row_id:row,start_ms:start,end_ms:t,outcome:'completed',visible_event_ids:[],observed_facts:[],own_effects:[e],visible_counterparty_response:null,activity_view:null,resulting_public_head:{actor_visible_revision:i+1},content_version:clockContentVersion(row)};});return {view:{...scope,actor_visible_revision:receipts.length,now_ms:t,own_status:{credits:{clean_minor:100,dirty_minor:0}}},segments:receipts.map(r=>({text:'fallback',receipt_bytes:JSON.stringify(r)}))};}
const project=f=>projectB2FinanceHistory(f.view,f.segments,scope.epoch_id);
test('actor-visible debt survives rehire and later wages; no fabricated current balance',()=>{
 const f=frame(rows),result=project(f);assert.ok(result);assert.equal(result.earned_minor,150);assert.equal(result.paid_minor,100);assert.equal(result.last_reported_payable_minor,50);assert.equal(result.last_job_event,'job_accepted');assert.equal(result.work_actions,5);assert.equal(f.view.own_status.credits.clean_minor,100);
 const n=resolveNovelPassage(f.segments[7]);assert.equal(n.variant_id,'employment.rehire.offer.v1');assert.ok(n.text.startsWith('You receive'));assert.ok(n.text.includes('0.20 CR'));assert.equal(project(frame(rows.slice(0,8))).last_reported_payable_minor,20);
 const bad=frame(rows.map((r,i)=>i===7?[r[0],rehire(0)]:r));assert.equal(project(bad),null);
 const wrong=frame(rows);const r=JSON.parse(wrong.segments[7].receipt_bytes);r.content_version='m1a-demo-v1';wrong.segments[7].receipt_bytes=JSON.stringify(r);assert.equal(project(wrong),null);
});
