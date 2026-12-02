// Test-only injected projection fault on real v1/v2 gateway frames.
// No health initialization, game effects, or runtime authority changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from '../tools/world_persistence_reference.mjs';
import {createNarrativePlayerFlow} from '../tools/narrative_player_flow.mjs';
import {planNarrativeActivation} from './narrative_version_binding.mjs';
import {statusFields} from './player_preferences.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const bind=(store,narrativeVersionReview=false)=>createM1aDemoGateway({store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,narrativeVersionReview});
async function wait(g,id){const v=await g.readView(),c=v.choices.find(x=>x.row_id==='WAIT');assert.ok(c);const result=await g.submit({choice_id:c.choice_id,command_id:id});assert.equal(result.status,'committed');return result.receipt;}
for(const mixed of [false,true])test('scoped health rejects invalid framed projection without changing '+(mixed?'mixed':'legacy')+' history',async()=>{
 const store=createAtomicMemoryStore(),legacy=bind(store);
 const old=await wait(legacy,'OLD');assert.equal(old.content_version,'m1a-demo-v1');
 let gateway=legacy;
 if(mixed){const bytes=store.read();assert.equal(store.compareAndSwap(bytes,canonicalWorldJson(planNarrativeActivation(JSON.parse(bytes),null))),true);gateway=bind(store,true);const fresh=await wait(gateway,'NEW');assert.equal(fresh.content_version,'m1a-demo-v2');}
 const before=store.read(),frame=await gateway.readFrame();
 assert.deepEqual(frame.view.own_status,{});
 let injected=null,submitCalls=0;
 const wrapper={...gateway,readFrame:async()=>{const f=await gateway.readFrame();return injected===null?f:{...f,view:{...f.view,own_status:{...f.view.own_status,health:injected}}};},submit:async c=>{submitCalls++;return gateway.submit(c);}};
 const player=createNarrativePlayerFlow({gateway:wrapper,newCommandId:()=> 'UNUSED'});
 await player.refresh();const original=player.state();
 assert.equal(statusFields({ownStatus:original.view.own_status}).health,null);
 assert.equal(original.segments.length,mixed?2:1);
 for(const bad of [{current:0,max:0},{current:11,max:10},{current:1,max:10,npc_private:'secret'}]){
  injected=bad;
  await assert.rejects(()=>player.refresh(),/invalid actor view/);
  assert.deepEqual(player.state(),original);
  assert.equal(statusFields({ownStatus:{health:bad}}).health,null);
  assert.equal(store.read(),before);
 }
 // A valid injected test value verifies the projection shape only, not a real grant.
 injected={current:0,max:10};await player.refresh();
 assert.deepEqual(player.state().view.own_status.health,injected);
 assert.equal(statusFields({ownStatus:player.state().view.own_status}).health,'0/10');
 assert.deepEqual(player.state().segments,original.segments);
 injected=null;await player.refresh();
 assert.deepEqual(player.state(),original);assert.equal(submitCalls,0);assert.equal(store.read(),before);
});
