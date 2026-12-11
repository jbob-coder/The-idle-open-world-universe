import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {resolveNovelPassage} from '../mobile/b2_novel.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
test('existing Clock: encounter, actual Health damage, withdrawal, recovery, exact retry/reopen',async()=>{
 const store=createAtomicMemoryStore(),healthReview={policy:read('../data/health/h1_synthetic_policy.review.json'),subjects:[{actor_id:'FIX-P',current_hp:10,max_hp:10,initialization_id:'INIT-P'},{actor_id:'FIX-W',current_hp:10,max_hp:10,initialization_id:'INIT-W'}],eligible:[{actor_id:'FIX-P',allowed:true},{actor_id:'FIX-W',allowed:true}]},encounterReview=read('../data/combat/m3_sparring_fixture.review.json');
 const opts={store,fixture:read('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog:read('../data/world/local_route_design.json'),npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'M3-GATEWAY',economyReview:true,healthReview,encounterReview};
 const gw=createM1aDemoGateway(opts);let seq=0;
 const view=()=>gw.readView(),act=async row=>{const c=(await view()).choices.find(x=>x.row_id===row);assert.ok(c,row);const result=await gw.submit({choice_id:c.choice_id,command_id:'M3-CMD-'+(++seq)});assert.equal(result.status,'committed');return result.receipt;};
 assert.ok(!(await view()).choices.some(c=>c.row_id==='M3_ENTER'));
 // NPC must actually have a free complete clock window, not a concurrent work allocation.
 // Long rest actions keep the existing NPC clock advancing before travel.
 for(let i=0;i<6;i++)await act('REST_HOME');
 for(let i=0;i<10&&(await view()).location.anchor_id!=='LOC-0003';i++)await act((await view()).location.route_id?'RESUME':'TRAVEL');
 assert.equal((await view()).location.anchor_id,'LOC-0003');
 for(let i=0;i<360&&!(await view()).choices.some(c=>c.row_id==='M3_ENTER');i++)await act('WAIT');
 const c=(await view()).choices.find(c=>c.row_id==='M3_ENTER');assert.ok(c,'actual free NPC window');const before=store.read(),entrySession=createM1aPlayerSession({gateway:gw,newCommandId:()=> 'M3-CMD-'+(++seq),expectedEpoch:'M3-GATEWAY'});await entrySession.refresh();entrySession.select(c.choice_id);assert.equal(store.read(),before);const entered=await entrySession.continue();assert.equal(entered.recoveryRequired,false);assert.ok((await view()).choices.every(c=>c.row_id.startsWith('M3_')));
 const hit=await act('M3_EXCHANGE');assert.equal(hit.own_effects[0].own_hp_lost,2);assert.equal((await view()).own_status.health.current,8);
 const end=await act('M3_WITHDRAW');assert.equal(end.own_effects[0].ending,'withdrawn');
 const bytes=store.read();assert.deepEqual((await gw.submit({choice_id:end.source_choice_id,command_id:end.command_id})).receipt,end);assert.equal(store.read(),bytes);
 for(let i=0;i<24;i++)await act('WAIT');
 const frame=await gw.readFrame(),world=JSON.parse(store.read()).world;assert.equal(frame.view.own_status.health.current,10);assert.equal(world.health.actors[0].injuries[0].resolved_ms!==null,true);assert.equal(world.encounter.phase,'ended');
 assert.deepEqual(await createM1aDemoGateway(opts).readFrame(),frame);
 assert.throws(()=>createM1aDemoGateway({...opts,encounterReview:null}).readView());
 const s=createM1aPlayerSession({gateway:gw,newCommandId:()=> 'M3-UNUSED',expectedEpoch:'M3-GATEWAY',renderPassage:x=>resolveNovelPassage(x).text});await s.refresh();const v=s.state().view;assert.equal(v.dailyActivity.total.encounter_ms,15000);assert.equal(v.financeHistory.paid_minor,0);
});
