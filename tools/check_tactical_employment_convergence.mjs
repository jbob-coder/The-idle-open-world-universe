// Cross-domain acceptance for existing review flags, not production policy.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {createAtomicMemoryStore} from './world_persistence_reference.mjs';
import {openDurableWorldStore} from './durable_world_store.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {novelPassage} from '../mobile/b2_novel.mjs';
import {combatContext} from '../mobile/combat_context.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
for(const mode of ['memory','sqlite'])test(mode+' simultaneous employment reapplication and tactical encounter',async()=>{
 const dir=mode==='sqlite'?mkdtempSync(join(tmpdir(),'godseed-cross-domain-')):null,path=dir?join(dir,'world.sqlite'):null;
 const storage={identity:{world_id:'M1A-FIX',seed:NPC_CLOCK_FIXTURE_SEED},recordFormat:'m1a-demo-gateway-v1',segmentSize:2};
 const opts={fixture:load('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog:load('../data/world/local_route_design.json'),npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'M3-TACTICAL-A',economyReview:true,employmentReapplicationReview:true,healthReview:{policy:load('../data/health/h1_synthetic_policy.review.json'),subjects:[{actor_id:'FIX-P',current_hp:10,max_hp:10,initialization_id:'INIT-P'},{actor_id:'FIX-W',current_hp:10,max_hp:10,initialization_id:'INIT-W'}],eligible:[{actor_id:'FIX-P',allowed:true},{actor_id:'FIX-W',allowed:true}]},encounterReview:load('../data/combat/m3_tactical_fixture.review.json')};
 let store=dir?openDurableWorldStore(path,{...storage,mode:'create'}):createAtomicMemoryStore(),gateway,session,seq=0;
 const bind=async()=>{gateway=createM1aDemoGateway({...opts,store});session=createM1aPlayerSession({gateway,expectedEpoch:opts.expectedEpoch,newCommandId:()=> 'CROSS-'+(++seq),renderPassage:novelPassage});assert.equal((await session.refresh()).recoveryRequired,false);};
 const has=async row=>(await gateway.readView()).choices.some(c=>c.row_id===row);
 const act=async row=>{const v=await gateway.readView(),c=v.choices.find(x=>x.row_id===row);assert.ok(c,'missing '+row+' at revision '+v.actor_visible_revision);const before=store.read();session.select(c.choice_id);assert.equal(store.read(),before);const s=await session.continue();assert.equal(s.pending,false);assert.equal(s.recoveryRequired,false);assert.equal(s.view.revision,v.actor_visible_revision+1);return (await gateway.readFrame()).receipts.at(-1);};
 const world=()=>JSON.parse(store.read()).world;
 try{
  await bind();
  for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])await act(row);
  const original=await act('APPLY_JOB'),oldOffer=world().economy.jobOffer;
  for(const row of ['RETURN','RESUME','RESUME','RETURN','RESUME'])await act(row);
  for(let i=0;i<6;i++)await act('REST_HOME');
  for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME'])await act(row);
  assert.equal(await has('ACCEPT_JOB'),false);assert.equal(await has('APPLY_JOB'),true);
  const renewed=await act('APPLY_JOB');assert.notEqual(world().economy.jobOffer.id,oldOffer.id);
  assert.deepEqual(world().economy.employment_history[0].offer,oldOffer);assert.deepEqual(renewed.own_effects,original.own_effects);
  await act('ACCEPT_JOB');await act('WORK_SHIFT');await act('BUY_SUPPLY');
  assert.equal(world().economy.worker.agreement.paid_minor,30);assert.equal(world().economy.shop.inventory[0].quantity,1);
  for(let i=0;i<120&&!await has('M3_TACTICAL_ENTER');i++)await act('WAIT');
  await act('M3_TACTICAL_ENTER');assert.ok(combatContext(session.state().view));assert.equal(await has('WORK_SHIFT'),false);
  const light=await act('M3_TACTICAL_STRIKE');assert.equal(light.own_effects[0].own_hp_lost,1);
  const midBytes=store.read(),midFrame=await gateway.readFrame();
  if(dir){store.close();store=openDurableWorldStore(path,storage);}
  await bind();assert.deepEqual(await gateway.readFrame(),midFrame);assert.equal(store.read(),midBytes);
  assert.deepEqual((await gateway.submit({choice_id:light.source_choice_id,command_id:light.command_id})).receipt,light);assert.equal(store.read(),midBytes);
  await act('M3_TACTICAL_GUARD');const end=await act('M3_TACTICAL_STRIKE');assert.equal(end.own_effects[0].ending,'completed');assert.equal(combatContext(session.state().view),null);
  assert.equal((await gateway.readView()).own_status.health.current,9);
  assert.equal(await has('WORK_SHIFT'),true);assert.equal(world().economy.worker.agreement.paid_minor,30);
  assert.equal(world().economy.worker.accounts.worker.lots.reduce((n,l)=>n+l.amount_minor,0),10);
  assert.equal(world().economy.employment_history.length,1);assert.equal(world().economy.shop.inventory[0].quantity,1);
  const final=store.read(),frame=await gateway.readFrame();await bind();assert.deepEqual(await gateway.readFrame(),frame);assert.equal(store.read(),final);
  assert.throws(()=>createM1aDemoGateway({...opts,store,employmentReapplicationReview:false}),/employment reapplication config mismatch/);
  console.log(mode+' combined committed actions: '+frame.receipts.length);
 }finally{store?.close?.();if(dir)rmSync(dir,{recursive:true,force:true});}
});
