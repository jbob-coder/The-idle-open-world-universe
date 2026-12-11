// H1 recovery admission, existing Clock gateway + session + memory CAS.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
import {resolveNovelPassage} from '../mobile/b2_novel.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const makeOptions=()=>({store:createAtomicMemoryStore(),fixture:load('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog:load('../data/world/local_route_design.json'),npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'H1-RECOVERY-REVIEW',economyReview:true,healthReview:{policy:load('../data/health/h1_synthetic_policy.review.json'),subjects:[{actor_id:'FIX-P',current_hp:6,max_hp:10,initialization_id:'H1-INIT-P'},{actor_id:'FIX-W',current_hp:7,max_hp:10,initialization_id:'H1-INIT-N'}]}});
test('actual gateway/session rest recovers HP once, preserves money, scope and receipts on reopen',async()=>{
 const opts=makeOptions(),store=opts.store;
 let gateway=createM1aDemoGateway(opts),seq=0;
 const make=()=>createM1aPlayerSession({gateway,newCommandId:()=>'H1-'+(++seq),expectedEpoch:opts.expectedEpoch,renderPassage:s=>resolveNovelPassage(s).text});
 let session=make(),s=await session.refresh();
 assert.deepEqual(s.view.ownStatus.health,{current:6,max:10});assert.deepEqual(s.view.ownStatus.credits,{clean_minor:0,dirty_minor:0});
 assert.equal(Object.hasOwn(s.view.ownStatus,'actors'),false);
 const initial=JSON.parse(store.read()).world;
 const act=async row=>{
  const c=s.view.choices.find(x=>x.id===row+'-'+s.view.revision);assert.ok(c,row);
  const bytes=store.read(),hp=s.view.ownStatus.health;session.select(c.id);assert.equal(store.read(),bytes);assert.deepEqual(session.state().view.ownStatus.health,hp);
  s=await session.continue();assert.equal(s.recoveryRequired,false);assert.equal(s.pending,false);assert.ok(s.view.dailyActivity);
  return (await gateway.readFrame()).receipts.at(-1);
 };
 const first=await act('WAIT_MINUTE');assert.deepEqual(s.view.ownStatus.health,{current:7,max:10});
 const rest=await act('REST_HOME');assert.deepEqual(s.view.ownStatus.health,{current:10,max:10});
 assert.equal(s.view.dailyActivity.total.rest_ms,300000);assert.equal(s.view.dailyActivity.total.wait_ms,60000);assert.equal(s.view.dailyActivity.total.recorded_ms,360000);
 assert.deepEqual(s.view.ownStatus.credits,{clean_minor:0,dirty_minor:0});
 assert.equal(s.view.financeHistory.paid_minor,0);
 const raw=store.read(),w=JSON.parse(raw).world;
 assert.equal(w.health.actors.find(a=>a.actor_id==='FIX-W').current_hp,10);assert.equal(w.health.through_ms,w.now_ms);assert.equal(w.now_ms-initial.now_ms,360000);assert.equal(w.npc_clock.observed_ms,w.now_ms);
 assert.equal(w.health.actors.find(a=>a.actor_id==='FIX-P').carry_ms,0);
 const retry=await gateway.submit({choice_id:rest.source_choice_id,command_id:rest.command_id});assert.deepEqual(retry.receipt,rest);assert.equal(store.read(),raw);
 const prior=s,frame=await gateway.readFrame();
 gateway=createM1aDemoGateway(opts);session=make();s=await session.refresh();assert.deepEqual(s.view,prior.view);assert.deepEqual(s.passages,prior.passages);assert.deepEqual(await gateway.readFrame(),frame);assert.equal(store.read(),raw);
 assert.throws(()=>createM1aDemoGateway({...opts,healthReview:null}));assert.equal(store.read(),raw);
 const changed=JSON.parse(JSON.stringify(opts.healthReview));changed.policy.hp_period_ms=1;
 assert.throws(()=>createM1aDemoGateway({...opts,healthReview:changed}));assert.equal(store.read(),raw);
 const legacy=makeOptions();legacy.healthReview=null;const legacyGateway=createM1aDemoGateway(legacy);
 assert.equal(Object.hasOwn((await legacyGateway.readView()).own_status,'health'),false);
 const legacyFirst=await legacyGateway.submit({choice_id:first.source_choice_id,command_id:first.command_id});assert.deepEqual(legacyFirst.receipt,first);
 const legacyRest=await legacyGateway.submit({choice_id:rest.source_choice_id,command_id:rest.command_id});assert.deepEqual(legacyRest.receipt,rest);
 const legacyBytes=legacy.store.read();assert.throws(()=>createM1aDemoGateway({...legacy,healthReview:opts.healthReview}));assert.equal(legacy.store.read(),legacyBytes);
 // Forged checkpoint health must fail deterministic history replay, not silently heal.
 const tampered=JSON.parse(raw);tampered.world.health.actors.find(a=>a.actor_id==='FIX-P').current_hp=9;
 assert.equal(store.compareAndSwap(raw,canonicalWorldJson(tampered)),true);
 assert.throws(()=>createM1aDemoGateway(opts));
});
