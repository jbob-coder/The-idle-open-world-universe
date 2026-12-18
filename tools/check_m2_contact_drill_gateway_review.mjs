// Full native ESM runner, one disposable world; never use real saves.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {createNarrativePlayerFlow} from './narrative_player_flow.mjs';
import {createB2AwakeningReview} from './b2_awakening_review.mjs';
import {createCoreAcquisitionReview} from '../docs/qa/core_acquisition_review.mjs';
import {projectB2DailyActivity} from './b2_daily_activity_candidate.mjs';
import {projectB2FinanceHistory} from './b2_finance_history.mjs';
import {resolveNovelPassage} from '../mobile/b2_novel.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
test('one Clock world: employment, purchase, awakening, twenty drills, automatic unlock and reopen',async()=>{
 const store=createAtomicMemoryStore(),config={definition:load('../data/abilities/meteorite_encounter_v01.review.json'),catalog:load('../data/abilities/pilot_owner_rules_v03.review.json'),policy:load('../data/abilities/pilot_mastery_calibration_v01.review.json'),createAcquisition:createCoreAcquisitionReview};
 const awakeningReview=createB2AwakeningReview({...config,masteryReview:true});
 const opts={store,fixture:load('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog:load('../data/world/local_route_design.json'),npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'M2-DRILL',economyReview:true,awakeningReview};
 const gw=createM1aDemoGateway(opts);let seq=0;
 const flow=createNarrativePlayerFlow({gateway:gw,newCommandId:()=>'DRILL-CMD-'+(++seq)});
 const view=()=>gw.readView(),act=async row=>{const c=(await view()).choices.find(x=>x.row_id===row);assert.ok(c,row);const bytes=store.read();await flow.refresh();flow.select(c.choice_id);assert.equal(store.read(),bytes);assert.equal((await flow.continueSelection()).status,'committed');return (await gw.readFrame()).receipts.at(-1);};
 const go=async(location,direction)=>{for(let i=0;i<12&&(await view()).location.anchor_id!==location;i++)await act((await view()).location.route_id?'RESUME':direction);assert.equal((await view()).location.anchor_id,location);};
 assert.ok(!(await view()).choices.some(c=>c.row_id==='TRAIN_CONTACT_BIAS'));
 assert.deepEqual((await view()).own_status.inventory,[]);
 await go('LOC-0003','TRAVEL');for(const row of ['APPLY_JOB','ACCEPT_JOB','WORK_SHIFT','BUY_SUPPLY'])await act(row);
 const owned=[{item_id:'ECO-SUPPLY',quantity:1}];assert.deepEqual((await view()).own_status.inventory,owned);
 await go('LOC-0002','RETURN');await act('M2_INSPECT');assert.deepEqual((await view()).own_status.inventory,owned);
 await act('M2_CLAIM');assert.deepEqual((await view()).own_status.inventory,[...owned,{item_id:'METEORITE-FRAGMENT',quantity:1}]);
 await act('M2_ACTIVATE');const afterAwakening=[...owned,{item_id:'METEORITE-INERT',quantity:1}];assert.deepEqual((await view()).own_status.inventory,afterAwakening);
 assert.ok(!(await view()).choices.some(c=>c.row_id==='TRAIN_CONTACT_BIAS'));await go('LOC-0001','RETURN');
 let last;
 for(let i=1;i<=20;i++){last=await act('TRAIN_CONTACT_BIAS');assert.deepEqual((await view()).own_status.inventory,afterAwakening);assert.equal(last.own_effects[0].mastery_delta,120000);assert.deepEqual(last.own_effects[0].unlocked,i===20?['AB-00001-N02']:[]);}
 const frame=await gw.readFrame(),world=JSON.parse(store.read()).world;
 assert.equal(world.awakening.progression.core,2400000);assert.equal(world.awakening.masteryHistory.length,120);assert.equal(world.npc_clock.observed_ms,frame.view.now_ms);assert.deepEqual(frame.view.known_capabilities.map(x=>x.technique_id),['AB-00001-N01','AB-00001-N02']);
 const segs=frame.receipts.map(r=>({receipt_bytes:JSON.stringify(r),text:'fallback'})),daily=projectB2DailyActivity(frame.view,segs,'M2-DRILL'),finance=projectB2FinanceHistory(frame.view,segs,'M2-DRILL');
 assert.equal(daily.total.ability_practice_ms,1200000);assert.equal(daily.total.practice_ms,0);assert.equal(finance.paid_minor,30);assert.equal(finance.clean_spent_minor,20);assert.equal(frame.view.own_status.credits.clean_minor,10);assert.deepEqual(frame.view.own_status.inventory,afterAwakening);
 assert.match(resolveNovelPassage(segs.at(-1)).text,/Release Bias/);
 const bytes=store.read();assert.deepEqual((await gw.submit({choice_id:last.source_choice_id,command_id:last.command_id})).receipt,last);assert.equal(store.read(),bytes);
 const reopened=await createM1aDemoGateway(opts).readFrame();assert.deepEqual(reopened,frame);assert.deepEqual(reopened.view.own_status.inventory,afterAwakening);assert.throws(()=>createM1aDemoGateway({...opts,awakeningReview:createB2AwakeningReview(config)}));
});
