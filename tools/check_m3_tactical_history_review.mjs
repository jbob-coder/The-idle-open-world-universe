import test from 'node:test';
import assert from 'node:assert/strict';
import {projectB2Exploration} from './b2_chronicle.mjs';
import {projectB2DailyActivity} from './b2_daily_activity_candidate.mjs';
import {clockContentVersion} from './b2_m2_receipt_contract.mjs';
const copy=x=>JSON.parse(JSON.stringify(x));
function frame(){
 let t=86400000,receipts=[];
 const add=(row,ms,e,outcome='completed',activity_view=null)=>{const i=receipts.length;receipts.push({receipt_id:'R-'+i,command_id:'C-'+i,world_id:'M1A-FIX',epoch_id:'M3-TACTICAL-A',actor_id:'FIX-P',source_choice_id:row+'-'+i,source_row_id:row,start_ms:t,end_ms:t+ms,outcome,visible_event_ids:['EV-'+i],observed_facts:[],own_effects:[e],visible_counterparty_response:null,activity_view,resulting_public_head:{actor_visible_revision:i+1},content_version:clockContentVersion(row)});t+=ms;};
 add('TRAVEL',3000,{kind:'travel_progress',traversed_mm:3000,remaining_mm:3000},'interrupted',{remaining_mm:3000});
 add('RESUME',3000,{kind:'arrival',location_label:'Upper-floor landing'});
 add('TRAVEL',3000,{kind:'travel_progress',traversed_mm:3000,remaining_mm:5000},'interrupted',{remaining_mm:5000});
 add('RESUME',3000,{kind:'travel_progress',traversed_mm:3000,remaining_mm:2000},'interrupted',{remaining_mm:2000});
 add('RESUME',3000,{kind:'arrival',location_label:'Building lobby'});
 const tactical=(row,threat,next,count,ending,loss,strike)=>add(row,5000,{kind:'m3_tactical',action:row,threat,next_threat:next,exchange_count:count,ending,own_hp_lost:loss,own_injury_added:false,landed_strike:strike});
 tactical('M3_TACTICAL_ENTER',null,'light',0,null,0,false);
 tactical('M3_TACTICAL_STRIKE','light','heavy',1,null,1,true);
 tactical('M3_TACTICAL_GUARD','heavy','opening',2,null,0,false);
 tactical('M3_TACTICAL_STRIKE','opening',null,3,'completed',0,true);
 const view={world_id:'M1A-FIX',epoch_id:'M3-TACTICAL-A',actor_id:'FIX-P',now_ms:t,actor_visible_revision:receipts.length,location:{anchor_id:'LOC-0003',label:'Building lobby'},choices:[]};
 return {view,receipts};
}
const segments=rows=>rows.map(r=>({receipt_bytes:JSON.stringify(r),text:'fallback'}));
test('tactical receipts preserve Chronicle and daily activity without false movement or training',()=>{
 const {view,receipts}=frame(),p=projectB2Exploration(view,segments(receipts),view.epoch_id),d=projectB2DailyActivity(view,segments(receipts),view.epoch_id);
 assert.ok(p);assert.ok(d);assert.equal(p.activity.actions,9);assert.equal(p.activity.elapsed_ms,35000);assert.equal(p.activity.movement_ms,15000);assert.equal(p.activity.walked_mm,14000);assert.equal(p.activity.other_ms,20000);assert.equal(p.activity.balance_practice_ms,0);assert.equal(p.map.current,'Building lobby');assert.equal(d.total.encounter_ms,20000);assert.equal(d.total.movement_ms,15000);assert.equal(d.total.ability_practice_ms,0);
 for(const mutate of [r=>r.content_version='m3-sparring-review-v1',r=>r.own_effects[0].own_hp_lost=2,r=>r.own_effects[0].private_npc_hp=3]){const bad=copy(receipts);mutate(bad[6]);assert.equal(projectB2Exploration(view,segments(bad),view.epoch_id),null);assert.equal(projectB2DailyActivity(view,segments(bad),view.epoch_id),null);}
});
