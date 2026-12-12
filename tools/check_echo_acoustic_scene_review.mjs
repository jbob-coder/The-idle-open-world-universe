import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createEchoAcousticSceneReview} from './echo_acoustic_scene_review.mjs';
import {createB2EchoPracticeReview} from './b2_echo_practice_review.mjs';
import {createB2AwakeningReview} from './b2_awakening_review.mjs';
import {createCoreAcquisitionReview} from '../docs/qa/core_acquisition_review.mjs';
import {STATUS_PINS} from './b2_verified_ability_page.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const scene=load('../data/abilities/echo_acoustic_scene_v01.review.json'),catalog=load('../data/abilities/pilot_owner_rules_v03.review.json'),policy=load('../data/abilities/pilot_mastery_calibration_v01.review.json');
const copy=x=>JSON.parse(JSON.stringify(x));
const frame={worldId:'W',epochId:'EP',actorId:'P',revision:4,nowMs:86400000,locationId:scene.locationId,clock:true,inTransit:false,access:true,actor:{actorId:'P',coreId:'AB-00002',rank:'E',awakenedAtMs:86390000}};
const action={worldId:'W',epochId:'EP',actorId:'P',revision:4,commandId:'CMD4',rowId:'TRAIN_ECHO_NEAR',startMs:frame.nowMs,endMs:frame.nowMs+60000,techniqueId:'AB-00002-N01'};
const snapshot=f=>({worldId:f.worldId,epochId:f.epochId,actorId:f.actorId,revision:f.revision,sceneId:scene.sceneId,locationId:scene.locationId,access:true,canEmit:true,reflectors:copy(scene.initialReflectorStates)});
test('authored path lengths produce deterministic returns, blocking changes observations',()=>{
 const p=createEchoAcousticSceneReview(scene,snapshot);assert.equal(p.available(frame),true);
 const out=p.observe(frame,action);assert.equal(out.length,6);assert.deepEqual(out[0].sample.roundTripUs,[6000,12000]);assert.deepEqual(out[5].sample.roundTripUs,[6000,12000]);
 assert.equal(out[5].sample.endMs,frame.nowMs+55000);assert.deepEqual(p.observe(frame,action),out);
 const changed=copy(scene);changed.reflectors[0].oneWayMm=680;assert.deepEqual(createEchoAcousticSceneReview(changed,snapshot).observe(frame,action)[0].sample.roundTripUs,[4000,12000]);
 const blocked=createEchoAcousticSceneReview(scene,f=>{const s=snapshot(f);s.reflectors[0].state='blocked';return s;});
 assert.deepEqual(blocked.observe(frame,action)[0].sample.roundTripUs,[12000]);
 const none=createEchoAcousticSceneReview(scene,f=>{const s=snapshot(f);s.reflectors.forEach(r=>r.state='absorbing');return s;});
 assert.equal(none.available(frame),true);assert.deepEqual(none.observe(frame,action)[0].sample.roundTripUs,[]);
 assert.equal(JSON.stringify(scene),JSON.stringify(load('../data/abilities/echo_acoustic_scene_v01.review.json')));
});
test('missing, stale, foreign and invalid evidence fail closed',()=>{
 const missing=createEchoAcousticSceneReview(scene,()=>null);assert.equal(missing.available(frame),false);assert.throws(()=>missing.observe(frame,action));
 const p=createEchoAcousticSceneReview(scene,snapshot);assert.equal(p.available({...frame,locationId:'LOC-0002'}),false);assert.equal(p.available({...frame,actor:{...frame.actor,coreId:'AB-00001'}}),false);
 assert.throws(()=>p.observe(frame,{...action,revision:5}));assert.throws(()=>p.observe(frame,{...action,endMs:action.endMs+1}));
 for(const k of ['actorId','epochId','worldId','revision','sceneId','locationId']){
  const bad=createEchoAcousticSceneReview(scene,f=>({...snapshot(f),[k]:k==='revision'?3:'BAD'}));assert.throws(()=>bad.available(frame));
 }
 const noemit=createEchoAcousticSceneReview(scene,f=>({...snapshot(f),canEmit:false}));assert.equal(noemit.available(frame),false);
 const bad=createEchoAcousticSceneReview(scene,f=>({...snapshot(f),reflectors:[]}));assert.throws(()=>bad.available(frame));
 const dup=copy(scene);dup.reflectors[1].id=dup.reflectors[0].id;assert.throws(()=>createEchoAcousticSceneReview(dup,snapshot));
 assert.throws(()=>createEchoAcousticSceneReview({...scene,runtimeAdmission:true},snapshot));
});
test('authored alternate allocation and acoustic source feed actual B2 stage without invented identities',()=>{
 const def=load('../data/abilities/echo_meteorite_encounter_v01.review.json');assert.deepEqual(def.initialAllocation,scene.allocation);assert.ok(!def.passages.awakened.includes('traction'));
 const base=createB2AwakeningReview({definition:def,catalog,policy,createAcquisition:createCoreAcquisitionReview,masteryReview:true,statusReviewPins:STATUS_PINS});
 const p=createEchoAcousticSceneReview(scene,snapshot),a=createB2EchoPracticeReview({base,catalog,policy,...p});
 let w={world_id:'W',epoch_id:'EP',revision:0,now_ms:86400000,player:{actor_id:'P',location_id:'LOC-0002',transit:null}},s=a.open(w);
 function act(row,ms=5000){const out=a.advance(w,s,row,'C'+w.revision,w.now_ms+ms);s=out.state;w={...w,now_ms:w.now_ms+ms,revision:w.revision+1};return out;}
 act('M2_INSPECT');act('M2_CLAIM');assert.equal(act('M2_ACTIVATE').effects[0].core,'AB-00002');
 assert.equal(s.acquisition.fragments[scene.allocation.fragmentId].inert,true);assert.equal(s.acquisition.fragments[scene.allocation.fragmentId].custodian,'P');
 act('WAIT');w={...w,player:{...w.player,location_id:scene.locationId}};
 assert.ok(a.choices(w,s).some(x=>x.rowId==='TRAIN_ECHO_NEAR'));const out=act('TRAIN_ECHO_NEAR',60000);
 assert.equal(out.effects[0].qualifying_ms,30000);assert.equal(out.effects[0].mastery_delta,120000);
 assert.deepEqual(out.effects[0].measurements[0].estimates,[{distanceMm:1020,uncertaintyMm:300}]);assert.deepEqual(out.facts,[]);
 assert.ok(!JSON.stringify(out.effects).includes('ECHO-REF-'));assert.equal(a.status(w,s).title,'Echo Census');
});
