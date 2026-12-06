// Review-only native ESM runner, exact dependency byte pins.
// GODSEED_ABILITIES_DIR=/pinned/307 GODSEED_AWAKENING_DIR=/pinned/308 node --test docs/qa/check_meteorite_narrative_review.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {previewMeteoriteNarrative as preview} from './meteorite_narrative_review.mjs';
const ab=process.env.GODSEED_ABILITIES_DIR,aw=process.env.GODSEED_AWAKENING_DIR;
assert(ab&&aw,'set pinned directories');
function pin(dir,path,sha){const p=resolve(dir,path),b=readFileSync(p);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha);return p;}
const load=async(dir,path,sha)=>import(pathToFileURL(pin(dir,path,sha)).href);
const json=(dir,path,sha)=>JSON.parse(readFileSync(pin(dir,path,sha),'utf8'));
pin(ab,'tools/pilot_mastery_review.mjs','9bead56529966cb69ad395e9e72156207c345d11');
const {createMeteoriteEncounterReview}=await load(ab,'tools/meteorite_encounter_review.mjs','ee56ed5af4339ec737a47225ad1d2eac0892379f');
const {createCoreAcquisitionReview}=await load(aw,'docs/qa/core_acquisition_review.mjs','4fb6aa6d5cd58767c31ff3b8ded2efb5cdeca92f');
const definition=json(ab,'data/abilities/meteorite_encounter_v01.review.json','097a939fe2badf8bb19f6556ddbb32cc732bfabe'),catalog=json(ab,'data/abilities/pilot_owner_rules_v03.review.json','3b21da26985707e284441ca394f5f8b7b0904dfd'),policy=json(ab,'data/abilities/pilot_mastery_calibration_v01.review.json','ff99ff77703f577031f61bd735cb1f78329ce9e9');
function register({test,assert,preview,createMeteoriteEncounterReview,createCoreAcquisitionReview,definition,catalog,policy}){
 const scene=createMeteoriteEncounterReview(definition,catalog,policy),allocation=definition.initialAllocation,F=allocation.fragmentId,A='FIX-A';
 const acquire=createCoreAcquisitionReview(catalog.abilities.map(a=>({core:a.id,potentials:policy.ranks}))).stage;
 function fixture(){
  let revision=0,now=10000,known=null;
  let root={world:'FIX-W',epoch:'FIX-E',revision:0,actors:{[A]:{core:null,potential:null,basicUnderstanding:false,acquisition:null}},fragments:{[F]:{id:F,core:allocation.coreId,potential:allocation.potentialRank,custodian:null,inert:false}},ops:[],evidence:[]};
  const frame=()=>({worldId:root.world,epochId:root.epoch,actorId:A,revision,locationId:definition.locationId,inTransit:false,clock:true,access:true,visible:true,knownFragmentId:known,awakened:root.actors[A].core!==null});
  const frag=()=>({worldId:root.world,epochId:root.epoch,...allocation,locationId:definition.locationId,custodianId:root.fragments[F].custodian,inert:root.fragments[F].inert});
  function act(row){
   const request={id:'C'+revision,row,revision,choiceId:row+'-'+revision,preparedMs:now};
   const intent=scene.bindPrepared(frame(),frag(),now,{command_id:request.id,choice_id:request.choiceId,row_id:row,prepared_ms:now,world_id:root.world,epoch_id:root.epoch,actor_id:A,actor_visible_revision:revision});
   let result;
   if(intent.kind==='inspect'){known=F;result={kind:'inspected',fragment:F};}
   else{const cmd={world:root.world,epoch:root.epoch,expected:revision,id:request.id,actor:A,kind:intent.kind,fragment:F,proof:'P'+revision};const proof={id:cmd.proof,actor:A,kind:cmd.kind,fragment:F,world:cmd.world,epoch:cmd.epoch,expected:revision,commandId:cmd.id,eligible:true};const staged=acquire(root,cmd,proof);root=staged.next;result=staged.receipt.effect;}
   revision++;now=intent.endMs;root.revision=revision;
   const receipt={request,result};return {receipt,intent,passage:preview(receipt,intent)};
  }
  return {act,view:()=>scene.project(frame(),frag()),actor:()=>root.actors[A],fragment:()=>root.fragments[F]};
 }
 test('actual stage selects three distinct authored identities',()=>{
  const f=fixture(),a=f.act('M2_INSPECT'),b=f.act('M2_CLAIM'),c=f.act('M2_ACTIVATE');
  assert.deepEqual([a,b,c].map(x=>x.passage.variantId),['M2-METEORITE-INSPECT-01','M2-METEORITE-CLAIM-01','M2-METEORITE-ACTIVATE-01']);
  assert.equal(f.actor().core,allocation.coreId);assert.equal(f.fragment().inert,true);assert.deepEqual(f.view().choices,[]);
  for(const x of [a,b,c]){const before=JSON.stringify([x.receipt,x.intent]);assert.deepEqual(preview(x.receipt,x.intent),x.passage);assert.equal(JSON.stringify([x.receipt,x.intent]),before);assert(Object.isFrozen(x.passage));}
 });
 test('claim first reveals no core or rank and cannot activate before inspection',()=>{
  const f=fixture(),c=f.act('M2_CLAIM');assert.equal(f.actor().core,null);assert.equal(f.fragment().inert,false);assert(!c.passage.text.includes('Contact Bias'));assert(!c.passage.text.includes('E rank'));assert.deepEqual(f.view().choices.map(x=>x.rowId),['M2_INSPECT']);assert.throws(()=>f.act('M2_ACTIVATE'));f.act('M2_INSPECT');assert(f.act('M2_ACTIVATE').passage);
 });
 test('reserved command identities match actual prepared admission',()=>{
  for(const commandId of ['__proto__','prototype','constructor','C0']){
   const f=fixture(),x=f.act('M2_INSPECT');
   const frame={worldId:'FIX-W',epochId:'FIX-E',actorId:A,revision:0,locationId:definition.locationId,inTransit:false,clock:true,access:true,visible:true,knownFragmentId:null,awakened:false};
   const fragment={worldId:'FIX-W',epochId:'FIX-E',...allocation,locationId:definition.locationId,custodianId:null,inert:false};
   const binding={...x.intent.binding,command_id:commandId};
   const receipt={...x.receipt,request:{...x.receipt.request,id:commandId}};
   const intent={...x.intent,binding};
   if(commandId==='C0'){
    assert.deepEqual(scene.bindPrepared(frame,fragment,10000,binding),intent);
    assert.deepEqual(preview(receipt,intent),x.passage);
   }else{
    assert.throws(()=>scene.bindPrepared(frame,fragment,10000,binding));
    assert.equal(preview(receipt,intent),null,commandId);
   }
  }
 });
 test('binding and stage substitutions rejected',()=>{
  const f=fixture(),x=f.act('M2_INSPECT');
  for(const patch of [{id:'OTHER'},{row:'M2_CLAIM'},{revision:1},{choiceId:'M2_INSPECT-1'},{preparedMs:10001}])assert.equal(preview({...x.receipt,request:{...x.receipt.request,...patch}},x.intent),null);
  for(const patch of [{kind:'claim'},{sceneId:'OTHER'},{eventId:'OTHER'},{fragmentId:'OTHER'},{locationId:'OTHER'},{endMs:15001}])assert.equal(preview(x.receipt,{...x.intent,...patch}),null);
  assert.equal(preview(x.receipt,{...x.intent,binding:{...x.intent.binding,actor_id:''}}),null);
 });
 test('unearned awakening and altered effects rejected',()=>{
  const f=fixture(),i=f.act('M2_INSPECT'),c=f.act('M2_CLAIM'),a=f.act('M2_ACTIVATE');
  assert.equal(preview({...i.receipt,result:a.receipt.result},i.intent),null);assert.equal(preview({...c.receipt,result:a.receipt.result},c.intent),null);
  for(const patch of [{kind:'claim'},{fragment:'OTHER'},{core:'OTHER'},{potential:'S'},{basicUnderstanding:false},{mastery:1}])assert.equal(preview({...a.receipt,result:{...a.receipt.result,...patch}},a.intent),null);
  const hostile={...a.receipt.result};Object.defineProperty(hostile,'core',{enumerable:true,get(){throw Error('getter invoked');}});assert.equal(preview({...a.receipt,result:hostile},a.intent),null);
  assert.equal(preview(null,a.intent),null);assert.equal(preview(a.receipt,null),null);
 });
}

register({test,assert,preview,createMeteoriteEncounterReview,createCoreAcquisitionReview,definition,catalog,policy});
