// Focused warm-cache integrity test, actual H1/M3 gateway; disposable memory CAS only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson} from './world_persistence_reference.mjs';
const load=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
export async function checkWarmEncounterCache(load){
 let checks=0;
 const ok=(x,m)=>{if(!x)throw Error(m);checks++;};
 const same=(a,b,m)=>ok(canonicalWorldJson(a)===canonicalWorldJson(b),m);
 const denied=async(fn,m)=>{let failed=false;try{await fn();}catch{failed=true;}ok(failed,m);};
 const subjects=[{actor_id:'FIX-P',current_hp:10,max_hp:10,initialization_id:'H1-INIT-P'},{actor_id:'FIX-W',current_hp:10,max_hp:10,initialization_id:'H1-INIT-W'}];
 const opts={fixture:load('data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog:load('data/world/local_route_design.json'),npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'WARM-CACHE-REVIEW',healthReview:{policy:load('data/health/h1_synthetic_policy.review.json'),subjects,eligible:subjects.map(a=>({actor_id:a.actor_id,allowed:true}))},encounterReview:load('data/combat/m3_sparring_fixture.review.json')};
 const rawStore=createAtomicMemoryStore();let lose=false;
 const store={read:rawStore.read,compareAndSwap:(expected,next)=>{if(lose){lose=false;return false;}return rawStore.compareAndSwap(expected,next);}};
 const g=createM1aDemoGateway({...opts,store});
 const initial=store.read();
 const command=async(g,row,id)=>{const v=await g.readView(),choice=v.choices.find(c=>c.row_id===row);ok(!!choice,'available '+row);return {choice_id:choice.choice_id,command_id:id};};
 const act=async(g,row,id)=>{const c=await command(g,row,id),r=await g.submit(c);ok(r.status==='committed','commit '+row);return {c,r};};
 await act(g,'REST_HOME','WARM-1');await act(g,'WAIT_MINUTE','WARM-2');
 const stable=store.read(),frame=await g.readFrame();same(await g.readFrame(),frame,'warm frame identical');same(await g.readFrame(),frame,'second warm frame identical');
 ok(frame.receipts.length===2,'two receipts');ok(JSON.parse(stable).world.encounter.phase==='offered','encounter enabled');
 const corruptions=[
 ['NPC wage',v=>{v.world.npc.agreement.earned_minor++;v.world.npc.agreement.payable_minor++;}],
 ['NPC cursor',v=>{v.world.npc_clock.npc_revision++;}],
 ['receipt interval',v=>{v.receipts[0].receipt.end_ms++;}],
 ['receipt identity',v=>{v.receipts[0].receipt.actor_id='FIX-W';}],
 ['health head',v=>{v.world.health.actors[0].current_hp=9;}],
 ['encounter head',v=>{v.world.encounter.phase='active';}],
 ['epoch',v=>{v.world.epoch_id='OTHER';}],
 ];
 for(const [name,mutate] of corruptions){
  const root=JSON.parse(stable);mutate(root);const bad=canonicalWorldJson(root);
  ok(bad!==stable,'changed bytes '+name);
  ok(rawStore.compareAndSwap(stable,bad),'inject '+name);
  await denied(()=>g.readFrame(),'deny warm '+name);
  await denied(()=>g.submit({choice_id:'WAIT-2',command_id:'FORGED'}),'deny write '+name);
  ok(store.read()===bad,'no write on denial '+name);
  ok(rawStore.compareAndSwap(bad,stable),'restore '+name);
  same(await g.readFrame(),frame,'restored warm '+name);
 }
 const alternate=createAtomicMemoryStore();ok(alternate.compareAndSwap(null,initial),'initialize alternative');
 const other=createM1aDemoGateway({...opts,store:alternate});
 await act(other,'WAIT_MINUTE','ALT-1');await act(other,'WAIT_MINUTE','ALT-2');
 const altBytes=alternate.read(),altFrame=await other.readFrame();
 ok(altBytes!==stable,'different valid history same revision');
 ok(rawStore.compareAndSwap(stable,altBytes),'switch disposable test snapshot');
 same(await g.readFrame(),altFrame,'warm gateway validates divergent valid history');
 ok(rawStore.compareAndSwap(altBytes,stable),'return disposable original');
 same(await g.readFrame(),frame,'original branch restored');
 const c=await command(g,'REST_HOME','WARM-3');lose=true;
 same(await g.submit(c),{status:'pending'},'CAS loss pending');
 ok(store.read()===stable,'CAS loss preserves bytes');
 const committed=await g.submit(c);ok(committed.status==='committed','same command retry commits');
 const saved=store.read();same(await g.submit(c),committed,'duplicate exact receipt');ok(store.read()===saved,'duplicate no second commit');
 const finalFrame=await g.readFrame();ok(finalFrame.receipts.length===3,'only one additional receipt');
 const reopened=createM1aDemoGateway({...opts,store});same(await reopened.readFrame(),finalFrame,'cold gateway reconstructs exact frame');
 ok(store.read()===saved,'cold reopen exact bytes');
 return checks;
}
test('encounter-enabled warm historical cache cannot bypass causal validation or CAS',async()=>{const n=await checkWarmEncounterCache(load);assert.ok(n>50);console.log('Warm encounter-cache checks: '+n);});
