import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {createB2AwakeningReview} from './b2_awakening_review.mjs';
import {createCoreAcquisitionReview} from '../docs/qa/core_acquisition_review.mjs';
import {NATURAL_ATTRIBUTE_IDS} from './b2_training.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {resolveNovelPassage} from '../mobile/b2_novel.mjs';
import {projectB2Exploration} from './b2_chronicle.mjs';
import {catalogRows,shortcutRows} from '../mobile/scoped_action_catalog.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const fixture=load('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog=load('../data/world/local_route_design.json');
const awakeningReview=createB2AwakeningReview({definition:load('../data/abilities/meteorite_encounter_v01.review.json'),catalog:load('../data/abilities/contact_bias_playtest_catalog_v01.review.json'),policy:load('../data/abilities/contact_bias_playtest_mastery_v01.review.json'),createAcquisition:createCoreAcquisitionReview,masteryReview:true});
const healthReview={policy:load('../data/health/h1_synthetic_policy.review.json'),subjects:[{actor_id:'FIX-P',current_hp:10,max_hp:10,initialization_id:'INIT-P'},{actor_id:'FIX-W',current_hp:10,max_hp:10,initialization_id:'INIT-W'}],eligible:[{actor_id:'FIX-P',allowed:true},{actor_id:'FIX-W',allowed:true}]};
for(const row of ['INCIDENT_CLEAR','INCIDENT_GRIP_CLEAR','INCIDENT_WEDGE','INCIDENT_DECLINE'])test('actual Clock incident '+row,async()=>{
 const store=createAtomicMemoryStore(),initial_values=Object.fromEntries(NATURAL_ATTRIBUTE_IDS.map(id=>[id,8]));
 const naturalBalanceReview={version:8,policy_id:'NATURAL-STRENGTH-PRACTICE-REVIEW',initial_value:8,sessions_per_point:2,initial_values,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:1000),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:60000),endurance_conditioning_ms_per_point:120000,strength_sessions_per_point:2};
 const opts={store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'E-CART-'+row,economyReview:true,awakeningReview,healthReview,naturalBalanceReview,clinicApproachReview:true,clinicBatchedWalkingReview:true,handcartReview:true};
 let g=createM1aDemoGateway(opts),seq=0;
 const act=async row=>{const c=(await g.readView()).choices.find(x=>x.row_id===row);assert.ok(c,row);const out=await g.submit({choice_id:c.choice_id,command_id:'CART-'+(++seq)});assert.equal(out.status,'committed');return out.receipt;};
 const state=()=>JSON.parse(store.read()).world;
 const go=async(target,direction)=>{for(let i=0;i<40&&(await g.readView()).location.anchor_id!==target;i++)await act((await g.readView()).location.route_id?'RESUME':direction);assert.equal((await g.readView()).location.anchor_id,target);};
 assert.equal(state().handcart,null);assert.ok(!(await g.readView()).choices.some(c=>c.row_id.startsWith('INCIDENT_')));
 await go('LOC-0002','TRAVEL');if(row==='INCIDENT_GRIP_CLEAR'){for(const x of ['M2_INSPECT','M2_CLAIM','M2_ACTIVATE'])await act(x);}
 for(const target of ['LOC-0003','LOC-0004','LOC-0005','LOC-0006'])await go(target,'TRAVEL');
 const discover=async()=>createM1aPlayerSession({gateway:g,newCommandId:()=> 'OBSERVE',expectedEpoch:opts.expectedEpoch}).refresh();
 const discovery=await discover(),discoveryBytes=store.read();assert.equal(discovery.journal.handcartOpportunity.status,'available');assert.match(discovery.journal.handcartOpportunity.description,/You find a handcart/);
 const short=shortcutRows(catalogRows(discovery.view));assert.equal(short.filter(c=>c.category==='Opportunities').length,row==='INCIDENT_GRIP_CLEAR'?5:3);assert.ok(short.some(c=>c.id.startsWith('RETURN-')));assert.equal(store.read(),discoveryBytes);
 const discoveryFrame=await g.readFrame(),segs=discoveryFrame.receipts.map(r=>({receipt_bytes:JSON.stringify(r)}));const decline=discoveryFrame.view.choices.find(c=>c.row_id==='INCIDENT_DECLINE');
 assert.equal(projectB2Exploration({...discoveryFrame.view,choices:[...discoveryFrame.view.choices,decline]},segs,opts.expectedEpoch).journal.handcartOpportunity,undefined);
 assert.equal(state().handcart.passage,'partly_obstructed');assert.equal((await g.readView()).choices.some(c=>c.row_id==='INCIDENT_GRIP_CLEAR'),row==='INCIDENT_GRIP_CLEAR');
 const before=store.read(),economy=state().economy,choice=(await g.readView()).choices.find(c=>c.row_id===row),cmd={choice_id:choice.choice_id,command_id:'CART-'+(++seq)};
 const fault=createM1aDemoGateway({...opts,store:{read:()=>store.read(),compareAndSwap:()=>false}});
 assert.equal((await fault.submit(cmd)).status,'pending');assert.equal(store.read(),before);
 const outcome=await g.submit(cmd);assert.equal(outcome.status,'committed');const receipt=outcome.receipt,e=receipt.own_effects[0];assert.equal(e.action,row);
 assert.equal(e.result,row==='INCIDENT_CLEAR'?'failed_actual':row==='INCIDENT_DECLINE'?'declined':'completed');
 assert.equal(e.passage,row==='INCIDENT_GRIP_CLEAR'?'clear':row==='INCIDENT_WEDGE'?'fully_obstructed':'partly_obstructed');
 assert.equal(e.mastery_delta,row==='INCIDENT_GRIP_CLEAR'?20000:0);assert.deepEqual(state().economy,economy);
 if(row==='INCIDENT_GRIP_CLEAR')assert.equal(state().awakening.progression.core,20000);
 assert.notEqual(store.read(),before);assert.ok(resolveNovelPassage({receipt_bytes:JSON.stringify(receipt),text:'fallback'}).text.startsWith('You '));
 const saved=store.read();assert.deepEqual((await g.submit({choice_id:receipt.source_choice_id,command_id:receipt.command_id})).receipt,receipt);assert.equal(store.read(),saved);
 const frame=await g.readFrame();g=createM1aDemoGateway(opts);assert.deepEqual(await g.readFrame(),frame);
 const session=createM1aPlayerSession({gateway:g,newCommandId:()=> 'SESSION',expectedEpoch:opts.expectedEpoch});const v=await session.refresh();assert.equal(v.recoveryRequired,false);assert.ok(v.map);assert.ok(v.view.dailyActivity);assert.equal(v.view.dailyActivity.total.encounter_ms,5000);assert.equal(v.journal.handcartOpportunity.status,e.result);assert.ok(v.journal.handcartOpportunity.at);assert.ok(v.journal.handcartOpportunity.description.startsWith('You '));assert.equal(shortcutRows(catalogRows(v.view)).some(c=>c.category==='Opportunities'),row==='INCIDENT_WEDGE');if(row==='INCIDENT_WEDGE')assert.ok(shortcutRows(catalogRows(v.view)).some(c=>c.id.startsWith('CART_RELEASE_WEDGE-')));
 // Even an internally inconsistent projected current-revision offer cannot
 // replace the actual committed outcome. This is a read-only guard, not admission.
 const resolved=await g.readFrame(),resolvedSegments=resolved.receipts.map(r=>({receipt_bytes:JSON.stringify(r)}));
 const forged={...decline,actor_visible_revision:resolved.view.actor_visible_revision,choice_id:'INCIDENT_DECLINE-'+resolved.view.actor_visible_revision};
 const projection=projectB2Exploration({...resolved.view,choices:[...resolved.view.choices,forged]},resolvedSegments,opts.expectedEpoch);
 assert.deepEqual(projection.journal.handcartOpportunity,v.journal.handcartOpportunity);
 assert.equal(store.read(),saved);
 assert.ok(!(await g.readView()).choices.some(c=>c.row_id.startsWith('INCIDENT_')));
 assert.equal((await g.readView()).choices.some(c=>c.row_id==='TRAVEL'),row!=='INCIDENT_WEDGE');assert.ok((await g.readView()).choices.some(c=>c.row_id==='RETURN'));
 if(row!=='INCIDENT_WEDGE'){await go('LOC-0009','TRAVEL');await go('LOC-0006','RETURN');}
 await go('LOC-0005','RETURN');assert.deepEqual((await discover()).journal.handcartOpportunity,v.journal.handcartOpportunity);assert.equal(state().handcart.passage,e.passage);assert.deepEqual(state().economy,economy);
 assert.throws(()=>createM1aDemoGateway({...opts,handcartReview:false}));console.log('HANDCART_CLOCK_RESULT '+JSON.stringify({row,actions:seq,passage:e.passage,mastery:e.mastery_delta,employmentActions:0}));
});
