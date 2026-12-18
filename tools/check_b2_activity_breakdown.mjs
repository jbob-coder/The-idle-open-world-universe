import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {projectB2Exploration} from './b2_chronicle.mjs';
import {clockContentVersion} from './b2_m2_receipt_contract.mjs';

const scope={world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P'};
function fixture(actions,location={anchor_id:'LOC-0001',label:'Apartment B2'}){
 let tick=100000;
 const segments=actions.map(([row,duration,effects=[],outcome='completed'],i)=>{
  const start=tick;tick+=duration;
  return {receipt_bytes:JSON.stringify({...scope,receipt_id:'R-'+i,source_row_id:row,source_choice_id:row+'-'+i,
   content_version:clockContentVersion(row),start_ms:start,end_ms:tick,outcome,own_effects:effects,
   observed_facts:[],visible_counterparty_response:null,activity_view:null,resulting_public_head:{actor_visible_revision:i+1}})};
 });
 return {view:{...scope,actor_visible_revision:segments.length,now_ms:tick,location,choices:[]},segments};
}
const run=f=>projectB2Exploration(f.view,f.segments);
test('rest is an elapsed subcategory, not another counted activity or a healing claim',()=>{
 const f=fixture([['WAIT',5000],['WAIT_MINUTE',60000],['REST_HOME',300000]]);
 const before=JSON.stringify(f),a=run(f).activity;
 assert.equal(a.actions,3);assert.equal(a.elapsed_ms,365000);assert.equal(a.wait_ms,365000);
 assert.equal(a.rest_ms,300000);assert.equal(a.work_elapsed_ms,0);assert.equal(a.other_ms,0);
 assert.equal(a.elapsed_ms,a.movement_ms+a.wait_ms+a.other_ms);
 assert.equal(JSON.stringify(f),before);assert.deepEqual(run(JSON.parse(before)),run(f));
});
test('actual committed work elapsed is separate from other actions and does not claim paid time',()=>{
 const progress=remaining_mm=>[{kind:'travel_progress',traversed_mm:3000,remaining_mm}];
 const arrival=location_label=>[{kind:'arrival',location_label}];
 const f=fixture([['TRAVEL',3000,progress(3000),'interrupted'],['RESUME',3000,arrival('Upper-floor landing')],
  ['TRAVEL',3000,progress(6000),'interrupted'],['RESUME',3000,progress(3000),'interrupted'],['RESUME',3000,arrival('Building lobby')],
  ['APPLY_JOB',5000,[{kind:'job_offer'}]],['ACCEPT_JOB',5000,[{kind:'job_accepted'}]],
  ['WORK_SHIFT',60000,[{kind:'work_wage',earned_minor:30,paid_minor:0,payable_minor:30}]]],
  {anchor_id:'LOC-0003',label:'Building lobby'});
 const a=run(f).activity;
 assert.equal(a.actions,8);assert.equal(a.elapsed_ms,85000);assert.equal(a.movement_ms,15000);
 assert.equal(a.other_ms,70000);assert.equal(a.work_elapsed_ms,60000);assert.equal(a.rest_ms,0);
 assert.equal(a.wait_ms,0);assert.equal(a.elapsed_ms,a.movement_ms+a.wait_ms+a.other_ms);
 assert.equal(a.work_elapsed_ms<=a.other_ms,true);
 assert.deepEqual(run(JSON.parse(JSON.stringify(f))),run(f));
});
test('invalid rest receipts and invalid chain still fail closed',()=>{
 assert.equal(run(fixture([['REST_HOME',299999]])),null);
 assert.equal(run(fixture([['REST_HOME',300000,[{kind:'work_wage'}]]])),null);
 const f=fixture([['WAIT',5000],['REST_HOME',300000]]);
 const r=JSON.parse(f.segments[1].receipt_bytes);r.start_ms++;f.segments[1].receipt_bytes=JSON.stringify(r);
 assert.equal(run(f),null);
});
test('empty history has zero elapsed subcategories',()=>{
 const a=run(fixture([])).activity;
 assert.equal(a.actions,0);assert.equal(a.rest_ms,0);assert.equal(a.work_elapsed_ms,0);
 assert.equal(a.elapsed_ms,0);
});
test('status labels explain that rest and work are subcategories, not new resource meters',()=>{
 const src=readFileSync(new URL('../mobile/ApprovedStatusPanel.js',import.meta.url),'utf8');
 assert.ok(src.includes("['Waiting / rest time',seconds(a.wait_ms)]"));
 assert.ok(src.includes("['Of which: home rest',seconds(a.rest_ms)]"));
 assert.ok(src.includes("['Other action time',seconds(a.other_ms)]"));
 assert.ok(src.includes("['Of which: work (elapsed)',seconds(a.work_elapsed_ms)]"));
});
