// Sole application-facing composition for the isolated P02 review package.
// No legacy/default KV import, no fallback writer, no historical package authorization.
import {Platform} from 'react-native';
import {Paths} from 'expo-file-system';
import * as SQLite from 'expo-sqlite';
import {isolatedReviewScope} from './p02_review_scope.mjs';
import {createAndroidPlatformComposition} from './native_platform_composition_candidate.js';
import {createAndroidUiPreferences} from './native_ui_preferences_candidate.js';
import {createP02UiController} from './p02_ui_controller.mjs';
let singleton=null;
export function getP02ReviewApp(){
 if(singleton)return singleton;
 const authority=()=>isolatedReviewScope({os:Platform.OS,development:__DEV__,documentUri:Paths.document.uri,databaseDirectory:SQLite.defaultDatabaseDirectory});
 let settings=null,attempted=false,settingsError=null;
 const platform=createAndroidPlatformComposition({assertLegacyRetired:authority,preparePreferences:ports=>{
  if(attempted)return;attempted=true;
  try{settings=createAndroidUiPreferences({assertExclusive:ports.assertExclusive,assertSourceAbsent:ports.assertSourceAbsent});settings.prepare(ports.sourceMode);}
  catch{settingsError='Local preferences unavailable. Defaults in use; saved values were not reset.';}
 }});
 singleton=Object.freeze({platform,controller:createP02UiController(platform),settings:()=>authority()&&settings?.state()==='ready'?settings:null,settingsError:()=>settingsError,scope:authority});
 return singleton;
}
