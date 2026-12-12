// Actual P02 caller wiring regression. Injected SDK/domain ports, no SQLite/Android execution.
// Run from repo root: node modules/godseed-review-identity/tests/check_handoff.mjs
// Reads current source bodies; no writes or native actions.
import {readFileSync} from 'node:fs';
function run(sources){
 const strip=s=>s.replace(/^import .*;\n/gm,"").replace(/^export /gm,"");
 const body=(p,n,deps={})=>new Function(...Object.keys(deps),strip(sources[p])+"\nreturn "+n)(...Object.values(deps));
 const scope=body("mobile/p02_review_scope.mjs","{P02_REVIEW_PACKAGE,SKELETON_REVIEW_PACKAGE,isolatedReviewScope,reviewScopeEvidence}");
 const select=body("modules/godseed-review-identity/scope.mjs","selectReviewDocumentUri",scope);
 const fileInfo=body("mobile/readonly_snapshot_candidate.mjs","nativeInspectionFileInfo");
 const normalizeClockFeatureReview=body("mobile/clock_feature_review_options.mjs","normalizeClockFeatureReview");
 const unexpected=()=>{throw Error("unexpected storage operation")};
 const menuFactory=body("mobile/native_menu_inspection_candidate.mjs","createNativeMenuInspection",{nativeInspectionFileInfo:fileInfo,openInspectionSnapshot:unexpected,inspectTrustedV4MenuSlot:()=>({state:"absent",profile:null}),readLegacyKvSnapshot:unexpected,resolveClockAdmissionEpoch:()=>{}});
 const hostFactory=body("mobile/native_host_connections_candidate.mjs","createNativeHostConnections");
 const bootstrap=body("mobile/ui_preferences_bootstrap_candidate.mjs","createUiPreferencesBootstrap",{importUiPreferences:unexpected,UI_SETTINGS_DB:"GodseedUiPreferences",UI_PREF_KEY:"pref",validatePrefs:()=>true,GUIDE_KEY:"guide"});
 const u="/data/user/0/com.godseed.p02review/files",d="/data/data/com.godseed.p02review/files";
 const outcomes=[];
 function exercise(mode){
  let raw=u,db=d+"/SQLite",proof={canonicalRoot:d,sqliteState:mode==="present"?"directory":"absent"},opens=0,probes=0,tx=false,lockExists=false,settingsCalls=0,hostCalls=0;
  let noBridge=mode==="missing-module",nativeThrows=mode==="native-throws",readThrows=mode==="read-throws";
  if(mode==="foreign-proof")proof={canonicalRoot:"/data/data/foreign/files",sqliteState:"absent"};
  if(mode==="wrong-user")raw="/data/user/10/com.godseed.p02review/files";
  const Paths={get document(){if(readThrows)throw Error("PRIVATE-PATH");return {uri:"file://"+raw+"/"}}};
  const SQLite={get defaultDatabaseDirectory(){return db},openDatabaseSync(name,opts,uri){opens++;if(uri!=="file://"+d+"/"||name!=="godseed-host-lock.db")throw Error("wrong open");lockExists=true;return {isInTransactionSync:()=>tx,execSync(s){if(s==="BEGIN IMMEDIATE")tx=true;if(s==="ROLLBACK")tx=false;},getFirstSync(s){if(s==="PRAGMA database_list")return {name:"main",file:d+"/"+name};if(s==="PRAGMA journal_mode")return {journal_mode:"delete"};return null;},closeSync(){if(tx)throw Error("transaction open")}}},deserializeDatabaseSync:unexpected};
  class File{constructor(uri){this.uri=uri}info(){probes++;if(!this.uri.startsWith("file://"+d+"/"))throw Error("wrong native file path");return {uri:this.uri,exists:lockExists&&this.uri==="file://"+d+"/godseed-host-lock.db"}}}
  const prove=body("modules/godseed-review-identity/index.js","proveReviewDocumentUri",{requireOptionalNativeModule:()=>noBridge?null:{prove(){if(nativeThrows)throw Error("PRIVATE-PATH");return proof}},selectReviewDocumentUri:select});
  const identities=m=>({name:m==="clock"?"godseed-b2-clock-preview-v1.db":"godseed-b2-preview-v1.db"});
  let observedPlatformUri,observedSettingsUri,observedMenuUri;
  const platform=body("mobile/native_platform_composition_candidate.js","createAndroidPlatformComposition",{SQLite,File,Paths,randomUUID:unexpected,sha256:unexpected,previewIdentity:identities,prepareHostLockCandidate:()=>{},openUnifiedPreviewHostCandidate:unexpected,createPlatformComposition:opts=>{observedPlatformUri=opts.documentUri;return {state:()=>"idle",createFreshClock(){if(!opts.assertLegacyRetired())throw Error("authority");const host=opts.freshNative({sqlite:SQLite,documentUri:opts.documentUri,exists:opts.exists,identityFor:opts.identityFor,assertLegacyRetired:opts.assertLegacyRetired});if(host.state()!=="new")throw Error("bad host");hostCalls++;return true},open:unexpected}},createNativeHostConnections:hostFactory,createNativeMenuInspection:opts=>{observedMenuUri=opts.documentUri;return menuFactory(opts)},nativeInspectionFileInfo:fileInfo,novelPassage:unexpected,fixture:{},freshFixture:{},routeCatalog:{},normalizeClockFeatureReview,createSkeletonFeatureReview:unexpected,definition:{},catalog:{},policy:{},healthPolicy:{},encounterDefinition:{}});
  const settings=body("mobile/native_ui_preferences_candidate.js","createAndroidUiPreferences",{SQLite,File,Directory:File,Paths,createUiPreferencesBootstrap:opts=>{observedSettingsUri=opts.documentUri;const actual=bootstrap(opts);if(actual.state()!=="new")throw Error("bad settings constructor");settingsCalls++;return {state:()=>"ready",prepare(){if(!opts.assertExclusive())throw Error("unheld lock")}}}});
  const app=body("mobile/native_p02_review_app.js","getP02ReviewApp",{Platform:{OS:"android"},Paths,SQLite,__DEV__:mode==="development",isolatedReviewScope:scope.isolatedReviewScope,reviewScopeEvidence:scope.reviewScopeEvidence,proveReviewDocumentUri:prove,createAndroidPlatformComposition:platform,createAndroidUiPreferences:settings,createP02UiController:()=>({})})();
  const menu=app.platform.inspectAll(),diag=app.startupDiagnosticText(),pdiag=app.nativeIdentityDiagnosticText();
  const good=["absent","present","later-loss","changed-root"].includes(mode);
  if(good){
   if(menu.clock.state!=="absent"||app.platform.state()!=="idle"||opens!==1||settingsCalls!==1||observedPlatformUri!=="file://"+d+"/"||observedMenuUri!==observedPlatformUri||observedSettingsUri!==observedPlatformUri||!app.settings()||!app.scope())throw Error(mode+" initial handoff failed "+diag+" "+pdiag);
   if(!app.platform.createFreshClock()||hostCalls!==1)throw Error("host constructor not reached");
   if(mode==="later-loss"){proof=null;if(app.scope()!==false)throw Error("loss allowed");proof={canonicalRoot:d,sqliteState:"directory"};if(app.scope()!==false||app.settings()!==null)throw Error("restored proof cleared denial");}
   if(mode==="changed-root"){raw=u;db=u+"/SQLite";proof={canonicalRoot:u,sqliteState:"directory"};if(app.scope()!==false)throw Error("changed root allowed");db=d+"/SQLite";proof={canonicalRoot:d,sqliteState:"directory"};if(app.scope()!==false||app.settings()!==null)throw Error("changed root latch cleared");}
  }else{
   if(menu.clock.state!=="unavailable"||app.platform.state()!=="quarantined"||opens!==0||probes!==0||settingsCalls!==0||app.settings()!==null||app.scope()!==false||observedPlatformUri!==null||observedMenuUri!==null)throw Error(mode+" denial failed "+diag);
   noBridge=false;nativeThrows=false;readThrows=false;raw=u;db=d+"/SQLite";proof={canonicalRoot:d,sqliteState:"absent"};if(app.scope()!==false)throw Error("failed initial proof regained authority");
  }
  if((diag+pdiag+app.nativeIdentityDiagnosticText()).includes("PRIVATE-PATH"))throw Error("private error leaked");
  return {mode,opens,probes,settingsCalls,hostCalls,proof:app.nativeIdentityDiagnosticText()};
 }
 for(const mode of ["absent","present","later-loss","changed-root","missing-module","native-throws","read-throws","foreign-proof","wrong-user","development"])outcomes.push(exercise(mode));
 return outcomes;
}
const paths=["mobile/native_p02_review_app.js","mobile/native_platform_composition_candidate.js","mobile/native_ui_preferences_candidate.js","mobile/p02_review_scope.mjs","modules/godseed-review-identity/index.js","modules/godseed-review-identity/scope.mjs","mobile/native_menu_inspection_candidate.mjs","mobile/readonly_snapshot_candidate.mjs","mobile/native_host_connections_candidate.mjs","mobile/ui_preferences_bootstrap_candidate.mjs","mobile/clock_feature_review_options.mjs"];
const sources=Object.fromEntries(paths.map(p=>[p,readFileSync(p,'utf8')]));
const outcomes=run(sources);
for(const x of outcomes)console.log('PASS',JSON.stringify(x));
console.log(outcomes.length+'/'+outcomes.length+' injected caller cases passed');
