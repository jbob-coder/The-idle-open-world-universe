// Acceptance-only synthetic matrix; no gameplay or balance defaults are changed.
// Use the existing V4 initializer/host, not the E1-only historical store.
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {NATURAL_ATTRIBUTE_IDS} from './b2_training.mjs';
import {projectB2EmploymentStatus} from './b2_employment_status.mjs';
import {initializeFreshClockPreviewCandidate} from '../mobile/fresh_clock_initialization_candidate.mjs';
import {openMigratedGameplayCandidate} from '../mobile/migrated_gameplay_candidate.mjs';
import {createSkeletonFeatureReview} from '../mobile/skeleton_feature_review.mjs';
import {novelPassage} from '../mobile/b2_novel.mjs';
import {validTacticalReceipt} from './m3_encounter_review.mjs';
const load=p=>JSON.parse(readFileSync(new URL('../data/'+p,import.meta.url),'utf8'));
const digest=b=>createHash('sha256').update(b).digest('hex');
const epoch=()=> 'E-'+randomUUID().replace(/-/g,'');
const fixture=load('npcs/m1a_synthetic_agefree.review.json'),routeCatalog=load('world/local_route_design.json');
const healthPolicy=load('health/h1_synthetic_policy.review.json'),encounterReview=load('combat/m3_tactical_native_fixture.review.json');
for(const [tier,agility,balance] of [['low',7,7],['mid',8,7],['high',8,8]]) test('unemployed RPG path '+tier,async()=>{
 const dir=mkdtempSync(join(tmpdir(),'godseed-rpg-first-')),path=join(dir,'world.db'),e=epoch();
 const initial_values={...Object.fromEntries(NATURAL_ATTRIBUTE_IDS.map(id=>[id,8])),agility,balance};
 const naturalBalanceReview={version:8,policy_id:'NATURAL-STRENGTH-PRACTICE-REVIEW',initial_value:balance,sessions_per_point:2,initial_values,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:1000),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:Math.max(15000,120000-i*7500)),endurance_conditioning_ms_per_point:600000,strength_sessions_per_point:2};
 const featureReview={...createSkeletonFeatureReview({definition:load('abilities/meteorite_encounter_v01.review.json'),catalog:load('abilities/contact_bias_playtest_catalog_v01.review.json'),policy:load('abilities/contact_bias_playtest_mastery_v01.review.json'),healthPolicy,encounterDefinition:load('combat/m3_sparring_fixture.review.json')},digest),encounterReview,naturalBalanceReview};
 const opts={worldMode:'clock',profile:{version:2,name:'Review',alias:null,background:'family',custom:null,allocation:{'0:0':6},alignment:'Undefined'},digest,fixture,routeCatalog,journal:{readRaw:()=>null},assertExclusive:()=>true,expectedEpoch:e,featureReview};
 let db,host,seq=0,hosts=0,state;
 const port=()=>({exec:s=>db.exec(s),get:(s,...p)=>db.prepare(s).get(...p),run:(s,...p)=>db.prepare(s).run(...p),inTransaction:()=>db.isTransaction});
 const record=()=>db.prepare('SELECT * FROM preview_record').get();
 const root=()=>JSON.parse(record().bytes),has=row=>state.view.choices.some(c=>c.id===row+'-'+state.view.revision);
 const verifyUnemployed=()=>{assert.equal(projectB2EmploymentStatus(root().world)?.status,'none');assert.equal(root().world.economy.worker.agreement,null);};
 const bind=async()=>{host=openMigratedGameplayCandidate(port(),{...opts,owner:'RPG-HOST-'+(++hosts),newCommandId:()=> 'RPG-NATIVE-'+(++seq),renderPassage:novelPassage});state=await host.refresh();assert.equal(state.recoveryRequired,false);verifyUnemployed();};
 const act=async(row,fail=false)=>{
  const c=state.view.choices.find(x=>x.id===row+'-'+state.view.revision);assert.ok(c,'missing '+row+' '+state.view.revision);
  const before=record(),rev=state.view.revision;host.select(c.id);assert.deepEqual(record(),before);
  if(fail)db.exec("CREATE TRIGGER fail_tactical BEFORE UPDATE ON preview_record BEGIN SELECT RAISE(ABORT,'injected rollback'); END");
  state=await host.continue();
  if(fail){assert.equal(state.pending,true);assert.deepEqual(record(),before);db.exec('DROP TRIGGER fail_tactical');state=await host.refresh();}
  assert.equal(state.pending,false);assert.equal(state.recoveryRequired,false);assert.equal(state.view.revision,rev+1);
  const r=root().receipts.at(-1).receipt;assert.equal(r.source_row_id,row);verifyUnemployed();return r;
 };
 const reopen=async()=>{const before=record(),passages=state.passages;host.close();host=null;db.close();db=new DatabaseSync(path);await bind();assert.deepEqual(record(),before);assert.deepEqual(state.passages,passages);};
 try{
  db=new DatabaseSync(path);db.exec('PRAGMA journal_mode=DELETE; PRAGMA synchronous=EXTRA');
  assert.equal(initializeFreshClockPreviewCandidate(port(),opts).status,'initialized');assert.equal(root().world.epoch_id,e);assert.equal(root().revision,0);
  await bind();const economy=root().world.economy;assert.equal(has('M3_TACTICAL_ENTER'),false);
  for(let i=0;i<6;i++)await act('REST_HOME');
  let routeMs=0;
  for(const row of ['TRAVEL','RESUME','TRAVEL','RESUME','RESUME']){const r=await act(row);routeMs+=r.end_ms-r.start_ms;assert.equal(r.end_ms-r.start_ms,3000);}
  assert.equal(routeMs,15000);assert.equal(root().world.player.location_id,'LOC-0003');
  let waits=0;while(waits<360&&!has('M3_TACTICAL_ENTER')){await act('WAIT');waits++;}
  const entered=await act('M3_TACTICAL_ENTER');assert.equal(validTacticalReceipt(entered,e),true);assert.equal(has('M3_TACTICAL_STRIKE'),agility>=8);
  await act('M3_TACTICAL_GUARD');assert.equal(has('M3_TACTICAL_STRIKE'),balance>=8);
  const r=await act(balance>=8?'M3_TACTICAL_STRIKE':'M3_TACTICAL_GUARD',true);assert.equal(r.own_effects[0].own_hp_lost,balance>=8?3:0);
  await reopen();
  const end=await act('M3_TACTICAL_WITHDRAW');assert.equal(end.own_effects[0].ending,'withdrawn');assert.equal(has('M3_TACTICAL_ENTER'),false);
  assert.deepEqual(root().world.economy,economy);assert.equal(root().receipts.some(x=>['APPLY_JOB','ACCEPT_JOB','WORK_SHIFT'].includes(x.receipt.source_row_id)),false);
  await reopen();const done=record();host.close();host=null;
  assert.throws(()=>openMigratedGameplayCandidate(port(),{...opts,expectedEpoch:epoch(),owner:'FOREIGN',newCommandId:()=> 'NEVER'}));assert.deepEqual(record(),done);
  console.log('RPG_FIRST_RESULT '+JSON.stringify({tier,agility,balance,routeMs,waits,actions:done.revision,heavyStrike:balance>=8,hpLost:r.own_effects[0].own_hp_lost,occupation:'none',coldReopens:2,rollbackRecovered:true}));
 }finally{try{host?.close();}finally{db?.close();rmSync(dir,{recursive:true,force:true});}}
});
