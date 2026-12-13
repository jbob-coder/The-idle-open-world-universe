import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {createNarrativePlayerFlow,validateM1aScopedReceipt} from './narrative_player_flow.mjs';
import {createB2AwakeningReview} from './b2_awakening_review.mjs';
import {createCoreAcquisitionReview} from '../docs/qa/core_acquisition_review.mjs';
import {projectB2DailyActivity} from './b2_daily_activity_candidate.mjs';
import {projectB2Exploration} from './b2_chronicle.mjs';
import {resolveNovelPassage} from '../mobile/b2_novel.mjs';
import {drillBlockRow,drillBlockVersion} from './b2_m2_receipt_contract.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const config={definition:load('../data/abilities/meteorite_encounter_v01.review.json'),catalog:load('../data/abilities/pilot_owner_rules_v03.review.json'),policy:load('../data/abilities/pilot_mastery_calibration_v01.review.json'),createAcquisition:createCoreAcquisitionReview,masteryReview:true};
test('actual Clock: optional five-minute practice, 20 minutes unchanged, unlock, rollback and reopen',async()=>{
 const store=createAtomicMemoryStore(),awakeningReview=createB2AwakeningReview({...config,practiceBlockReview:true});
 const opts={fixture:load('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog:load('../data/world/local_route_design.json'),npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'M2-GRIP-BLOCK',economyReview:true,awakeningReview};
 let fail=false,n=0;const port={read:()=>store.read(),compareAndSwap:(a,b)=>{if(fail){fail=false;return false;}return store.compareAndSwap(a,b);}};
 const open=(a=awakeningReview)=>createM1aDemoGateway({...opts,store:port,awakeningReview:a});let gw=open();
 const flow=createNarrativePlayerFlow({gateway:gw,newCommandId:()=>'BLOCK-'+(++n)});
 const view=()=>gw.readView(),has=async row=>(await view()).choices.some(c=>c.row_id===row);
 const act=async(row,fault=false)=>{const c=(await view()).choices.find(x=>x.row_id===row);assert.ok(c,row);const bytes=store.read();
  await flow.refresh();flow.select(c.choice_id);assert.equal(store.read(),bytes);if(fault)fail=true;
  let result=await flow.continueSelection();if(fault){assert.equal(result.status,'pending');assert.equal(store.read(),bytes);result=await flow.retryPending();}
  assert.equal(result.status,'committed');return (await gw.readFrame()).receipts.at(-1);};
 const go=async(location,direction)=>{for(let i=0;i<12&&(await view()).location.anchor_id!==location;i++)await act((await view()).location.route_id?'RESUME':direction);assert.equal((await view()).location.anchor_id,location);};
 const startEconomy=JSON.parse(store.read()).world.economy;
 assert.equal(await has(drillBlockRow),false);await go('LOC-0002','TRAVEL');for(const row of ['M2_INSPECT','M2_CLAIM','M2_ACTIVATE'])await act(row);
 assert.equal(await has(drillBlockRow),false);await go('LOC-0001','RETURN');assert.equal(await has(drillBlockRow),true);assert.equal(await has('TRAIN_CONTACT_BIAS'),true);
 const start=(await view()).now_ms,initial=JSON.parse(store.read()).world.awakening;
 // Actual existing adapter parity oracle: 20 separately admitted one-minute stages.
 const base=JSON.parse(store.read()).world,reference=createB2AwakeningReview({...config,practiceBlockReview:true});let expected=initial;
 for(let i=0;i<20;i++){const w={...base,revision:base.revision+i,now_ms:start+i*60000};expected=reference.advance(w,expected,'TRAIN_CONTACT_BIAS','SINGLE-'+i,w.now_ms+60000).state;}
 let last;for(let i=1;i<=4;i++){last=await act(drillBlockRow,i===1);assert.equal(last.content_version,drillBlockVersion);assert.equal(last.end_ms-last.start_ms,300000);assert.equal(last.own_effects[0].qualifying_ms,150000);assert.equal(last.own_effects[0].mastery_delta,600000);assert.deepEqual(last.own_effects[0].unlocked,i===4?['AB-00001-N02']:[]);}
 const frame=await gw.readFrame(),world=JSON.parse(store.read()).world;
 assert.equal(frame.view.now_ms-start,1200000);assert.deepEqual(world.awakening.progression,expected.progression);assert.equal(world.awakening.progression.core,2400000);
 const withoutIds=a=>a.map(({id,...rest})=>rest);assert.deepEqual(withoutIds(world.awakening.masteryHistory),withoutIds(expected.masteryHistory));assert.equal(world.awakening.masteryHistory.length,120);
 assert.equal(world.npc_clock.observed_ms,frame.view.now_ms);assert.deepEqual(world.economy,startEconomy);assert.equal(await has('TRAIN_RELEASE_BIAS'),true);
 const segs=frame.receipts.map(r=>({receipt_bytes:JSON.stringify(r),text:'fallback'}));assert.ok(projectB2Exploration(frame.view,segs,opts.expectedEpoch));
 assert.equal(projectB2DailyActivity(frame.view,segs,opts.expectedEpoch).total.ability_practice_ms,1200000);
 assert.match(resolveNovelPassage(segs.at(-1)).text,/You practise Grip Bias for five minutes/);assert.match(resolveNovelPassage(segs.at(-1)).text,/Release Bias/);
 const bytes=store.read();assert.deepEqual((await gw.submit({choice_id:last.source_choice_id,command_id:last.command_id})).receipt,last);assert.equal(store.read(),bytes);
 gw=open();assert.deepEqual(await gw.readFrame(),frame);assert.equal(store.read(),bytes);
 assert.throws(()=>open(createB2AwakeningReview(config)));assert.equal(store.read(),bytes);
 const binding={command_id:last.command_id,choice_id:last.source_choice_id,row_id:last.source_row_id,world_id:last.world_id,epoch_id:last.epoch_id,actor_id:last.actor_id,actor_visible_revision:last.resulting_public_head.actor_visible_revision-1,prepared_ms:last.start_ms};
 validateM1aScopedReceipt(last,binding);
 for(const change of [r=>r.own_effects[0].qualifying_ms=30000,r=>r.own_effects[0].mastery_delta=600001,r=>r.content_version='m2-contact-drill-review-v1']){const bad=JSON.parse(JSON.stringify(last));change(bad);assert.throws(()=>validateM1aScopedReceipt(bad,binding));}
 console.log('GRIP_BLOCK_RESULT '+JSON.stringify({oldEquivalentDrills:20,blockActions:4,elapsedMs:1200000,qualifyingMs:600000,credit:2400000,exactEvidenceParity:true,unlocked:'AB-00001-N02',rollbackRecovered:true,jobActions:0}));
});
