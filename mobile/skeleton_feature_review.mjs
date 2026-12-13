import {createBackgroundNaturalReview} from './narrative_natural_attributes_review.mjs';
// Review-only feature configuration for the existing native Clock host.
// No storage, gameplay writer, UI, Node built-ins, or production admission.
import {createNarrativeSetup} from './narrative_setup_review.mjs';
import {canonicalWorldJson as canon} from '../tools/world_persistence_reference.mjs';
import {encodeUtf8} from './preview_store.mjs';
import {createB2AwakeningReview} from '../tools/b2_awakening_review.mjs';
import {createCoreAcquisitionReview} from '../docs/qa/core_acquisition_review.mjs';
import {PLAYTEST_STATUS_PINS} from '../tools/b2_verified_ability_page.mjs';
const check=(v,m)=>{if(!v)throw Error(m);};
const keys=['definition','catalog','policy','healthPolicy','encounterDefinition'];
// Pin canonical parsed values at runtime. The native runner checks exact source blobs separately.
export const SKELETON_REVIEW_PINS=Object.freeze({
 definition:'f7c0f7e0d5931f366cfc072ba957642113a8f34539abe6ecd69b1e9d2b14759e',
 catalog:'d6c5c1cfc1d2f489266f8eb1616e2f0c13d06aa6f46e103590df912cf89d92eb',
 policy:'239e73e9328ba802f9acca9552116ef457bb16fae9576b923c27683943fe7705',
 healthPolicy:'89539f94d290a97a6fcefcd275f399f5d3e3019012589586ebfc3456ba6abd0c',
 encounterDefinition:'ff3df4cfef040580b9c524e84e6a1a331782fc7c2d312ebb40359adbb6c3585b'
});
const freeze=v=>{if(v&&typeof v==='object'){for(const x of Object.values(v))freeze(x);Object.freeze(v);}return v;};
export function createSkeletonFeatureReview(definitions,digest,{practiceBlockReview=false}={}){
 check(typeof practiceBlockReview==='boolean','invalid explicit practice block review option');
 check(definitions&&Object.keys(definitions).length===keys.length&&keys.every(k=>Object.hasOwn(definitions,k))&&typeof digest==='function','exact skeleton review definitions required');
 const data={};
 for(const k of keys){const bytes=canon(definitions[k]);check(digest(encodeUtf8(bytes))===SKELETON_REVIEW_PINS[k],'skeleton definition digest mismatch: '+k);data[k]=JSON.parse(bytes);}
 // First-playtest allowlist, not a full-release catalog. Reject even if a caller supplies a dishonest digest.
 check(data.catalog.abilities.length===1&&data.catalog.abilities[0].id==='AB-00001'&&data.policy.abilities.length===1&&data.policy.abilities[0].coreId==='AB-00001'&&data.definition.initialAllocation.coreId==='AB-00001','unapproved first-playtest core');
 const awakeningReview=createB2AwakeningReview({definition:data.definition,catalog:data.catalog,policy:data.policy,createAcquisition:createCoreAcquisitionReview,masteryReview:true,statusReviewPins:PLAYTEST_STATUS_PINS,practiceBlockReview});
 const subjects=[{actor_id:'FIX-P',current_hp:10,max_hp:10,initialization_id:'H1-INIT-P'},{actor_id:'FIX-W',current_hp:10,max_hp:10,initialization_id:'H1-INIT-W'}];
 const healthReview=freeze({policy:data.healthPolicy,subjects,eligible:subjects.map(a=>({actor_id:a.actor_id,allowed:true}))});
 return Object.freeze({economyReview:true,awakeningReview,healthReview,encounterReview:freeze(data.encounterDefinition)});
}

// Component admission only: the same pinned data builds the offered catalog,
// narrative scenario and actual native awakening adapter. Never admits the
// unresolved family, housing, obligations or other genesis fields as complete.
export function createSkeletonNarrativeDiscoveryReview(definitions,digest,financeMapping=null,reviewOptions={}){
 check(definitions&&Object.keys(definitions).length===keys.length&&keys.every(k=>Object.hasOwn(definitions,k)),'exact skeleton review definitions required');
 const data=freeze(JSON.parse(canon(definitions)));
 const {backgroundNaturalReview=null,...featureOptions}=reviewOptions;
 const background=backgroundNaturalReview===null?null:createBackgroundNaturalReview(backgroundNaturalReview);
 const featureReview=createSkeletonFeatureReview(data,digest,featureOptions);
 const {definition,catalog,policy}=data;
 const setup=createNarrativeSetup(catalog.abilities.map(a=>({id:a.id,name:a.name,description:a.activation})),{definition,abilityCatalog:catalog,policy},financeMapping);
 function prepareDiscovery(draft){
  check(arguments.length===1,'discovery must originate in setup');
  const completed=setup.prepare(draft),intent=completed.genesisIntent.ability;
  const expected={version:1,sceneId:definition.sceneId,coreId:definition.initialAllocation.coreId,definitionVersion:definition.version,catalogVersion:catalog.version,policyVersion:policy.version};
  check(completed.readyForWorld===false&&intent.intendedId===expected.coreId&&canon(intent.scenario)===canon(expected),'reviewed discovery intent mismatch');
  // This envelope is intentionally not an admission token for New Game.
  // Only the component can be exercised by the existing review host.
  return Object.freeze({profile:completed.profile,genesisIntent:completed.genesisIntent,readyForWorld:false,featureReview:background?Object.freeze({...featureReview,naturalBalanceReview:background.resolve(completed.profile)}):featureReview});
 }
 return Object.freeze({setup,prepareDiscovery});
}
