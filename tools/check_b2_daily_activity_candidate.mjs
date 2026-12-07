import test from 'node:test';
import assert from 'node:assert/strict';
import {projectB2DailyActivity} from './b2_daily_activity_candidate.mjs';
import {toTick} from './world_calendar.mjs';
const scope={world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P'};
const start=toTick({year:2026,month:12,day:1,hour:23,minute:59,second:30,millisecond:0});
const seg=(i,row,a,b,patch={})=>({receipt_bytes:JSON.stringify({...scope,content_version:'m1a-demo-v1',receipt_id:'D-'+i,source_row_id:row,source_choice_id:row+'-'+i,resulting_public_head:{actor_visible_revision:i+1},start_ms:a,end_ms:b,outcome:'completed',own_effects:[],observed_facts:[],visible_counterparty_response:null,activity_view:null,...patch})});
const view=(now,n,anchor_id='LOC-0001',label='Apartment B2')=>({...scope,now_ms:now,actor_visible_revision:n,choices:[],location:{anchor_id,label}});
test('midnight partitions exclusive practice and wait time with exact conservation',()=>{
 const h=[seg(0,'TRAIN_BALANCE',start,start+60000),seg(1,'WAIT',start+60000,start+65000),seg(2,'WAIT_MINUTE',start+65000,start+125000)];
 const p=projectB2DailyActivity(view(start+125000,3),h);
 assert.equal(p.total.recorded_ms,125000);assert.equal(p.total.practice_ms,60000);assert.equal(p.total.wait_ms,65000);
 assert.equal(p.recent_days.at(-2).recorded_ms,30000);assert.equal(p.today.recorded_ms,95000);assert.equal(p.today.practice_ms,30000);
 assert.equal(p.recent_days.reduce((n,r)=>n+r.recorded_ms,0),125000);
});
test('exact midnight excludes the completed interval from the new day',()=>{
 const a=start-30000,b=start+30000,p=projectB2DailyActivity(view(b,1),[seg(0,'TRAIN_BALANCE',a,b)]);
 assert.equal(p.today.recorded_ms,0);assert.equal(p.recent_days.at(-2).practice_ms,60000);
});
test('empty history does not fabricate time; seven-day view and earliest calendar are bounded',()=>{
 const p=projectB2DailyActivity(view(start,0),[]);assert.equal(p.recent_days.length,7);assert.equal(p.total.recorded_ms,0);assert.ok(p.recent_days.every(r=>r.recorded_ms===0));
 const q=projectB2DailyActivity(view(0,0),[]);assert.equal(q.recent_days.length,1);assert.equal(q.today.date,'0001-01-01');
});
test('movement, observation and refused conversation remain separate committed categories',()=>{
 let t=start;const h=[];const add=(row,ms,patch={})=>{h.push(seg(h.length,row,t,t+ms,patch));t+=ms;};
 add('TRAVEL',3000,{outcome:'interrupted',own_effects:[{kind:'travel_progress',traversed_mm:3000,remaining_mm:3000}]});
 add('RESUME',3000,{own_effects:[{kind:'arrival',location_label:'Upper-floor landing'}]});
 add('TRAVEL',3000,{outcome:'interrupted',own_effects:[{kind:'travel_progress',traversed_mm:3000,remaining_mm:3000}]});
 add('RESUME',3000,{own_effects:[{kind:'arrival',location_label:'Building lobby'}]});
 add('LOOK',5000);add('GREET',5000,{outcome:'refused'});add('WAIT',5000);
 const p=projectB2DailyActivity(view(t,h.length,'LOC-0003','Building lobby'),h);
 assert.equal(p.total.movement_ms,12000);assert.equal(p.total.observation_ms,5000);assert.equal(p.total.social_ms,5000);assert.equal(p.total.wait_ms,5000);assert.equal(p.total.practice_ms,0);assert.equal(p.total.recorded_ms,27000);
});
test('invalid history fails closed: foreign scope, unsupported row, gap, duplicate, future and contradictory practice',()=>{
 const h=[seg(0,'TRAIN_BALANCE',start,start+60000),seg(1,'WAIT',start+60000,start+65000)],v=view(start+65000,2);
 for(const patch of [{epoch_id:'OTHER'},{source_row_id:'SLEEP'},{start_ms:start+60001},{receipt_id:'D-0'},{end_ms:start+65001}]){
  const bad=[h[0],{receipt_bytes:JSON.stringify({...JSON.parse(h[1].receipt_bytes),...patch})}];assert.equal(projectB2DailyActivity(v,bad),null);
 }
 assert.equal(projectB2DailyActivity(v,[seg(0,'TRAIN_BALANCE',start,start+60000,{own_effects:[{kind:'reward'}]}),h[1]]),null);
 assert.equal(projectB2DailyActivity({...v,actor_id:'OTHER'},h),null);
 assert.equal(projectB2DailyActivity({...v,location:{anchor_id:'LOC-0002',label:'Upper-floor landing'}},h),null);
});
test('projection is repeatable and frozen; no mutation or invented rest, money or rewards',()=>{
 const h=[seg(0,'WAIT_MINUTE',start,start+60000)],v=view(start+60000,1),before=JSON.stringify([v,h]);
 const a=projectB2DailyActivity(v,h),b=projectB2DailyActivity(JSON.parse(JSON.stringify(v)),JSON.parse(JSON.stringify(h)));
 assert.deepEqual(a,b);assert.equal(JSON.stringify([v,h]),before);assert.ok(Object.isFrozen(a)&&Object.isFrozen(a.total)&&Object.isFrozen(a.recent_days)&&Object.isFrozen(a.today));
 assert.equal(a.total.wait_ms,60000);for(const k of ['sleep_ms','rest_ms','income','xp','health'])assert.equal(Object.hasOwn(a.total,k),false);
});
