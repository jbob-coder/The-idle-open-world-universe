import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
import {NATURAL_ATTRIBUTE_IDS} from './b2_training.mjs';
import {tacticalCounterRow,tacticalCounterVersion,validTacticalReceipt} from './m3_encounter_review.mjs';
import {combatContext} from '../mobile/combat_context.mjs';
import {novelPassage} from '../mobile/b2_novel.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const fixture=read('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog=read('../data/world/local_route_design.json'),counter=read('../data/combat/m3_tactical_counter_native_fixture.review.json'),old=read('../data/combat/m3_tactical_native_fixture.review.json');
const subjects=[{actor_id:'FIX-P',current_hp:10,max_hp:10,initialization_id:'INIT-P'},{actor_id:'FIX-W',current_hp:10,max_hp:10,initialization_id:'INIT-W'}];
const healthReview={policy:read('../data/health/h1_synthetic_policy.review.json'),subjects,eligible:subjects.map(x=>({actor_id:x.actor_id,allowed:true}))};
test('actual native Clock: higher Agility grants a distinct counter, older fixture does not',async()=>{
 for(const [value,definition,expected] of [[7,counter,false],[8,counter,false],[12,counter,true],[12,old,false]]){
  const values=Object.fromEntries(NATURAL_ATTRIBUTE_IDS.map(id=>[id,8]));values.agility=value;values.balance=8;
  const naturalBalanceReview={version:8,policy_id:'NATURAL-STRENGTH-PRACTICE-REVIEW',initial_value:8,sessions_per_point:2,initial_values:values,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:600+i*50),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500)),endurance_conditioning_ms_per_point:120000,strength_sessions_per_point:2};
  const store=createAtomicMemoryStore(),opts={fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'E-0123456789abcdef0123456789abcdef',healthReview,encounterReview:definition,naturalBalanceReview,economyReview:true};
  let seq=0,reject=false;const port={read:()=>store.read(),compareAndSwap:(a,b)=>reject?false:store.compareAndSwap(a,b)};
  const open=(o={})=>createM1aDemoGateway({...opts,store:port,...o});let g=open(),session=createM1aPlayerSession({gateway:g,newCommandId:()=> 'COUNTER-'+(++seq),expectedEpoch:opts.expectedEpoch,renderPassage:novelPassage}),state=await session.refresh();
  const has=row=>state.view.choices.some(c=>c.id===row+'-'+state.view.revision);
  const root=()=>JSON.parse(store.read());
  const act=async(row,fault=false)=>{assert.ok(has(row),row);const bytes=store.read(),rev=state.view.revision;session.select(row+'-'+rev);assert.equal(store.read(),bytes);
   if(fault)reject=true;state=await session.continue();
   if(fault){assert.equal(state.pending,true);assert.equal(store.read(),bytes);reject=false;state=await session.refresh();}
   assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);return root().receipts.at(-1).receipt;};
  for(let i=0;i<6;i++)await act('REST_HOME');
  for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])await act(row);
  for(let i=0;i<360&&!has('M3_TACTICAL_ENTER');i++)await act('WAIT');
  await act('M3_TACTICAL_ENTER');assert.ok(combatContext(state.view));assert.equal(has(tacticalCounterRow),expected);assert.equal(has('M3_TACTICAL_STRIKE'),value>=8);
  if(!expected){const bytes=store.read(),v=await g.readView();assert.equal((await g.submit({choice_id:tacticalCounterRow+'-'+v.actor_visible_revision,command_id:'DENY-COUNTER'})).status,'rejected');assert.equal(store.read(),bytes);}
  const receipt=await act(expected?tacticalCounterRow:value>=8?'M3_TACTICAL_STRIKE':'M3_TACTICAL_GUARD',expected);
  assert.equal(receipt.own_effects[0].landed_strike,value>=8);assert.equal(receipt.own_effects[0].own_hp_lost,expected||value<8?0:1);assert.equal(has(tacticalCounterRow),false);
  if(expected){assert.equal(receipt.content_version,tacticalCounterVersion);assert.ok(validTacticalReceipt(receipt,opts.expectedEpoch));assert.ok(state.passages.at(-1).text.includes('land a controlled counter'));
   const bad=JSON.parse(JSON.stringify(receipt));bad.own_effects[0].own_hp_lost=1;assert.equal(validTacticalReceipt(bad,opts.expectedEpoch),false);
   const oldVersion={...receipt,content_version:'m3-tactical-review-v1'};assert.equal(validTacticalReceipt(oldVersion,opts.expectedEpoch),false);
  }
  await act('M3_TACTICAL_GUARD');await act('M3_TACTICAL_WITHDRAW');const outcome=state.journal.tacticalOpportunity;assert.equal(outcome.status,'withdrawn');assert.equal(outcome.landed_strikes,value>=8?1:0);
  assert.equal(root().world.economy.worker.agreement,null);assert.equal(root().world.economy.worker.accounts.worker.lots.length,0);const bytes=store.read();g=open();session=createM1aPlayerSession({gateway:g,newCommandId:()=> 'COUNTER-'+(++seq),expectedEpoch:opts.expectedEpoch,renderPassage:novelPassage});state=await session.refresh();assert.deepEqual(state.journal.tacticalOpportunity,outcome);assert.equal(store.read(),bytes);
  if(expected){assert.throws(()=>open({encounterReview:old}));assert.equal(store.read(),bytes);const bad=root();bad.world.encounter_review_config.counter_min_agility=11;assert.throws(()=>open({store:{read:()=>canonicalWorldJson(bad),compareAndSwap:()=>{throw Error('must not write');}}}));}
  console.log('RPG_COUNTER_RESULT '+JSON.stringify({agility:value,counter:expected,oldFixture:definition===old,landed:outcome.landed_strikes,hpLost:outcome.hp_lost,credits:0,reopened:true}));
 }
});
