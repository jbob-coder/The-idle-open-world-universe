import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {canonicalWorldJson as canon} from './world_persistence_reference.mjs';
import {createCoreAcquisitionReview} from '../docs/qa/core_acquisition_review.mjs';
import {createPilotMasteryReview} from './pilot_mastery_review.mjs';
import {createMeteoriteEncounterReview} from './meteorite_encounter_review.mjs';

const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const catalog=load('../data/abilities/pilot_owner_rules_v03.review.json');
const policy=load('../data/abilities/pilot_mastery_calibration_v01.review.json');
const def=load('../data/abilities/meteorite_encounter_v01.review.json');
const registry=catalog.abilities.map(a=>({core:a.id,potentials:policy.ranks}));
const stage=createCoreAcquisitionReview(registry).stage;
const freshActor=()=>({core:null,potential:null,basicUnderstanding:false,acquisition:null});
const mk=(core,rank)=>({world:'W',epoch:'E',revision:0,actors:{P:freshActor(),N:freshActor()},fragments:{F:{id:'F',core,potential:rank,custodian:null,inert:false},G:{id:'G',core:registry[1].core,potential:'E',custodian:null,inert:false}},ops:[],evidence:[]});
const act=(root,actor,kind,fragment,id,eligible=true)=>{
 const c={world:'W',epoch:'E',expected:root.revision,id,actor,kind,fragment,proof:'proof-'+id};
 return {c,p:{id:c.proof,actor,kind,fragment,world:'W',epoch:'E',expected:root.revision,commandId:id,eligible}};
};
const apply=(root,...args)=>{const {c,p}=act(root,...args);return stage(root,c,p);};

test('every pilot core and rank has identical eligible player/NPC reducer semantics',()=>{
 for(const a of catalog.abilities)for(const rank of policy.ranks)for(const actor of ['P','N']){
  const root=mk(a.id,rank),before=canon(root);
  const claimed=apply(root,actor,'claim','F','claim').next;
  assert.equal(canon(root),before);
  assert.deepEqual(claimed.actors[actor],freshActor());
  assert.equal(claimed.fragments.F.custodian,actor);
  const {c,p}=act(claimed,actor,'activate','F','activate');
  const n=stage(claimed,c,p);
  assert.deepEqual(n.next.actors[actor],{core:a.id,potential:rank,basicUnderstanding:true,acquisition:{fragment:'F',proof:'proof-activate'}});
  assert.equal(n.next.fragments.F.inert,true);
  assert.equal(n.next.fragments.F.custodian,actor);
  assert.deepEqual(n.next.actors[actor==='P'?'N':'P'],freshActor());
  assert.deepEqual(n.next.fragments.G,claimed.fragments.G);
  assert.equal(stage(n.next,c,p).replayed,true);
  assert.deepEqual(stage(n.next,c,p).next,n.next);
 }
});
test('deny ineligible, second and spent activation; late fault preserves input',()=>{
 const root=mk(registry[0].core,'E'),before=canon(root);
 assert.throws(()=>apply(root,'P','activate','F','early'));
 assert.throws(()=>apply(root,'P','claim','F','denied',false));
 assert.equal(canon(root),before);
 const claimed=apply(root,'P','claim','F','claim').next;
 assert.throws(()=>apply(claimed,'N','activate','F','wrong-custody'));
 const {c,p}=act(claimed,'P','activate','F','fault');
 let prior=canon(claimed);
 assert.throws(()=>stage(claimed,c,p,true));
 assert.equal(canon(claimed),prior);
 const awakened=stage(claimed,c,p).next;
 const second=apply(awakened,'P','claim','G','claim2').next;
 prior=canon(second);
 assert.throws(()=>apply(second,'P','activate','G','second'));
 assert.throws(()=>apply(second,'N','claim','F','spent'));
 assert.equal(canon(second),prior);
 assert.equal(second.fragments.G.inert,false);
});
test('actual scene gates separate inspect, claim and activate without age or preselection',()=>{
 const scene=createMeteoriteEncounterReview(def,catalog,policy),f=def.initialAllocation;
 const frame={worldId:'W',epochId:'E',actorId:'P',revision:0,locationId:def.locationId,inTransit:false,clock:true,access:true,visible:true,knownFragmentId:null,awakened:false};
 const frag={worldId:'W',epochId:'E',...f,locationId:def.locationId,custodianId:null,inert:false};
 const rows=(v,z)=>scene.project(v,z).choices.map(x=>x.rowId);
 assert.deepEqual(rows(frame,frag),['M2_INSPECT','M2_CLAIM']);
 assert.deepEqual(rows({...frame,knownFragmentId:f.fragmentId},{...frag,custodianId:'P'}),['M2_ACTIVATE']);
 assert.deepEqual(rows({...frame,knownFragmentId:f.fragmentId,awakened:true},{...frag,custodianId:'P'}),[]);
 assert.deepEqual(rows(frame,{...frag,custodianId:'N'}),[]);
 assert.deepEqual(rows(frame,{...frag,inert:true}),[]);
 assert.deepEqual(rows({...frame,access:false},frag),[]);
 assert.deepEqual(rows({...frame,inTransit:true,locationId:null},frag),[]);
 assert.throws(()=>scene.project({...frame,age:18},frag));
 assert.throws(()=>scene.project({...frame,preselectedCore:'AB-00002'},frag));
});
test('root available at awakening; automatic mastery eligibility at calibrated pilot threshold',()=>{
 const m=createPilotMasteryReview(policy);
 for(const a of catalog.abilities){
  for(const rank of policy.ranks){
   const p=m.replay(a.id,rank,[],{awakenedAtMs:0,asOfMs:0});
   assert.deepEqual(p.available,[a.root]);assert.equal(p.core,0);assert.deepEqual(p.totals,{});
  }
  const gate=policy.abilities.find(x=>x.coreId===a.id);
  for(const n of gate.techniques.filter(x=>x.id!==a.root)){
   const credit=Math.max(n.coreFullCreditMinutes,...Object.values(n.priorTechniqueFullCreditMinutes))*240000;
   const minRank=n.minimumPotentialRank;
   assert.ok(!m.available(a.id,minRank,credit-1,{[a.root]:credit-1}).includes(n.id));
   assert.ok(m.available(a.id,minRank,credit,{[a.root]:credit}).includes(n.id));
  }
 }
});
