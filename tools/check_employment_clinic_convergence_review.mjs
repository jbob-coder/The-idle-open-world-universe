import test from 'node:test';
import assert from 'node:assert/strict';
import {clockContentVersion,clinicTreatmentRow,clinicTreatmentVersion} from './b2_m2_receipt_contract.mjs';
import {RESIGN_JOB_ROW,EMPLOYMENT_EXIT_VERSION} from './b2_employment_exit.mjs';
import {projectB2FinanceHistory} from './b2_finance_history.mjs';
import {resolveNovelPassage} from '../mobile/b2_novel.mjs';
import {catalogRows,filterCatalog,canSelectCatalogRow,shortcutRows,actionTimeLabel} from '../mobile/scoped_action_catalog.mjs';
const scope={world_id:'M1A-FIX',epoch_id:'A07-CLINIC-REVIEW',actor_id:'FIX-P'};
test('resignation and medical treatment preserve distinct versions and shared financial history',()=>{
 const effects=[['APPLY_JOB',5000,{kind:'job_offer',rate_minor_per_hour:1800}],['ACCEPT_JOB',5000,{kind:'job_accepted',rate_minor_per_hour:1800}],['WORK_SHIFT',60000,{kind:'work_wage',earned_minor:30,paid_minor:30,payable_minor:0}],['WORK_SHIFT',60000,{kind:'work_wage',earned_minor:30,paid_minor:30,payable_minor:0}],['WORK_SHIFT',60000,{kind:'work_wage',earned_minor:30,paid_minor:30,payable_minor:0}],['WORK_SHIFT',60000,{kind:'work_wage',earned_minor:30,paid_minor:10,payable_minor:20}],[RESIGN_JOB_ROW,5000,{kind:'job_resigned',payable_minor:20}],[clinicTreatmentRow,30000,{kind:'clinic_treatment',paid_minor:25,clean_spent_minor:25,dirty_spent_minor:0,hp_restored:3}]];
 let now=1000;const receipts=effects.map(([row,duration,effect],i)=>{const start_ms=now;now+=duration;return {...scope,receipt_id:'RCPT-'+i,command_id:'CMD-'+i,source_choice_id:row+'-'+i,source_row_id:row,start_ms,end_ms:now,outcome:'completed',visible_event_ids:['FIX-PLAYER-'+(i+1)],observed_facts:[],own_effects:[effect],visible_counterparty_response:null,activity_view:null,resulting_public_head:{actor_visible_revision:i+1},content_version:clockContentVersion(row)};});
 const segments=receipts.map(r=>({receipt_bytes:JSON.stringify(r),text:'fallback'}));
 const view={...scope,actor_visible_revision:receipts.length,now_ms:now,own_status:{credits:{clean_minor:75,dirty_minor:0}}};
 assert.equal(clockContentVersion(RESIGN_JOB_ROW),EMPLOYMENT_EXIT_VERSION);assert.equal(clockContentVersion(clinicTreatmentRow),clinicTreatmentVersion);
 const finance=projectB2FinanceHistory(view,segments,scope.epoch_id);assert.ok(finance);assert.equal(finance.last_job_event,'job_resigned');assert.equal(finance.earned_minor,120);assert.equal(finance.paid_minor,100);assert.equal(finance.last_reported_payable_minor,20);assert.equal(finance.medical_spent_minor,25);assert.equal(finance.clean_spent_minor,25);assert.equal(finance.work_actions,4);assert.deepEqual(finance.purchases,[]);
 assert.match(resolveNovelPassage(segments[6]).text,/^You resign.*0\.20 CR/);assert.match(resolveNovelPassage(segments[7]).text,/^You receive treatment/);
 for(const i of [6,7]){const bad=segments.map(x=>({...x}));const r=JSON.parse(bad[i].receipt_bytes);r.own_effects[0][i===6?'payable_minor':'paid_minor']=i===6?19:24;bad[i].receipt_bytes=JSON.stringify(r);assert.equal(projectB2FinanceHistory(view,bad,scope.epoch_id),null);}
});
test('resignation belongs to Work and trade while health and event choices remain unchanged',()=>{
 const view={revision:5,choices:[{id:'RESIGN_JOB-5',label:'Resign from the maintenance job',expected_duration_ms:5000},{id:'CLINIC_TREAT_HP-5',label:'Receive treatment — 0.25 CR',expected_duration_ms:30000},{id:'INCIDENT_CLEAR-5',label:'Clear the passage',expected_duration_ms:5000},{id:'RETURN-5',label:'Return'},{id:'WAIT-5',label:'Wait'}]};
 const rows=catalogRows(view);assert.equal(rows.length,5);assert.equal(filterCatalog(rows,{category:'Work and trade'})[0].id,'RESIGN_JOB-5');assert.equal(filterCatalog(rows,{category:'Health'})[0].id,'CLINIC_TREAT_HP-5');assert.equal(filterCatalog(rows,{category:'Opportunities'})[0].id,'INCIDENT_CLEAR-5');assert.equal(canSelectCatalogRow(view,'RESIGN_JOB-5'),true);assert.equal(canSelectCatalogRow(view,'RESIGN_JOB-4'),false);assert.equal(canSelectCatalogRow({...view,choices:view.choices.slice(1)},'RESIGN_JOB-5'),false);assert.equal(actionTimeLabel(rows[0]),'Expected time: 5 s');assert.deepEqual(shortcutRows(rows).map(x=>x.id),['CLINIC_TREAT_HP-5','INCIDENT_CLEAR-5','RETURN-5']);
});
