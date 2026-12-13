// Native cross-domain gateway/session acceptance and legacy SQLite rejection characterization.
// Direct review-only composition, not native application admission or production canon.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {openDurableWorldStore} from './durable_world_store.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {createSkeletonFeatureReview} from '../mobile/skeleton_feature_review.mjs';
import {novelPassage} from '../mobile/b2_novel.mjs';
import {combatContext} from '../mobile/combat_context.mjs';
import {projectOwnedInventory} from '../mobile/owned_inventory_model.mjs';
const load=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const identity={world_id:'M1A-FIX',seed:NPC_CLOCK_FIXTURE_SEED},storage={identity,recordFormat:'m1a-demo-gateway-v1'};
function reviewOptions(){
 const nativeFeatures=createSkeletonFeatureReview({definition:load('data/abilities/meteorite_encounter_v01.review.json'),catalog:load('data/abilities/contact_bias_playtest_catalog_v01.review.json'),policy:load('data/abilities/contact_bias_playtest_mastery_v01.review.json'),healthPolicy:load('data/health/h1_synthetic_policy.review.json'),encounterDefinition:load('data/combat/m3_sparring_fixture.review.json')},bytes=>createHash('sha256').update(bytes).digest('hex'));
 return {fixture:load('data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog:load('data/world/local_route_design.json'),npcClock:true,seed:identity.seed,expectedEpoch:'M3-TACTICAL-B',...nativeFeatures,encounterReview:load('data/combat/m3_tactical_fixture.review.json'),workRoleReview:true};
}
test('historical file SQLite store refuses fresh cross-domain epoch without committing',()=>{
 const dir=mkdtempSync(join(tmpdir(),'godseed-cross-domain-fence-')),path=join(dir,'world.sqlite');
 let store;
 try{
  store=openDurableWorldStore(path,{...storage,mode:'create'});
  assert.equal(store.read(),null);
  assert.throws(()=>createM1aDemoGateway({...reviewOptions(),store}),/invalid M1-A checkpoint envelope/);
  assert.equal(store.read(),null);store.close();store=openDurableWorldStore(path,storage);assert.equal(store.read(),null);
 }finally{store?.close();rmSync(dir,{recursive:true,force:true});}
});
test('one memory world in native Node: awakening, economy, role, tactical encounter and recovery',async()=>{
 const opts=reviewOptions();
 let store,gateway,session,state,seq=0,reopens=0;
 const bind=async()=>{gateway=createM1aDemoGateway({...opts,store});session=createM1aPlayerSession({gateway,newCommandId:()=>'CROSS-'+(++seq),expectedEpoch:opts.expectedEpoch,renderPassage:novelPassage});state=await session.refresh();assert.equal(state.recoveryRequired,false);};
 const inventory=()=>projectOwnedInventory(state.view);
 const choices=async()=> (await gateway.readView()).choices;
 const available=async row=>(await choices()).some(c=>c.row_id===row);
 const act=async row=>{
  const v=await gateway.readView(),c=v.choices.find(x=>x.row_id===row);
  assert.ok(c,'unavailable '+row+' at '+v.display_date+' choices '+v.choices.map(x=>x.row_id).join(','));
  const bytes=store.read();session.select(c.choice_id);assert.equal(store.read(),bytes);
  state=await session.continue();assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,v.actor_visible_revision+1);
  const receipt=(await gateway.readFrame()).receipts.at(-1);
  assert.equal(receipt.source_row_id,row);return receipt;
 };
 const reopen=async()=>{
  const bytes=store.read(),frame=await gateway.readFrame(),passages=state.passages;
  store=createAtomicMemoryStore();assert.equal(store.compareAndSwap(null,bytes),true);await bind();reopens++;
  assert.equal(store.read(),bytes);assert.deepEqual(await gateway.readFrame(),frame);assert.deepEqual(state.passages,passages);
 };
 const retry=async receipt=>{const before=store.read();assert.deepEqual((await gateway.submit({choice_id:receipt.source_choice_id,command_id:receipt.command_id})).receipt,receipt);assert.equal(store.read(),before);};
 const move=async(target,row)=>{for(let i=0;i<15&&(await gateway.readView()).location.anchor_id!==target;i++){const v=await gateway.readView();await act(v.location.route_id?'RESUME':row);}assert.equal((await gateway.readView()).location.anchor_id,target);};
 try{
  store=createAtomicMemoryStore();await bind();assert.deepEqual(inventory(),[]);
  for(let i=0;i<6;i++)await act('REST_HOME');
  await move('LOC-0002','TRAVEL');await act('M2_INSPECT');await act('M2_CLAIM');
  assert.deepEqual(inventory(),[{item_id:'METEORITE-FRAGMENT',quantity:1,label:'Meteorite fragment'}]);
  await reopen();const awakening=await act('M2_ACTIVATE');await retry(awakening);await reopen();
  assert.equal((await gateway.readView()).known_capabilities.length,1);
  assert.equal(await available('M2_ACTIVATE'),false);
  await move('LOC-0003','TRAVEL');
  await act('APPLY_JOB');await act('ACCEPT_JOB');const wage=await act('WORK_SHIFT');await retry(wage);const purchase=await act('BUY_SUPPLY');await retry(purchase);
  const owned=inventory();assert.equal(owned.length,2);assert.equal(owned.find(x=>x.item_id==='METEORITE-INERT')?.quantity,1);assert.equal(owned.find(x=>x.item_id==='ECO-SUPPLY')?.quantity,1);
  const money=(await gateway.readView()).own_status.credits;assert.deepEqual(money,{clean_minor:10,dirty_minor:0});await reopen();
  await act('LOOK');await act('GREET');await act('TALK');await act('ASK_NAME');const role=await act('ASK_WORK_ROLE');assert.equal(role.outcome,'completed');
  assert.equal(role.visible_counterparty_response.text,'I do maintenance work in this building.');assert.equal(await available('ASK_WORK_ROLE'),false);
  await retry(role);await reopen();
  for(let i=0;i<360&&!(await available('M3_TACTICAL_ENTER'));i++)await act('WAIT');
  await act('M3_TACTICAL_ENTER');assert.ok(combatContext(state.view));
  const hit=await act('M3_TACTICAL_STRIKE');assert.equal(hit.own_effects[0].own_hp_lost,1);await retry(hit);await reopen();assert.ok(combatContext(state.view));
  await act('M3_TACTICAL_GUARD');const finish=await act('M3_TACTICAL_STRIKE');assert.equal(finish.own_effects[0].ending,'completed');
  assert.equal((await gateway.readView()).own_status.health.current,9);assert.equal(combatContext(state.view),null);
  assert.deepEqual(inventory(),owned);assert.deepEqual((await gateway.readView()).own_status.credits,money);
  assert.equal((await gateway.readView()).known_capabilities.length,1);
  await move('LOC-0001','RETURN');await act('REST_HOME');
  assert.equal((await gateway.readView()).own_status.health.current,10);
  await reopen();assert.deepEqual(inventory(),owned);assert.deepEqual((await gateway.readView()).own_status.credits,money);
  assert.ok((await gateway.readView()).visible_facts.some(f=>f.text===role.visible_counterparty_response.text));
  const final=await gateway.readFrame();assert.equal(final.receipts.length,state.view.revision);
  assert.equal(new Set(final.receipts.map(r=>r.command_id)).size,final.receipts.length);
  assert.equal(final.receipts.filter(r=>r.source_row_id==='M2_ACTIVATE').length,1);
  assert.equal(final.receipts.filter(r=>r.source_row_id==='BUY_SUPPLY').length,1);
  assert.equal(final.receipts.filter(r=>r.source_row_id==='ASK_WORK_ROLE').length,1);
  const before=store.read();assert.equal((await gateway.submit({choice_id:awakening.source_choice_id,command_id:'CROSS-STALE'})).status,'rejected');assert.equal(store.read(),before);
  console.log('CROSS_DOMAIN_RESULT '+JSON.stringify({actions:final.receipts.length,reopens,credits:money,inventory:owned,health:final.view.own_status.health.current,coreCount:final.view.known_capabilities.length}));
 }finally{store?.close();rmSync(dir,{recursive:true,force:true});}
});
