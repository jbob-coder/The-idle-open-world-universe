// Sole application-facing composition for the isolated P02 review package.
// No legacy/default KV import, no fallback writer, no historical package authorization.
import {Platform} from 'react-native';
import {Paths} from 'expo-file-system';
import * as SQLite from 'expo-sqlite';
import {isolatedReviewScope,reviewScopeEvidence} from './p02_review_scope.mjs';
import {proveReviewDocumentUri} from '../modules/godseed-review-identity/index.js';
import {createAndroidPlatformComposition} from './native_platform_composition_candidate.js';
import {createAndroidUiPreferences} from './native_ui_preferences_candidate.js';
import {createP02UiController} from './p02_ui_controller.mjs';
let singleton=null;
export function getP02ReviewApp(){
 if(singleton)return singleton;
 let lastScopeEvidence='not-checked',firstDeniedScope=null,lastProof='not-checked',firstDeniedProof=null,proofLost=false;
 const sample=()=>{
  let evidence;
  try{evidence={os:Platform.OS,development:__DEV__,documentUri:Paths.document.uri,databaseDirectory:SQLite.defaultDatabaseDirectory};}
  catch{lastScopeEvidence='native-scope-read-failed';lastProof='read-failed';return null;}
  try{lastScopeEvidence=reviewScopeEvidence(evidence);}catch{lastScopeEvidence='diagnostic-unavailable';}
  try{
   const uri=proveReviewDocumentUri(evidence);
   if(typeof uri!=='string'||isolatedReviewScope({...evidence,documentUri:uri})!==true){lastProof='unverified';return null;}
   lastProof='verified';return uri;
  }catch{lastProof='unverified';return null;}
 };
 const deny=()=>{proofLost=true;firstDeniedScope??=lastScopeEvidence;firstDeniedProof??=lastProof;return false;};
 const canonicalDocumentUri=sample();
 if(canonicalDocumentUri===null)deny();
 // Reprove the same root; a later success never clears a lost authority.
 const authority=()=>{
  const uri=sample();
  if(canonicalDocumentUri===null||uri!==canonicalDocumentUri){
   if(uri!==null&&canonicalDocumentUri!==null)lastProof='changed';
   return deny();
  }
  return !proofLost;
 };
 let settings=null,attempted=false,settingsError=null;
 // Only the newly isolated, physically proved skeleton package opts in. The
 // historical P02 root stays default-off; never infer mode from a save.
 const enableSkeletonFeatureReview=canonicalDocumentUri==='file:///data/user/0/com.godseed.skeletonreview/files/'||canonicalDocumentUri==='file:///data/data/com.godseed.skeletonreview/files/';
 const platform=createAndroidPlatformComposition({documentUri:canonicalDocumentUri,assertLegacyRetired:authority,enableSkeletonFeatureReview,preparePreferences:ports=>{
  if(attempted)return;attempted=true;
  try{settings=createAndroidUiPreferences({documentUri:canonicalDocumentUri,assertExclusive:ports.assertExclusive,assertSourceAbsent:ports.assertSourceAbsent});settings.prepare(ports.sourceMode);}
  catch{settingsError='Local preferences unavailable. Defaults in use; saved values were not reset.';}
 }});
 singleton=Object.freeze({platform,controller:createP02UiController(platform),settings:()=>authority()&&settings?.state()==='ready'?settings:null,settingsError:()=>settingsError,scope:authority,nativeIdentityDiagnosticText:()=> 'Native identity proof: first-denied='+(firstDeniedProof??'none')+'; last='+lastProof+'; retained='+(!proofLost&&canonicalDocumentUri!==null?'yes':'no'),startupDiagnosticText:()=>{
  try{const d=platform.menuDiagnostic();return 'Last menu check: '+(d?.outcome??'not-run')+'; primary='+(d?.primary??'none')+'; cleanup='+(d?.cleanup??'none')+'; first-denied-scope='+(firstDeniedScope??'none')+'; last-scope='+lastScopeEvidence;}
  catch{return 'Last menu check: diagnostic unavailable';}
 }});
 return singleton;
}
