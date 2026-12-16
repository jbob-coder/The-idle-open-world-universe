import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {freshNaturalValues} from './natural_attributes_v10.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {validEmpathyObservationReceipt} from './natural15_empathy_observation.mjs';
import {resolveNovelPassage} from '../mobile/b2_novel.mjs';
const json=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
test('versioned Empathy public cue originates in actual Clock LOOK, not a private motive',async()=>{
 const fixture=json('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog=json('../data/world/local_route_design.json'),store=createAtomicMemoryStore(),expectedEpoch='EMPATHY-CUE-QA';
 const naturalBalanceReview={version:10,policy_id:'NATURAL-15-REVIEW',initial_values:freshNaturalValues(),npc_values:freshNaturalValues(),controlled_strike_min:{quick_agility:4,heavy_balance:4},hp_recovery_periods_ms:[0,...Array(20).fill(60000)]};
 const opts={store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch,naturalBalanceReview,empathyReview:'cue-v1'};
 let gateway=createM1aDemoGateway(opts),seq=0;
 const act=async row=>{const view=await gateway.readView(),choice=view.choices.find(c=>c.row_id===row);assert.ok(choice,row);const r=await gateway.submit({choice_id:choice.choice_id,command_id:'CUE-'+(++seq)});assert.equal(r.status,'committed');return r.receipt;};
 for(let i=0;i<6;i++)await act('REST_HOME');
 for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])await act(row);
 assert.equal((await act('LOOK')).observed_facts.length,1);
 assert.equal((await act('GREET')).outcome,'completed');
 const cue=await act('LOOK');assert.equal(cue.observed_facts.length,2);assert.ok(validEmpathyObservationReceipt(cue,expectedEpoch));assert.equal(resolveNovelPassage({text:'fallback',receipt_bytes:JSON.stringify(cue)}).variant_id,'look.empathy.cue');
 assert.equal((await act('LOOK')).observed_facts.length,1);
 const frame=await gateway.readFrame(),saved=store.read();gateway=createM1aDemoGateway(opts);assert.deepEqual(await gateway.readFrame(),frame);assert.equal(store.read(),saved);
 await assert.rejects(async()=>createM1aDemoGateway({...opts,empathyReview:false}).readView(),/empathy review config mismatch/);
});

test('Empathy contextual response consumes only latest cue and reopens exactly',async()=>{
 for(const empathy of [1,5,20]){
  const fixture=json('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog=json('../data/world/local_route_design.json'),store=createAtomicMemoryStore(),expectedEpoch='EMPATHY-REPLY-QA';
  const naturalBalanceReview={version:10,policy_id:'NATURAL-15-REVIEW',initial_values:{...freshNaturalValues(),empathy},npc_values:freshNaturalValues(),controlled_strike_min:{quick_agility:4,heavy_balance:4},hp_recovery_periods_ms:[0,...Array(20).fill(60000)]};
  const opts={store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch,naturalBalanceReview,empathyReview:'cue-v1'};
  let gateway=createM1aDemoGateway(opts),seq=0;
  const row='ASK_IF_NEEDS_SPACE';
  const act=async name=>{const view=await gateway.readView(),choice=view.choices.find(c=>c.row_id===name);assert.ok(choice,name);const r=await gateway.submit({choice_id:choice.choice_id,command_id:'E-'+(++seq)});assert.equal(r.status,'committed');return r.receipt;};
  for(let i=0;i<6;i++)await act('REST_HOME');
  for(const name of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME','LOOK','GREET','LOOK'])await act(name);
  const before=await gateway.readView(),choice=before.choices.find(c=>c.row_id===row);assert.equal(!!choice,empathy>=5);assert.ok(before.choices.some(c=>c.row_id==='TALK'));
  if(choice){
   const cmd={choice_id:choice.choice_id,command_id:'E-RESPONSE'},saved=store.read();
   const fault=createM1aDemoGateway({...opts,store:{read:()=>store.read(),compareAndSwap:()=>false}});
   assert.equal((await fault.submit(cmd)).status,'pending');assert.equal(store.read(),saved);
   const result=await gateway.submit(cmd);assert.equal(result.status,'committed');assert.equal(result.receipt.content_version,'natural15-empathy-response-v1');assert.equal(result.receipt.outcome,'completed');assert.equal(result.receipt.visible_counterparty_response.text,'A moment, please.');
   const committed=store.read();assert.deepEqual((await gateway.submit(cmd)).receipt,result.receipt);assert.equal(store.read(),committed);
  }else{const saved=store.read();assert.equal((await gateway.submit({choice_id:row+'-'+before.actor_visible_revision,command_id:'E-FORGED'})).status,'rejected');assert.equal(store.read(),saved);await act('WAIT');}
  const frame=await gateway.readFrame();assert.ok(!frame.view.choices.some(c=>c.row_id===row));const bytes=store.read();gateway=createM1aDemoGateway(opts);assert.deepEqual(await gateway.readFrame(),frame);assert.equal(store.read(),bytes);
 }
});
