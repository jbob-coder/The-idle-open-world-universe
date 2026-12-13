import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
import {createB2AwakeningReview} from './b2_awakening_review.mjs';
import {createCoreAcquisitionReview} from '../docs/qa/core_acquisition_review.mjs';
import {NATURAL_ATTRIBUTE_IDS} from './b2_training.mjs';
import {tacticalGripBraceRow,tacticalGripBraceVersion,validTacticalReceipt} from './m3_encounter_review.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {novelPassage} from '../mobile/b2_novel.mjs';
import {combatContext} from '../mobile/combat_context.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const fixture=load('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog=load('../data/world/local_route_design.json');
const brace=load('../data/combat/m3_tactical_grip_brace_native_fixture.review.json'),old=load('../data/combat/m3_tactical_counter_native_fixture.review.json');
const awakeningReview=createB2AwakeningReview({definition:load('../data/abilities/meteorite_encounter_v01.review.json'),catalog:load('../data/abilities/contact_bias_playtest_catalog_v01.review.json'),policy:load('../data/abilities/contact_bias_playtest_mastery_v01.review.json'),createAcquisition:createCoreAcquisitionReview,masteryReview:true});
const healthReview={policy:load('../data/health/h1_synthetic_policy.review.json'),subjects:[{actor_id:'FIX-P',current_hp:10,max_hp:10,initialization_id:'INIT-P'},{actor_id:'FIX-W',current_hp:10,max_hp:10,initialization_id:'INIT-W'}],eligible:[{actor_id:'FIX-P',allowed:true},{actor_id:'FIX-W',allowed:true}]};
for(const [name,awakened,balance,definition,allowed] of [['awakened',true,8,brace,true],['unawakened',false,8,brace,false],['low balance',true,7,brace,false],['old fixture',true,8,old,false]])test('actual contextual combat: '+name,async()=>{
 const store=createAtomicMemoryStore(),initial_values=Object.fromEntries(NATURAL_ATTRIBUTE_IDS.map(id=>[id,8]));initial_values.balance=balance;
 const naturalBalanceReview={version:8,policy_id:'NATURAL-STRENGTH-PRACTICE-REVIEW',initial_value:balance,sessions_per_point:2,initial_values,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:1000),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:60000),endurance_conditioning_ms_per_point:120000,strength_sessions_per_point:2};
 const opts={store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'E-0123456789abcdef0123456789abcdef',economyReview:true,awakeningReview,healthReview,naturalBalanceReview,encounterReview:definition};
 let g=createM1aDemoGateway(opts),seq=0;
 const has=async row=>(await g.readView()).choices.some(c=>c.row_id===row);
 const act=async row=>{const c=(await g.readView()).choices.find(x=>x.row_id===row);assert.ok(c,row);const out=await g.submit({choice_id:c.choice_id,command_id:'BRACE-'+(++seq)});assert.equal(out.status,'committed');return out.receipt;};
 const root=()=>JSON.parse(store.read()),economy=root().world.economy;
 for(let i=0;i<6;i++)await act('REST_HOME');
 await act('TRAVEL');await act('RESUME');if(awakened)for(const row of ['M2_INSPECT','M2_CLAIM','M2_ACTIVATE'])await act(row);
 for(const row of ['TRAVEL','RESUME','RESUME'])await act(row);
 for(let i=0;i<24&&!await has('M3_TACTICAL_ENTER');i++)await act('WAIT');
 await act('M3_TACTICAL_ENTER');assert.equal(await has(tacticalGripBraceRow),false);
 await act('M3_TACTICAL_GUARD');assert.equal(await has(tacticalGripBraceRow),allowed);
 const bytes=store.read();let r;
 if(allowed){
  const c=(await g.readView()).choices.find(c=>c.row_id===tacticalGripBraceRow),cmd={choice_id:c.choice_id,command_id:'BRACE-'+(++seq)};
  const fault=createM1aDemoGateway({...opts,store:{read:()=>store.read(),compareAndSwap:()=>false}});
  assert.equal((await fault.submit(cmd)).status,'pending');assert.equal(store.read(),bytes);
  r=(await g.submit(cmd)).receipt;assert.ok(validTacticalReceipt(r,opts.expectedEpoch));assert.equal(r.content_version,tacticalGripBraceVersion);
  assert.equal(r.own_effects[0].mastery_delta,20000);assert.equal(root().world.awakening.progression.core,20000);assert.equal(root().world.awakening.masteryHistory.length,1);
  assert.equal(r.own_effects[0].own_injury_added,false);assert.equal(r.own_effects[0].own_hp_lost,1);
  const committed=store.read();assert.deepEqual((await g.submit(cmd)).receipt,r);assert.equal(store.read(),committed);
  const bad=JSON.parse(committed);bad.receipts.at(-1).receipt.own_effects[0].mastery_delta=19999;
  assert.throws(()=>createM1aDemoGateway({...opts,store:{read:()=>canonicalWorldJson(bad),compareAndSwap:()=>{throw Error('no write');}}}));
 }else{
  assert.equal((await g.submit({choice_id:tacticalGripBraceRow+'-'+root().revision,command_id:'DENY-BRACE'})).status,'rejected');assert.equal(store.read(),bytes);
  r=await act(balance>=8?'M3_TACTICAL_STRIKE':'M3_TACTICAL_GUARD');
  assert.equal(r.own_effects[0].own_hp_lost,balance>=8?3:0);
  if(awakened)assert.equal(root().world.awakening.progression.core,0);
 }
 assert.equal(await has(tacticalGripBraceRow),false);await act('M3_TACTICAL_WITHDRAW');
 assert.deepEqual(root().world.economy,economy);const saved=store.read();g=createM1aDemoGateway(opts);
 const session=createM1aPlayerSession({gateway:g,newCommandId:()=> 'SESSION',expectedEpoch:opts.expectedEpoch,renderPassage:novelPassage});const state=await session.refresh();
 assert.equal(state.recoveryRequired,false);assert.ok(state.map);assert.equal(state.journal.tacticalOpportunity.status,'withdrawn');assert.equal(combatContext(state.view),null);assert.equal(store.read(),saved);
 if(allowed){assert.throws(()=>createM1aDemoGateway({...opts,encounterReview:old}));assert.equal(store.read(),saved);}
 console.log('GRIP_COMBAT_RESULT '+JSON.stringify({name,allowed,landed:r.own_effects[0].landed_strike,hpLost:r.own_effects[0].own_hp_lost,mastery:root().world.awakening.progression?.core??0,actions:root().revision,reopened:true}));
});
