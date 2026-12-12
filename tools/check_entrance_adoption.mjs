// Review-only route acceptance; uses actual Clock gateway, session and projectors.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {chronicleAction,stageChronicleAction} from '../mobile/chronicle_actions.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic_agefree.review.json',import.meta.url),'utf8'));
const routeCatalog=JSON.parse(readFileSync(new URL('../data/world/local_route_design.json',import.meta.url),'utf8'));
const options=(store,extra={})=>({store,fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'ENTRANCE-REVIEW',...extra});
test('actual Clock entrance route preserves time, Chronicle, return and reconstruction',async()=>{
 const store=createAtomicMemoryStore(),opts=options(store);
 let gateway=createM1aDemoGateway(opts),seq=0;
 const sessionFor=()=>createM1aPlayerSession({gateway,newCommandId:()=>'ENTRANCE-'+(++seq),expectedEpoch:opts.expectedEpoch,clockObjectives:true});
 let session=sessionFor(),s=await session.refresh();
 const start=JSON.parse(store.read()).world.now_ms;
 const act=async(row,ms,guide=false)=>{
  const choice=s.view.choices.find(c=>c.id===row+'-'+s.view.revision);assert.ok(choice,row);
  assert.equal(choice.expected_duration_ms,ms);
  const before=store.read(),rev=s.view.revision;
  if(guide){const suggested=chronicleAction(s,'observation');assert.equal(suggested?.id,choice.id);assert.equal(stageChronicleAction(session,'observation',choice.id)?.selected,choice.id);}else session.select(choice.id);assert.equal(store.read(),before);
  s=await session.continue();assert.equal(s.recoveryRequired,false);assert.equal(s.pending,false);assert.equal(s.view.revision,rev+1);
  const f=await gateway.readFrame(),r=f.receipts.at(-1);assert.equal(r.end_ms-r.start_ms,ms);
  assert.ok(s.journal);assert.ok(s.map);assert.ok(s.view.dailyActivity);return r;
 };
 await act('TRAVEL',3000);await act('RESUME',3000);
 await act('TRAVEL',3000);await act('RESUME',3000);await act('RESUME',3000);
 assert.equal(s.view.location,'Building lobby');assert.equal(s.journal.objective.status,'completed');
 await act('TRAVEL',3000);await act('RESUME',3000,true);
 assert.equal(s.map.remaining_mm,2000);assert.equal(s.view.location,'In transit');
 const arrival=await act('RESUME',2000,true);assert.equal(s.view.location,'Building entrance');
 assert.equal(s.journal.objective.status,'completed');assert.ok(s.map.locations.some(x=>x.id==='LOC-0004'&&x.current));
 assert.ok(s.map.routes.some(x=>x.id==='RTE-0003'));assert.equal(s.view.activity.walked_mm,23000);
 assert.equal(s.view.dailyActivity.total.movement_ms,23000);
 assert.ok(!s.view.choices.some(c=>c.id.startsWith('TRAVEL-')));
 const shortcut=chronicleAction(s,'observation');assert.equal(shortcut?.id,'RETURN-'+s.view.revision);
 const atEntrance=store.read();assert.deepEqual((await gateway.submit({choice_id:arrival.source_choice_id,command_id:arrival.command_id})).receipt,arrival);assert.equal(store.read(),atEntrance);
 gateway=createM1aDemoGateway(opts);session=sessionFor();s=await session.refresh();
 assert.equal(s.view.location,'Building entrance');assert.equal(store.read(),atEntrance);assert.equal(s.journal.objective.status,'completed');
 await act('RETURN',3000,true);await act('RESUME',3000,true);await act('RESUME',2000,true);
 assert.equal(s.view.location,'Building lobby');assert.equal(s.view.activity.walked_mm,31000);
 const final=JSON.parse(store.read()).world;assert.equal(final.now_ms-start,31000);
 assert.equal(final.npc_clock.observed_ms,final.now_ms);assert.equal(s.view.dailyActivity.total.movement_ms,31000);
 assert.equal(s.journal.objective.status,'completed');
 assert.equal(s.journal.observationObjective.status,'available');
 const beforeLook=store.read();
 const look=await act('LOOK',5000,true);
 assert.equal(look.outcome,'completed');assert.ok(look.observed_facts.length>0);
 assert.equal(s.journal.observationObjective.status,'completed');assert.equal(chronicleAction(s,'observation'),null);
 assert.equal(s.view.dailyActivity.total.observation_ms,5000);
 assert.equal(s.view.activity.walked_mm,31000);assert.notEqual(store.read(),beforeLook);
 const afterLook=store.read();gateway=createM1aDemoGateway(opts);session=sessionFor();s=await session.refresh();
 assert.equal(s.journal.observationObjective.status,'completed');assert.equal(chronicleAction(s,'observation'),null);assert.equal(store.read(),afterLook);
 assert.equal(s.view.dailyActivity.total.recorded_ms,36000);
});
test('explicit route authority still denies entrance and leaves existing lobby path intact',async()=>{
 const store=createAtomicMemoryStore(),opts=options(store,{canTraverse:({route_id})=>['RTE-0001','RTE-0002'].includes(route_id)});
 const gateway=createM1aDemoGateway(opts);let seq=0;
 const session=createM1aPlayerSession({gateway,newCommandId:()=>'DENY-'+(++seq),expectedEpoch:opts.expectedEpoch});
 let s=await session.refresh();for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME']){
  const c=s.view.choices.find(x=>x.id===row+'-'+s.view.revision);assert.ok(c);session.select(c.id);s=await session.continue();assert.equal(s.recoveryRequired,false);
 }
 assert.equal(s.view.location,'Building lobby');assert.equal(s.journal.objective.status,'completed');
 assert.ok(!s.view.choices.some(c=>c.id.startsWith('TRAVEL-')));
 assert.ok(!s.map.locations.some(x=>x.id==='LOC-0004'));assert.ok(!s.map.routes.some(x=>x.id==='RTE-0003'));
});
