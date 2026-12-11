// Completion-first convergence of existing #321 Dayframe and #322 economy.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {resolveNovelPassage} from '../mobile/b2_novel.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
test('one ordinary-life session: rest, practice, travel, employment, work, purchase and reopen',async()=>{
 const store=createAtomicMemoryStore(),opts={store,fixture:load('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog:load('../data/world/local_route_design.json'),npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'ECO-DAY-REVIEW',economyReview:true};
 let seq=0;
 const make=()=>createM1aPlayerSession({gateway:createM1aDemoGateway(opts),newCommandId:()=>'ECO-DAY-'+(++seq),expectedEpoch:opts.expectedEpoch,renderPassage:s=>resolveNovelPassage(s).text});
 let session=make(),s=await session.refresh();
 assert.equal(s.view.dailyActivity.total.recorded_ms,0);
 for(const row of ['REST_HOME','WAIT_MINUTE','TRAIN_BALANCE','TRAVEL','RESUME','TRAVEL','RESUME','RESUME','APPLY_JOB','ACCEPT_JOB','WORK_SHIFT','BUY_SUPPLY']){
  const c=s.view.choices.find(x=>x.id===row+'-'+s.view.revision);assert.ok(c,row);
  const bytes=store.read(),prior=s.view.dailyActivity;
  session.select(c.id);assert.equal(store.read(),bytes);assert.deepEqual(session.state().view.dailyActivity,prior);
  s=await session.continue();assert.ok(s.view.dailyActivity,row);assert.equal(s.recoveryRequired,false);
 }
 const total=s.view.dailyActivity.total;
 assert.equal(total.rest_ms,300000);assert.equal(total.wait_ms,60000);assert.equal(total.practice_ms,60000);
 assert.equal(total.movement_ms,15000);assert.equal(total.employment_ms,10000);assert.equal(total.work_ms,60000);assert.equal(total.purchase_ms,5000);assert.equal(total.recorded_ms,510000);
 assert.equal(s.view.activity.elapsed_ms,total.recorded_ms);assert.equal(s.view.ownStatus.credits.clean_minor,10);
 const finance=s.view.financeHistory;assert.equal(finance.earned_minor,30);assert.equal(finance.paid_minor,30);assert.equal(finance.clean_spent_minor,20);assert.deepEqual(finance.purchases,[{item_id:'ECO-SUPPLY',quantity:1,spent_minor:20}]);
 const bytes=store.read(),report=s.view.dailyActivity,passages=s.passages;
 session=make();s=await session.refresh();assert.deepEqual(s.view.dailyActivity,report);assert.deepEqual(s.view.financeHistory,finance);assert.deepEqual(s.passages,passages);assert.equal(store.read(),bytes);
});
