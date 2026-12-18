// Review-only mixed gameplay: actual gateway/controller/session, memory CAS.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {createB2AwakeningReview} from './b2_awakening_review.mjs';
import {createCoreAcquisitionReview} from '../docs/qa/core_acquisition_review.mjs';
import {resolveNovelPassage} from '../mobile/b2_novel.mjs';
import {projectOwnedInventory} from '../mobile/owned_inventory_model.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
test('work, buy, inspect inventory, retry, reopen and awaken with ownership preserved',async()=>{
 const store=createAtomicMemoryStore();
 const awakeningReview=createB2AwakeningReview({definition:load('../data/abilities/meteorite_encounter_v01.review.json'),catalog:load('../data/abilities/pilot_owner_rules_v03.review.json'),policy:load('../data/abilities/pilot_mastery_calibration_v01.review.json'),createAcquisition:createCoreAcquisitionReview});
 const opts={store,fixture:load('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog:load('../data/world/local_route_design.json'),npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'INV-MIX-REVIEW',economyReview:true,awakeningReview};
 let seq=0,gateway,session,s;
 const reopen=async()=>{gateway=createM1aDemoGateway(opts);session=createM1aPlayerSession({gateway,newCommandId:()=>'INV-MIX-'+(++seq),expectedEpoch:opts.expectedEpoch,renderPassage:p=>resolveNovelPassage(p).text});s=await session.refresh();assert.equal(s.recoveryRequired,false);};
 const act=async row=>{const v=await gateway.readView(),c=v.choices.find(x=>x.row_id===row);assert.ok(c,row);const before=store.read();session.select(c.choice_id);assert.equal(store.read(),before);s=await session.continue();assert.equal(s.recoveryRequired,false,row);const last=(await gateway.readFrame()).receipts.at(-1);assert.equal(last.source_row_id,row);return last;};
 await reopen();assert.deepEqual(projectOwnedInventory(s.view),[]);
 for(const row of ['REST_HOME','WAIT_MINUTE','TRAIN_BALANCE','TRAVEL','RESUME','TRAVEL','RESUME','RESUME','APPLY_JOB','ACCEPT_JOB','WORK_SHIFT'])await act(row);
 const purchase=await act('BUY_SUPPLY'),owned=[{item_id:'ECO-SUPPLY',label:'Supply item',quantity:1}];
 const history=s.view.financeHistory;
 assert.deepEqual(projectOwnedInventory(s.view),owned);assert.equal(s.view.ownStatus.credits.clean_minor,10);assert.equal(history.paid_minor,30);assert.equal(history.clean_spent_minor,20);
 const bytes=store.read();assert.deepEqual(projectOwnedInventory(s.view),owned);assert.equal(store.read(),bytes);
 assert.deepEqual((await gateway.submit({choice_id:purchase.source_choice_id,command_id:purchase.command_id})).receipt,purchase);assert.equal(store.read(),bytes);
 await reopen();assert.deepEqual(projectOwnedInventory(s.view),owned);assert.deepEqual(s.view.financeHistory,history);assert.equal(store.read(),bytes);
 for(let i=0;i<10&&(await gateway.readView()).location.anchor_id!=='LOC-0002';i++)await act((await gateway.readView()).location.route_id?'RESUME':'RETURN');
 assert.equal((await gateway.readView()).location.anchor_id,'LOC-0002');
 for(const row of ['M2_INSPECT','M2_CLAIM','M2_ACTIVATE','WAIT']){await act(row);assert.deepEqual(projectOwnedInventory(s.view),owned);assert.deepEqual(s.view.financeHistory,history);}
 assert.equal(s.view.dailyActivity.total.awakening_ms,15000);assert.equal(s.view.ownStatus.credits.clean_minor,10);
 const final=store.read();await reopen();assert.equal(store.read(),final);assert.deepEqual(projectOwnedInventory(s.view),owned);assert.deepEqual(s.view.financeHistory,history);
});
