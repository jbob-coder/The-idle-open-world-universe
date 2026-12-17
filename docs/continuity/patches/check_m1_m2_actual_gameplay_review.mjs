// Copy to tools/ on reviewed successor; disposable in-memory acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {createB2AwakeningReview} from './b2_awakening_review.mjs';
import {createCoreAcquisitionReview} from '../docs/qa/core_acquisition_review.mjs';
import {resolveNovelPassage} from '../mobile/b2_novel.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
test('ordinary life and awakening coexist in one committed session',async()=>{
 const store=createAtomicMemoryStore();
 const awakeningReview=createB2AwakeningReview({definition:load('../data/abilities/meteorite_encounter_v01.review.json'),catalog:load('../data/abilities/pilot_owner_rules_v03.review.json'),policy:load('../data/abilities/pilot_mastery_calibration_v01.review.json'),createAcquisition:createCoreAcquisitionReview});
 const opts={store,fixture:load('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog:load('../data/world/local_route_design.json'),npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'MIX-ACTUAL-REVIEW',economyReview:true,awakeningReview};
 let seq=0;
 const make=()=>{const gateway=createM1aDemoGateway(opts);return {gateway,session:createM1aPlayerSession({gateway,newCommandId:()=>'MIX-ACTUAL-'+(++seq),expectedEpoch:opts.expectedEpoch,renderPassage:s=>resolveNovelPassage(s).text})}};
 let {gateway,session}=make(),s=await session.refresh();
 const act=async row=>{
  const c=s.view.choices.find(x=>x.id===row+'-'+s.view.revision);assert.ok(c,'missing '+row+' at '+s.view.location);
  const bytes=store.read(),rev=s.view.revision;
  session.select(c.id);assert.equal(store.read(),bytes);
  s=await session.continue();assert.equal(s.recoveryRequired,false,row);assert.equal(s.view.revision,rev+1,row);assert.ok(s.view.dailyActivity,row+' activity');assert.ok(s.view.financeHistory,row+' finance');
 };
 for(const row of ['REST_HOME','WAIT_MINUTE','TRAIN_BALANCE','TRAVEL','RESUME','TRAVEL','RESUME','RESUME','APPLY_JOB','ACCEPT_JOB','WORK_SHIFT','BUY_SUPPLY'])await act(row);
 const finance=s.view.financeHistory;
 assert.equal(finance.paid_minor,30);assert.equal(finance.clean_spent_minor,20);assert.equal(finance.purchases[0].quantity,1);assert.equal(s.view.ownStatus.credits.clean_minor,10);
 for(let i=0;i<10&&(await gateway.readView()).location.anchor_id!=='LOC-0002';i++)await act((await gateway.readView()).location.route_id?'RESUME':'RETURN');
 assert.equal((await gateway.readView()).location.anchor_id,'LOC-0002');
 const before=s.view.dailyActivity.total.recorded_ms;
 for(const row of ['M2_INSPECT','M2_CLAIM','M2_ACTIVATE']){
  await act(row);assert.deepEqual(s.view.financeHistory,finance);
  assert.equal((await gateway.readView()).known_capabilities.length,row==='M2_ACTIVATE'?1:0);
 }
 assert.equal(s.view.dailyActivity.total.awakening_ms,15000);assert.equal(s.view.dailyActivity.total.recorded_ms,before+15000);
 assert.equal(s.view.dailyActivity.total.practice_ms,60000);assert.equal(s.view.ownStatus.credits.clean_minor,10);
 const frame=await gateway.readFrame(),activated=frame.receipts.at(-1),bytes=store.read();
 assert.equal(activated.own_effects[0].core,'AB-00001');assert.equal(activated.own_effects[0].potential,'E');
 assert.equal(JSON.parse(bytes).world.awakening.acquisition.fragments['M2-REVIEW-FRAGMENT-01'].inert,true);
 assert.equal(resolveNovelPassage({receipt_bytes:JSON.stringify(activated),text:'fallback'}).variant_id,'M2-METEORITE-ACTIVATE-01');
 assert.deepEqual((await gateway.submit({choice_id:activated.source_choice_id,command_id:activated.command_id})).receipt,activated);assert.equal(store.read(),bytes);
 await act('WAIT');
 assert.deepEqual(s.view.financeHistory,finance);
 const saved=store.read(),report=s.view.dailyActivity,passages=s.passages,rev=s.view.revision;
 ({gateway,session}=make());s=await session.refresh();
 assert.equal(s.view.revision,rev);assert.deepEqual(s.view.dailyActivity,report);assert.deepEqual(s.view.financeHistory,finance);assert.deepEqual(s.passages,passages);assert.equal(store.read(),saved);
 assert.equal((await gateway.readView()).known_capabilities.length,1);
});
