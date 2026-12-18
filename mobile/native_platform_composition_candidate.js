// Review-only Expo SDK 54 binding for the existing unified preview host.
// Imported by the isolated P02 entrypoint. The caller must prove continuous
// exclusion of legacy writers; never supply an unconditional true callback.
import * as SQLite from 'expo-sqlite';
import {File,Paths} from 'expo-file-system';
import {randomUUID} from 'expo-crypto';
import {sha256} from '@noble/hashes/sha256';
import {previewIdentity} from './preview_store.mjs';
import {normalizeClockFeatureReview} from './clock_feature_review_options.mjs';
import {createSkeletonFeatureReview} from './skeleton_feature_review.mjs';
import definition from '../data/abilities/meteorite_encounter_v01.review.json';
import catalog from '../data/abilities/contact_bias_playtest_catalog_v01.review.json';
import policy from '../data/abilities/contact_bias_playtest_mastery_v01.review.json';
import healthPolicy from '../data/health/h1_synthetic_policy.review.json';
import encounterDefinition from '../data/combat/m3_sparring_fixture.review.json';
import {prepareHostLockCandidate,openUnifiedPreviewHostCandidate} from './unified_preview_host_candidate.mjs';
import {createPlatformComposition} from './platform_composition_candidate.mjs';
import {createNativeHostConnections} from './native_host_connections_candidate.mjs';
import {createNativeMenuInspection} from './native_menu_inspection_candidate.mjs';
import {nativeInspectionFileInfo} from './readonly_snapshot_candidate.mjs';
import {novelPassage} from './b2_novel.mjs';
import fixture from '../data/npcs/m1a_synthetic.json';
import freshFixture from '../data/npcs/m1a_synthetic_agefree.review.json';
import routeCatalog from '../data/world/local_route_design.json';
// SDK File.exists can conflate permission denial or a directory with absence.
// File.info validates read permission/type. Unknown results must never prove absence.
const fileFor=path=>new File('file://'+path.split('/').map(encodeURIComponent).join('/'));
const exists=path=>nativeInspectionFileInfo(fileFor,path).info.exists;
const digest=bytes=>Array.from(sha256(bytes),b=>b.toString(16).padStart(2,'0')).join('');
const newId=prefix=>prefix+randomUUID().replace(/-/g,'');
export function createAndroidPlatformComposition({assertLegacyRetired,preparePreferences=null,documentUri=Paths.document.uri,featureReview=null,enableSkeletonFeatureReview=false}){
 if(typeof assertLegacyRetired!=='function')throw Error('verified legacy retirement port required');
 // Native adapter verifies this canonical private directory and retains the registry lock.
 // File.create with overwrite:false uses Android createNewFile; never retry/delete on uncertainty.
 if(typeof enableSkeletonFeatureReview!=='boolean'||(enableSkeletonFeatureReview&&featureReview!==null))throw Error('ambiguous skeleton feature review selection');
 // Explicit review caller only; application entrypoint does not opt in.
 const uri=documentUri,reviewOptions=normalizeClockFeatureReview(enableSkeletonFeatureReview?createSkeletonFeatureReview({definition,catalog,policy,healthPolicy,encounterDefinition},digest):featureReview);
 const createExclusive=path=>{
  if(typeof uri!=='string'||!uri.startsWith('file:///'))throw Error('invalid document directory');
  const name=previewIdentity('clock').name;
  const expected=decodeURIComponent(uri.slice('file://'.length)).replace(/\/+$/,'')+'/'+name;
  if(path!==expected)throw Error('foreign fresh world path');
  if(['','-journal','-wal','-shm'].some(suffix=>exists(path+suffix)))throw Error('fresh file or sidecar exists');
  fileFor(path).create({overwrite:false,intermediates:false});
  if(exists(path)!==true)throw Error('exclusive creation not verified');
  return true;
 };
 const platform=createPlatformComposition({sqlite:SQLite,documentUri:uri,exists,identityFor:previewIdentity,
  assertLegacyRetired,prepareHostLock:prepareHostLockCandidate,openUnifiedHost:openUnifiedPreviewHostCandidate,
  makeOwner:()=>newId('H-'),makeCommandId:()=>newId('M-'),digest,fixture,freshFixture,allowHistoricalClock:!enableSkeletonFeatureReview,routeCatalog,renderPassage:novelPassage,
  featureReview:reviewOptions,makeEpoch:()=>newId('E-'),freshNative:opts=>createNativeHostConnections({...opts,createExclusive})});
 const menu=createNativeMenuInspection({sqlite:SQLite,documentUri:uri,fileFor,identityFor:previewIdentity,assertLegacyRetired,prepareHostLock:prepareHostLockCandidate,digest,fixture,freshFixture,routeCatalog,allowHistoricalClock:!enableSkeletonFeatureReview,platformState:platform.state,preparePreferences,featureReview:reviewOptions});
 return Object.freeze({...platform,state:()=>menu.state()==='quarantined'?'quarantined':platform.state(),inspectAll:menu.inspectAll,menuDiagnostic:menu.diagnostic,
  createFreshClock:(...args)=>{menu.assertUsable();return platform.createFreshClock(...args);},open:(...args)=>{menu.assertUsable();return platform.open(...args);}});
}
