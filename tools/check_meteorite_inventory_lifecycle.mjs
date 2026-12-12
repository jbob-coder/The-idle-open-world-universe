// Existing acquisition stage and presentation; disposable review fixture, no gateway or storage writer.
import test from 'node:test';
import assert from 'node:assert/strict';
import {canonicalWorldJson as canon} from './world_persistence_reference.mjs';
import {createCoreAcquisitionReview} from '../docs/qa/core_acquisition_review.mjs';
import {projectOwnInventory,METEORITE_ITEM_ID,INERT_METEORITE_ITEM_ID} from './own_inventory_custody.mjs';
import {projectOwnedInventory} from '../mobile/owned_inventory_model.mjs';

test('actual acquisition stage preserves the same owned stone through activation and retry',()=>{
 const r=createCoreAcquisitionReview([{core:'AB-00001',potentials:['E']}]);
 const supply={item_id:'ECO-SUPPLY',quantity:2};
 let w={world_id:'W',epoch_id:'E1',revision:0,player:{actor_id:'P'},economy:{shop:{inventory:[supply]}},awakening:{acquisition:{world:'W',epoch:'E1',revision:0,actors:{P:{core:null,potential:null,basicUnderstanding:false,acquisition:null}},fragments:{F:{id:'F',core:'AB-00001',potential:'E',custodian:null,inert:false}},ops:[],evidence:[]}}};
 const own=()=>projectOwnInventory(w,true);
 const command=(kind,id=kind)=>({world:'W',epoch:'E1',expected:w.revision,id:'CMD-'+id,actor:'P',kind,fragment:'F',proof:'PROOF-'+id});
 const proof=c=>({id:c.proof,actor:c.actor,kind:c.kind,fragment:c.fragment,world:c.world,epoch:c.epoch,expected:c.expected,commandId:c.id,eligible:true});
 const commit=c=>{const before=canon(w),staged=r.stage(w.awakening.acquisition,c,proof(c));assert.equal(canon(w),before);w={...w,revision:staged.next.revision,awakening:{acquisition:staged.next}};return staged;};
 assert.deepEqual(own(),[supply]);
 assert.equal(commit(command('claim')).receipt.effect.kind,'claim');
 assert.deepEqual(own(),[supply,{item_id:METEORITE_ITEM_ID,quantity:1}]);
 assert.equal(w.awakening.acquisition.actors.P.core,null);
 const activate=command('activate');
 assert.equal(commit(activate).receipt.effect.kind,'awakened');
 assert.equal(w.awakening.acquisition.fragments.F.custodian,'P');
 assert.equal(w.awakening.acquisition.fragments.F.inert,true);
 assert.equal(w.awakening.acquisition.actors.P.core,'AB-00001');
 const expected=[supply,{item_id:INERT_METEORITE_ITEM_ID,quantity:1}];
 assert.deepEqual(own(),expected);
 assert.deepEqual(projectOwnedInventory({ownStatus:{inventory:own()}}).map(x=>x.label),['Supply item','Inert stone']);
 const saved=canon(w);w=JSON.parse(saved);assert.deepEqual(own(),expected);
 const retry=r.stage(w.awakening.acquisition,activate,proof(activate));
 assert.equal(retry.replayed,true);assert.equal(retry.next,w.awakening.acquisition);assert.equal(canon(w),saved);
 const second=command('activate','second');assert.throws(()=>r.stage(w.awakening.acquisition,second,proof(second)));
 assert.equal(canon(w),saved);assert.deepEqual(own(),expected);
});
