// One actual existing Clock gateway/session across ordinary life and awakening.
// Disposable fixture only. No production permission or Android claim.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {createB2AwakeningReview} from './b2_awakening_review.mjs';
import {createCoreAcquisitionReview} from '../docs/qa/core_acquisition_review.mjs';
import {resolveNovelPassage} from '../mobile/b2_novel.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
test('one committed life and awakening history retains money, activity and prose across reopen',async()=>{
 const store=createAtomicMemoryStore(),awakeningReview=createB2AwakeningReview({definition:load('../data/abilities/meteorite_encounter_v01.review.json'),catalog:load('../data/abilities/pilot_owner_rules_v03.review.json'),policy:load('../data/abilities/pilot_mastery_calibration_v01.review.json'),createAcquisition:createCoreAcquisitionReview});
 const opts={store,fixture:load('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog:load('../data/world/local_route_design.json'),npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'LIFE-M2-REVIEW',economyReview:true,awakeningReview};
 let seq=0,gateway=createM1aDemoGateway(opts);
 const make=()=>createM1aPlayerSession({gateway,newCommandId:()=>'LIFE-M2-'+(++seq),expectedEpoch:opts.expectedEpoch,renderPassage:s=>resolveNovelPassage(s).text});
 let session=make(),s=await session.refresh();
 assert.ok(s.view.dailyActivity);assert.equal(s.view.dailyActivity.total.recorded_ms,0);assert.deepEqual((await gateway.readView()).known_capabilities,[]);
 const act=async row=>{
   const c=s.view.choices.find(x=>x.id===row+'-'+s.view.revision);assert.ok(c,'missing '+row);
   const bytes=store.read(),previous=s.view.dailyActivity,priorFinance=s.view.financeHistory,revision=s.view.revision;
   session.select(c.id);assert.equal(store.read(),bytes);assert.deepEqual(session.state().view.dailyActivity,previous);assert.deepEqual(session.state().view.financeHistory,priorFinance);
   s=await session.continue();assert.equal(s.recoveryRequired,false,row);assert.equal(s.pending,false,row);assert.equal(s.view.revision,revision+1,row);assert.ok(s.view.dailyActivity,row);assert.ok(s.view.financeHistory,row);assert.equal(s.view.dailyActivity.total.recorded_ms,s.view.activity.elapsed_ms,row);
   return (await gateway.readFrame()).receipts.at(-1);
 };
 for(const row of ['REST_HOME','WAIT_MINUTE','TRAIN_BALANCE','TRAVEL','RESUME','TRAVEL','RESUME','RESUME','APPLY_JOB','ACCEPT_JOB','WORK_SHIFT','BUY_SUPPLY'])await act(row);
 const finance=s.view.financeHistory;assert.equal(finance.earned_minor,30);assert.equal(finance.paid_minor,30);assert.equal(finance.clean_spent_minor,20);assert.deepEqual(finance.purchases,[{item_id:'ECO-SUPPLY',quantity:1,spent_minor:20}]);assert.equal(s.view.ownStatus.credits.clean_minor,10);
 assert.equal(s.view.dailyActivity.total.recorded_ms,510000);assert.equal(s.view.dailyActivity.total.practice_ms,60000);
 for(let i=0;i<10&&(await gateway.readView()).location.anchor_id!=='LOC-0002';i++){const v=await gateway.readView();await act(v.location.route_id?'RESUME':'RETURN');}
 assert.equal((await gateway.readView()).location.anchor_id,'LOC-0002');
 const before=s.view.dailyActivity.total.recorded_ms;
 const inspected=await act('M2_INSPECT');assert.equal(inspected.own_effects[0].kind,'inspected');assert.deepEqual((await gateway.readView()).known_capabilities,[]);assert.deepEqual(s.view.financeHistory,finance);
 const claimed=await act('M2_CLAIM');assert.equal(claimed.own_effects[0].kind,'claim');assert.deepEqual((await gateway.readView()).known_capabilities,[]);assert.deepEqual(s.view.financeHistory,finance);
 const activated=await act('M2_ACTIVATE');assert.equal(activated.own_effects[0].kind,'awakened');assert.equal(activated.own_effects[0].core,'AB-00001');assert.equal(activated.own_effects[0].potential,'E');assert.equal((await gateway.readView()).known_capabilities.length,1);assert.ok(!(await gateway.readView()).choices.some(c=>c.row_id==='M2_ACTIVATE'));
 assert.equal(s.view.dailyActivity.total.awakening_ms,15000);assert.equal(s.view.dailyActivity.total.recorded_ms,before+15000);assert.equal(s.view.dailyActivity.total.practice_ms,60000);assert.deepEqual(s.view.financeHistory,finance);assert.equal(s.view.ownStatus.credits.clean_minor,10);
 const frame=await gateway.readFrame(),world=JSON.parse(store.read()).world;
 assert.equal(world.awakening.acquisition.actors['FIX-P'].basicUnderstanding,true);assert.equal(world.awakening.acquisition.fragments['M2-REVIEW-FRAGMENT-01'].inert,true);assert.equal(world.npc_clock.observed_ms,frame.view.now_ms);
 assert.deepEqual([inspected,claimed,activated].map(r=>resolveNovelPassage({receipt_bytes:JSON.stringify(r),text:'fallback'}).variant_id),['M2-METEORITE-INSPECT-01','M2-METEORITE-CLAIM-01','M2-METEORITE-ACTIVATE-01']);
 const committed=store.read();const retry=await gateway.submit({choice_id:activated.source_choice_id,command_id:activated.command_id});assert.deepEqual(retry.receipt,activated);assert.equal(store.read(),committed);
 await act('WAIT');assert.deepEqual(s.view.financeHistory,finance);assert.equal(s.view.dailyActivity.total.awakening_ms,15000);
 const finalBytes=store.read(),finalFrame=await gateway.readFrame(),report=s.view.dailyActivity,passages=s.passages;
 gateway=createM1aDemoGateway(opts);session=make();s=await session.refresh();assert.equal(s.recoveryRequired,false);assert.deepEqual(s.view.dailyActivity,report);assert.deepEqual(s.view.financeHistory,finance);assert.deepEqual(s.passages,passages);assert.deepEqual(await gateway.readFrame(),finalFrame);assert.equal(store.read(),finalBytes);
 assert.throws(()=>createM1aDemoGateway({...opts,awakeningReview:null}));
});
