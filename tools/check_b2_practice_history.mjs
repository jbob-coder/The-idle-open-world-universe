import test from 'node:test';
import assert from 'node:assert/strict';
import {projectB2PracticeHistory} from './b2_practice_history.mjs';
import {projectB2Exploration} from './b2_chronicle.mjs';
import {validTrainingReceipt} from './b2_training.mjs';
import {resolveNovelPassage} from '../mobile/b2_novel.mjs';
import {toTick} from './world_calendar.mjs';
const scope={world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P'};
const start=toTick({year:2026,month:12,day:1,hour:23,minute:59,second:30,millisecond:0});
const receipt=(i,row,a,b)=>({receipt_bytes:JSON.stringify({...scope,content_version:'m1a-demo-v1',receipt_id:'P-'+i,source_row_id:row,source_choice_id:row+'-'+i,resulting_public_head:{actor_visible_revision:i+1},start_ms:a,end_ms:b,outcome:'completed',own_effects:[],observed_facts:[],visible_counterparty_response:null,activity_view:null})});
const view=(now,n)=>({...scope,now_ms:now,actor_visible_revision:n});
const activity=(ms,n,f=Math.min(n,3),c=0)=>({activity:{balance_practice_ms:ms,balance_sessions:n,balance_foundation_sessions:f,balance_control_sessions:c}});
test('daily practice splits midnight, excludes wait and never double counts',()=>{
 const seg=[receipt(0,'TRAIN_BALANCE',start,start+60000),receipt(1,'WAIT',start+60000,start+65000),receipt(2,'TRAIN_BALANCE',start+65000,start+125000)];
 const p=projectB2PracticeHistory(view(start+125000,3),seg,activity(120000,2));
 assert.equal(p.total_ms,120000);assert.equal(p.today_ms,90000);assert.equal(p.distinct_days,2);
 assert.equal(p.last_seven_days_ms,120000);assert.equal(p.last_practice_date,'2026-12-02');
 assert.equal(p.recent_days.at(-2).practice_ms,30000);assert.equal(p.recent_days.at(-1).practice_ms,90000);
 assert.ok(Object.isFrozen(p)&&Object.isFrozen(p.recent_days)&&Object.isFrozen(p.recent_days[0]));
});
test('empty history and exact midnight boundary are honest',()=>{
 const p=projectB2PracticeHistory(view(0,0),[],activity(0,0));assert.equal(p.today_ms,0);assert.equal(p.distinct_days,0);assert.equal(p.last_practice_date,null);assert.equal(p.recent_days.length,1);
 const a=start-30000,b=start+30000;
 const q=projectB2PracticeHistory(view(b,1),[receipt(0,'TRAIN_BALANCE',a,b)],activity(60000,1));
 assert.equal(q.today_ms,0);assert.equal(q.distinct_days,1);assert.equal(q.last_practice_date,'2026-12-01');
});
test('reject foreign, invalid, unvalidated and mismatched practice evidence',()=>{
 const seg=[receipt(0,'TRAIN_BALANCE',start,start+60000)],v=view(start+60000,1);
 assert.equal(projectB2PracticeHistory(v,seg,null),null);
 assert.equal(projectB2PracticeHistory(v,seg,activity(60001,1)),null);
 assert.equal(projectB2PracticeHistory({...v,actor_id:'OTHER'},seg,activity(60000,1)),null);
 assert.equal(projectB2PracticeHistory(view(start+60001,1),seg,activity(60000,1)),null);
 for(const patch of [{epoch_id:'OTHER'},{outcome:'refused'},{end_ms:start+59999},{own_effects:[{kind:'reward'}]},{source_choice_id:'TRAIN_BALANCE-9'}]){
  const bad=[{receipt_bytes:JSON.stringify({...JSON.parse(seg[0].receipt_bytes),...patch})}];
  assert.equal(projectB2PracticeHistory(v,bad,activity(60000,1)),null);
 }
});

test('controlled drills count after the foundation, not before, and preserve midnight accounting',()=>{
 const a=start-180000;
 const seg=['TRAIN_BALANCE','TRAIN_BALANCE','TRAIN_BALANCE','TRAIN_CONTROL','TRAIN_BALANCE'].map((row,i)=>receipt(i,row,a+i*60000,a+(i+1)*60000));
 const v=view(a+300000,5),p=projectB2PracticeHistory(v,seg,activity(300000,5,3,1));
 assert.equal(p.total_ms,300000);assert.equal(p.sessions,5);assert.equal(p.foundation_sessions,3);assert.equal(p.control_sessions,1);
 assert.equal(p.today_ms,90000);assert.equal(p.distinct_days,2);
 assert.equal(projectB2PracticeHistory(v,seg,activity(300000,5,3,0)),null);
 assert.equal(projectB2PracticeHistory(v,seg,activity(300000,5,2,1)),null);
 const early=[receipt(0,'TRAIN_CONTROL',a,a+60000)];
 assert.equal(projectB2PracticeHistory(view(a+60000,1),early,activity(60000,1,0,1)),null);
});

for(const row of ['TRAIN_BALANCE','TRAIN_CONTROL'])test(row+' requires an explicitly null activity view in every training reader',()=>{
 const rows=row==='TRAIN_CONTROL'?['TRAIN_BALANCE','TRAIN_BALANCE','TRAIN_BALANCE',row]:[row];
 const seg=rows.map((row,i)=>receipt(i,row,start+i*60000,start+(i+1)*60000));
 const v={...view(start+rows.length*60000,rows.length),choices:[],location:{anchor_id:'LOC-0001',label:'Apartment B2'}};
 const exploration=projectB2Exploration(v,seg);
 assert.ok(exploration);
 assert.equal(projectB2PracticeHistory(v,seg,exploration).sessions,rows.length);
 assert.equal(validTrainingReceipt(JSON.parse(seg.at(-1).receipt_bytes)),true);
 assert.equal(resolveNovelPassage(seg.at(-1)).variant_id,row==='TRAIN_BALANCE'?'practice.balance.v1':'practice.control.v1');
 for(const activityView of [undefined,{}, {kind:'transit',route_id:'RTE-0001',remaining_mm:1000}]){
  const r={...JSON.parse(seg.at(-1).receipt_bytes),activity_view:activityView};
  const invalid={...seg.at(-1),text:'Recorded receipt fallback.',receipt_bytes:JSON.stringify(r)};
  const bad=[...seg.slice(0,-1),invalid];
  assert.equal(validTrainingReceipt(r),false);
  assert.equal(projectB2Exploration(v,bad),null);
  // Even a supplied valid exploration summary cannot admit contradictory history.
  assert.equal(projectB2PracticeHistory(v,bad,exploration),null);
  const passage=resolveNovelPassage(invalid);
  assert.equal(passage.variant_id,null);assert.equal(passage.reason,'unsupported_effect');
  assert.equal(passage.text,invalid.text);
 }
});

test('historical consecutive controlled receipts retain practice evidence and prospective spacing projection',()=>{
 const rows=['TRAIN_BALANCE','TRAIN_BALANCE','TRAIN_BALANCE','TRAIN_CONTROL','TRAIN_CONTROL'];
 const seg=rows.map((row,i)=>receipt(i,row,start+i*60000,start+(i+1)*60000));
 const v={...view(start+300000,5),choices:[],location:{anchor_id:'LOC-0001',label:'Apartment B2'}};
 const exploration=projectB2Exploration(v,seg);
 assert.equal(exploration.activity.control_spacing_remaining_ms,60000);
 assert.equal(exploration.activity.balance_control_sessions,2);
 assert.equal(projectB2PracticeHistory(v,seg,exploration).control_sessions,2);
 for(const segment of seg.slice(3))assert.equal(resolveNovelPassage(segment).variant_id,'practice.control.v1');
});
