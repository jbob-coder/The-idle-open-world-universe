// Review-only feature configuration for the existing native Clock host.
// No storage, gameplay writer, UI, Node built-ins, or production admission.
import {canonicalWorldJson as canon} from '../tools/world_persistence_reference.mjs';
import {encodeUtf8} from './preview_store.mjs';
import {createB2AwakeningReview} from '../tools/b2_awakening_review.mjs';
import {createCoreAcquisitionReview} from '../docs/qa/core_acquisition_review.mjs';
import {STATUS_PINS} from '../tools/b2_verified_ability_page.mjs';
const check=(v,m)=>{if(!v)throw Error(m);};
const keys=['definition','catalog','policy','healthPolicy','encounterDefinition'];
// Pin canonical parsed values at runtime. The native runner checks exact source blobs separately.
export const SKELETON_REVIEW_PINS=Object.freeze({
 definition:'f7c0f7e0d5931f366cfc072ba957642113a8f34539abe6ecd69b1e9d2b14759e',
 catalog:'24a927c1606a5f29bce5abd587cb5c2a8fbb0959094b6d676035fc6364fe2ea6',
 policy:'638443aa40b54a4d15065951d65826d60e37500db43d767a407749f499ca0fa8',
 healthPolicy:'89539f94d290a97a6fcefcd275f399f5d3e3019012589586ebfc3456ba6abd0c',
 encounterDefinition:'ff3df4cfef040580b9c524e84e6a1a331782fc7c2d312ebb40359adbb6c3585b'
});
const freeze=v=>{if(v&&typeof v==='object'){for(const x of Object.values(v))freeze(x);Object.freeze(v);}return v;};
export function createSkeletonFeatureReview(definitions,digest){
 check(definitions&&Object.keys(definitions).length===keys.length&&keys.every(k=>Object.hasOwn(definitions,k))&&typeof digest==='function','exact skeleton review definitions required');
 const data={};
 for(const k of keys){const bytes=canon(definitions[k]);check(digest(encodeUtf8(bytes))===SKELETON_REVIEW_PINS[k],'skeleton definition digest mismatch: '+k);data[k]=JSON.parse(bytes);}
 const awakeningReview=createB2AwakeningReview({definition:data.definition,catalog:data.catalog,policy:data.policy,createAcquisition:createCoreAcquisitionReview,masteryReview:true,statusReviewPins:STATUS_PINS});
 const subjects=[{actor_id:'FIX-P',current_hp:10,max_hp:10,initialization_id:'H1-INIT-P'},{actor_id:'FIX-W',current_hp:10,max_hp:10,initialization_id:'H1-INIT-W'}];
 const healthReview=freeze({policy:data.healthPolicy,subjects,eligible:subjects.map(a=>({actor_id:a.actor_id,allowed:true}))});
 return Object.freeze({economyReview:true,awakeningReview,healthReview,encounterReview:freeze(data.encounterDefinition)});
}
