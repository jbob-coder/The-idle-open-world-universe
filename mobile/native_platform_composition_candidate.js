// Review-only Expo SDK 54 binding for the existing unified preview host.
// Not imported by the live entrypoint. The caller must prove continuous
// exclusion of legacy writers; never supply an unconditional true callback.
import * as SQLite from 'expo-sqlite';
import {File,Paths} from 'expo-file-system';
import {randomUUID} from 'expo-crypto';
import {sha256} from '@noble/hashes/sha256';
import {previewIdentity} from './preview_store.mjs';
import {prepareHostLockCandidate,openUnifiedPreviewHostCandidate} from './unified_preview_host_candidate.mjs';
import {createPlatformComposition} from './platform_composition_candidate.mjs';
import {novelPassage} from './b2_novel.mjs';
import fixture from '../data/npcs/m1a_synthetic.json';
import freshFixture from '../data/npcs/m1a_synthetic_agefree.review.json';
import routeCatalog from '../data/world/local_route_design.json';
const exists=path=>new File('file://'+path.split('/').map(encodeURIComponent).join('/')).exists;
const digest=bytes=>Array.from(sha256(bytes),b=>b.toString(16).padStart(2,'0')).join('');
const newId=prefix=>prefix+randomUUID().replace(/-/g,'');
export function createAndroidPlatformComposition({assertLegacyRetired}){
 if(typeof assertLegacyRetired!=='function')throw Error('verified legacy retirement port required');
 return createPlatformComposition({sqlite:SQLite,documentUri:Paths.document.uri,exists,identityFor:previewIdentity,
  assertLegacyRetired,prepareHostLock:prepareHostLockCandidate,openUnifiedHost:openUnifiedPreviewHostCandidate,
  makeOwner:()=>newId('H-'),makeCommandId:()=>newId('M-'),digest,fixture,freshFixture,allowHistoricalClock:true,routeCatalog,renderPassage:novelPassage});
}
