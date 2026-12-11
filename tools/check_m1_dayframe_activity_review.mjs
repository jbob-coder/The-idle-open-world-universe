// Native scenario; use only a disposable memory store and synthetic NPC data.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {projectB2DailyActivity} from './b2_daily_activity_candidate.mjs';
import {toTick} from './world_calendar.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
test('Dayframe separates committed rest, wait and practice across midnight',()=>{
 const epoch='DAYFRAME-REVIEW',sc={world_id:'M1A-FIX',epoch_id:epoch,actor_id:'FIX-P'},t=toTick({year:2024,month:2,day:29,hour:23,minute:58,second:0,millisecond:0});
 let tick=t;const h=[['REST_HOME',300000],['WAIT_MINUTE',60000],['TRAIN_BALANCE',60000]].map(([row,ms],i)=>{
  const a=tick;tick+=ms;return {receipt_bytes:JSON.stringify({...sc,content_version:'m1a-demo-v1',receipt_id:'D-'+i,source_row_id:row,source_choice_id:row+'-'+i,resulting_public_head:{actor_visible_revision:i+1},start_ms:a,end_ms:tick,outcome:'completed',own_effects:[],observed_facts:[],visible_counterparty_response:null,activity_view:null})};
 });
 const v={...sc,now_ms:tick,actor_visible_revision:h.length,choices:[],location:{anchor_id:'LOC-0001',label:'Apartment B2'}};
 const before=JSON.stringify([v,h]),out=projectB2DailyActivity(v,h,epoch);
 assert.equal(out.total.rest_ms,300000);assert.equal(out.total.wait_ms,60000);assert.equal(out.total.practice_ms,60000);assert.equal(out.total.recorded_ms,420000);
 assert.equal(out.recent_days.at(-2).rest_ms,120000);assert.equal(out.today.rest_ms,180000);assert.equal(out.today.recorded_ms,300000);
 assert.equal(projectB2DailyActivity(v,h,'E1'),null);
 assert.equal(projectB2DailyActivity(v,[h[0],{receipt_bytes:JSON.stringify({...JSON.parse(h[1].receipt_bytes),epoch_id:'E1'})},h[2]],epoch),null);
 assert.equal(projectB2DailyActivity({...v,now_ms:t,actor_visible_revision:0},[],epoch).total.recorded_ms,0);
 assert.equal(JSON.stringify([v,h]),before);
 assert.deepEqual(projectB2DailyActivity(JSON.parse(JSON.stringify(v)),JSON.parse(JSON.stringify(h)),epoch),out);
 for(const k of ['health','xp','income','sleep_ms'])assert.equal(Object.hasOwn(out.total,k),false);
});
test('actual gateway and session expose only committed activity, retained on reopen',async()=>{
 const store=createAtomicMemoryStore(),opts={fixture:load('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog:load('../data/world/local_route_design.json'),npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'DAYFRAME-REVIEW',store};
 let n=0;const make=()=>createM1aPlayerSession({gateway:createM1aDemoGateway(opts),newCommandId:()=> 'DAYFRAME-'+(++n),expectedEpoch:opts.expectedEpoch});
 let p=make(),s=await p.refresh();assert.equal(s.view.dailyActivity.total.recorded_ms,0);
 const before=store.read();p.select('REST_HOME-0');assert.equal(store.read(),before);assert.equal(p.state().view.dailyActivity.total.recorded_ms,0);
 s=await p.continue();assert.equal(s.view.revision,1);assert.equal(s.view.dailyActivity.total.rest_ms,300000);assert.equal(s.view.dailyActivity.total.wait_ms,0);
 p.select('WAIT_MINUTE-1');s=await p.continue();assert.equal(s.view.revision,2);assert.equal(s.view.dailyActivity.total.wait_ms,60000);assert.equal(s.view.dailyActivity.total.rest_ms,300000);
 p.select('TRAIN_BALANCE-2');s=await p.continue();assert.equal(s.view.revision,3);assert.equal(s.view.dailyActivity.total.practice_ms,60000);
 assert.equal(s.view.dailyActivity.total.recorded_ms,420000);assert.equal(s.view.activity.elapsed_ms,420000);
 const bytes=store.read(),report=s.view.dailyActivity;p=make();s=await p.refresh();assert.deepEqual(s.view.dailyActivity,report);assert.equal(store.read(),bytes);assert.equal(s.view.revision,3);assert.equal(s.passages.length,3);
});
