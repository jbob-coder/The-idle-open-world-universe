// Detached cross-domain review; not a gateway, storage or Android acceptance test.
// Synthetic dirty funding and authored acquisition scope; no live dirty income implied.
import test from 'node:test';
import assert from 'node:assert/strict';
import {openB2EconomyReview,stageB2EconomyReview,economyChoices,economyBalance} from './b2_economy_review.mjs';
import {createCoreAcquisitionReview} from '../docs/qa/core_acquisition_review.mjs';
import {canonicalWorldJson as canon} from './world_persistence_reference.mjs';
import {projectOwnInventory} from './own_inventory_custody.mjs';
import {projectOwnedInventory} from '../mobile/owned_inventory_model.mjs';
test('mixed Credits purchase and subsequent actual fragment acquisition coexist without authority leakage',()=>{
 const player={actor_id:'FIX-P',location_id:'LOC-0003',transit:null};
 let w={version:'m1a-clock-h1-review-v1',world_id:'M1A-FIX',epoch_id:'CONVERGE-E',now_ms:0,revision:0,player};
 w.economy=openB2EconomyReview(w);
 function economy(row,ms){
  const before=canon(w),result=stageB2EconomyReview(w.economy,player,row,w.now_ms,w.now_ms+ms,w.revision+1);
  assert.equal(canon(w),before);
  w={...w,economy:result.state,now_ms:w.now_ms+ms,revision:w.revision+1};return result.effects[0];
 }
 economy('APPLY_JOB',5000);economy('ACCEPT_JOB',5000);economy('WORK_SHIFT',60000);
 const lot=w.economy.worker.accounts.worker.lots[0];lot.amount_minor=10;
 w.economy.worker.accounts.worker.lots.unshift({...lot,id:'SYNTHETIC-DIRTY',class:'dirty',amount_minor:20});
 assert.ok(economyChoices(w.economy,player,w.now_ms).some(x=>x.row==='BUY_SUPPLY'));
 const purchase=economy('BUY_SUPPLY',5000);
 assert.equal(purchase.clean_spent_minor,10);assert.equal(purchase.dirty_spent_minor,10);
 assert.deepEqual(economyBalance(w.economy),{clean_minor:0,dirty_minor:10});
 assert.equal(w.economy.shop.offer.stock,2);
 const funds=canon(w.economy),total=[w.economy.worker.accounts.worker,w.economy.worker.accounts.employer,w.economy.shop.seller].flatMap(a=>a.lots).reduce((n,l)=>n+l.amount_minor,0);
 assert.equal(total,100);
 const supply={item_id:'ECO-SUPPLY',quantity:1};
 // Synthetic authenticated acquisition state at the current world revision.
 // Actual gateway time/location and eligibility admission must be tested separately.
 w.awakening={acquisition:{world:w.world_id,epoch:w.epoch_id,revision:w.revision,actors:{'FIX-P':{core:null,potential:null,basicUnderstanding:false,acquisition:null}},fragments:{F:{id:'F',core:'AB-00001',potential:'E',custodian:null,inert:false}},ops:[],evidence:[]}};
 const a=createCoreAcquisitionReview([{core:'AB-00001',potentials:['E']}]);
 const own=()=>projectOwnInventory(w,true);
 const shown=()=>projectOwnedInventory({ownStatus:{inventory:own()}});
 assert.deepEqual(own(),[supply]);
 const stage=kind=>{
  const c={world:w.world_id,epoch:w.epoch_id,expected:w.revision,id:'CMD-'+kind,actor:player.actor_id,kind,fragment:'F',proof:'PROOF-'+kind};
  const p={id:c.proof,actor:c.actor,kind:c.kind,fragment:c.fragment,world:c.world,epoch:c.epoch,expected:c.expected,commandId:c.id,eligible:true};
  const before=canon(w),r=a.stage(w.awakening.acquisition,c,p);
  assert.equal(canon(w),before);
  w={...w,revision:r.next.revision,awakening:{acquisition:r.next}};
  assert.equal(canon(w.economy),funds);
  return {c,p,r};
 };
 stage('claim');
 assert.deepEqual(own(),[supply,{item_id:'METEORITE-FRAGMENT',quantity:1}]);
 const activated=stage('activate');
 const expected=[supply,{item_id:'METEORITE-INERT',quantity:1}];
 assert.deepEqual(own(),expected);
 assert.deepEqual(shown().map(x=>x.label),['Supply item','Inert stone']);
 assert.equal(w.awakening.acquisition.fragments.F.custodian,player.actor_id);
 assert.equal(w.awakening.acquisition.actors['FIX-P'].core,'AB-00001');
 const saved=canon(w);w=JSON.parse(saved);assert.deepEqual(own(),expected);
 const replay=a.stage(w.awakening.acquisition,activated.c,activated.p);
 assert.equal(replay.replayed,true);assert.equal(replay.next,w.awakening.acquisition);assert.equal(canon(w),saved);
 assert.equal(canon(w.economy),funds);
 assert.equal(JSON.stringify(shown()).includes('AB-00001'),false);
 const foreign=JSON.parse(saved);foreign.awakening.acquisition.fragments.F.custodian='OTHER';
 assert.deepEqual(projectOwnInventory(foreign,true),[supply]);
 const wrong=JSON.parse(saved);wrong.awakening.acquisition.epoch='FOREIGN';
 assert.throws(()=>projectOwnInventory(wrong,true),/scope/);
});
