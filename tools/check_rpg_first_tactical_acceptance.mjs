// Acceptance-only synthetic matrix; no gameplay or balance defaults are changed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {NATURAL_ATTRIBUTE_IDS} from './b2_training.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from './m1a_demo_gateway.mjs';
import {openDurableWorldStore} from './durable_world_store.mjs';
import {createM1aPlayerSession} from './m1a_player_session.mjs';
import {projectB2EmploymentStatus} from './b2_employment_status.mjs';
import {novelPassage} from '../mobile/b2_novel.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const subjects=[{actor_id:'FIX-P',current_hp:10,max_hp:10,initialization_id:'INIT-P'},{actor_id:'FIX-W',current_hp:10,max_hp:10,initialization_id:'INIT-W'}];
const healthReview={policy:read('../data/health/h1_synthetic_policy.review.json'),subjects,eligible:subjects.map(x=>({actor_id:x.actor_id,allowed:true}))};
const fixture=read('../data/npcs/m1a_synthetic_agefree.review.json'),routeCatalog=read('../data/world/local_route_design.json'),encounterReview=read('../data/combat/m3_tactical_fixture.review.json');
for(const [tier,agility,balance] of [['low',7,7],['mid',8,7],['high',8,8]]) test('unemployed RPG path '+tier,async()=>{
 const dir=mkdtempSync(join(tmpdir(),'godseed-rpg-first-')),path=join(dir,'world.sqlite');
 const storageOpts={identity:{world_id:'M1A-FIX',seed:NPC_CLOCK_FIXTURE_SEED},recordFormat:'m1a-demo-gateway-v1',segmentSize:2};
 const initial_values={...Object.fromEntries(NATURAL_ATTRIBUTE_IDS.map(id=>[id,8])),agility,balance};
 const naturalBalanceReview={version:8,policy_id:'NATURAL-STRENGTH-PRACTICE-REVIEW',initial_value:balance,sessions_per_point:2,initial_values,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:1000),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500)),endurance_conditioning_ms_per_point:600000,strength_sessions_per_point:2};
 const opts={fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch:'M3-TACTICAL-A',healthReview,encounterReview,naturalBalanceReview,economyReview:true};
 let store=openDurableWorldStore(path,{...storageOpts,mode:'create'}),gateway,session,n=0,reject=false;
 const bind=()=>{const port={read:()=>store.read(),compareAndSwap:(a,b)=>{if(reject){reject=false;return false;}return store.compareAndSwap(a,b);}};gateway=createM1aDemoGateway({...opts,store:port});session=createM1aPlayerSession({gateway,expectedEpoch:opts.expectedEpoch,newCommandId:()=>'RPG-'+(++n),renderPassage:novelPassage});};
 const root=()=>JSON.parse(store.read()),has=async row=>(await gateway.readView()).choices.some(c=>c.row_id===row);
 const verifyUnemployed=()=>{assert.equal(projectB2EmploymentStatus(root().world)?.status,'none');assert.equal(root().world.economy.worker.agreement,null);};
 const act=async(row,fault=false)=>{const v=await gateway.readView(),c=v.choices.find(x=>x.row_id===row);assert.ok(c,'missing '+row);
  const before=store.read();await session.refresh();session.select(c.choice_id);assert.equal(store.read(),before);
  if(fault)reject=true;let s=await session.continue();
  if(fault){assert.equal(s.pending,true);assert.equal(store.read(),before);s=await session.refresh();}
  assert.equal(s.pending,false);assert.equal(s.recoveryRequired,false);assert.equal(s.view.revision,v.actor_visible_revision+1);
  const receipt=(await gateway.readFrame()).receipts.at(-1);assert.equal(receipt.source_row_id,row);verifyUnemployed();
  const bytes=store.read();assert.deepEqual((await gateway.submit({choice_id:receipt.source_choice_id,command_id:receipt.command_id})).receipt,receipt);assert.equal(store.read(),bytes);return receipt;
 };
 const reopen=async()=>{const before=store.read(),frame=await gateway.readFrame();store.close();store=openDurableWorldStore(path,storageOpts);bind();assert.deepEqual(await gateway.readFrame(),frame);assert.equal(store.read(),before);await session.refresh();verifyUnemployed();};
 try{
  bind();await gateway.readView();verifyUnemployed();const economy=root().world.economy;
  assert.equal(await has('M3_TACTICAL_ENTER'),false);
  for(let i=0;i<6;i++)await act('REST_HOME');
  let routeMs=0;
  for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME']){const r=await act(row);routeMs+=r.end_ms-r.start_ms;assert.equal(r.end_ms-r.start_ms,3000);}
  assert.equal(routeMs,15000);assert.equal((await gateway.readView()).location.anchor_id,'LOC-0003');
  let waits=0;while(waits<360&&!await has('M3_TACTICAL_ENTER')){await act('WAIT');waits++;}
  await act('M3_TACTICAL_ENTER');assert.equal(await has('M3_TACTICAL_STRIKE'),agility>=8);
  await act('M3_TACTICAL_GUARD');assert.equal(await has('M3_TACTICAL_STRIKE'),balance>=8);
  if(balance<8){const v=await gateway.readView(),before=store.read();assert.equal((await gateway.submit({choice_id:'M3_TACTICAL_STRIKE-'+v.actor_visible_revision,command_id:'RPG-DENY'})).status,'rejected');assert.equal(store.read(),before);}
  const r=await act(balance>=8?'M3_TACTICAL_STRIKE':'M3_TACTICAL_GUARD',true);assert.equal(r.own_effects[0].own_hp_lost,balance>=8?3:0);
  await reopen();
  const end=await act('M3_TACTICAL_WITHDRAW');assert.equal(end.own_effects[0].ending,'withdrawn');assert.equal(await has('M3_TACTICAL_ENTER'),false);
  assert.deepEqual(root().world.economy,economy);assert.equal((await gateway.readFrame()).receipts.some(r=>['APPLY_JOB','ACCEPT_JOB','WORK_SHIFT'].includes(r.source_row_id)),false);
  await reopen();console.log('RPG_FIRST_RESULT '+JSON.stringify({tier,agility,balance,routeMs,waits,actions:n,heavyStrike:balance>=8,hpLost:r.own_effects[0].own_hp_lost,occupation:'none',coldReopens:2,rollbackRecovered:true}));
 }finally{store?.close();rmSync(dir,{recursive:true,force:true});}
});
