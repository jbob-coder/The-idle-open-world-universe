// GODSEED independent diagnostic provenance regression (2026-12-10).
// Review only; exact diagnostic candidate e33370e068b45aaecc224fdd4e46e0f87e94d460.
// Run from a trusted checkout containing the pinned diagnostic source:
// node /path/to/check_p02_startup_diagnostic_provenance.mjs [checkout-root]
// Reads exact Git blobs; does not edit files, open SQLite, run React or Android.
// Uses new Function only for explicitly pinned reviewed repository module bodies.
// Reproduces the actual entrypoint ordering: initial menu inspection, then settings.
// First denied scope sample must survive later successful scope sampling; keep
// first-denied and last-scope labels separate. Native read exception is recorded
// as a bounded label and rethrown unchanged. Never print raw exception/path data.
// The three cases are injected failure scenarios, NOT the actual emulator cause.
// Source behavior remains quarantined and no database open is attempted.
// V8 exact fetched source: baseline 1/3, provisional correction 3/3, same
// scope-read count and admission/zero-open outcomes. Node CLI NOT RUN this cycle.
// The replacement literals below are apply-ready for the designated P02 editor.
// Do not create a second diagnostic implementation or loosen storage authority.
// Prompt: retain the first material failed guard and the evidence at that time;
// distinguish later successful samples, collect actual installed screen evidence,
// correct only the verified cause, rerun one isolated Android acceptance.
// If the editor supersedes the wrapper, update this regression against the new
// reviewed source and keep this pinned run as historical evidence, not a gate
// that forces old architecture. No duplicate CI, APK or owner-save changes.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
const pins={
  "mobile/native_p02_review_app.js": "ce162c2d5dba8cc092b00cf2ea64a94fe6540c07",
  "mobile/p02_review_scope.mjs": "5c624a6d284216a714a70e5ed6ec7e3a3cdb365c",
  "mobile/native_menu_inspection_candidate.mjs": "6086b0be6274080b56e023f9b51e474448309acd"
};
function run(sources){
 const strip=s=>s.replace(/^import .*;\n/gm,'').replace(/^export /gm,'');
 const scope=new Function(strip(sources["mobile/p02_review_scope.mjs"])+"\nreturn {isolatedReviewScope,reviewScopeEvidence};")();
 const menuFactory=new Function("nativeInspectionFileInfo","openInspectionSnapshot","inspectTrustedV4MenuSlot","readLegacyKvSnapshot","resolveClockAdmissionEpoch",strip(sources["mobile/native_menu_inspection_candidate.mjs"])+"\nreturn createNativeMenuInspection;")(...Array(5).fill(()=>{throw Error("unexpected post-scope operation")}));
 const original=sources["mobile/native_p02_review_app.js"];
 const old=` let lastScopeEvidence='not-checked';
 const authority=()=>{
  const evidence={os:Platform.OS,development:__DEV__,documentUri:Paths.document.uri,databaseDirectory:SQLite.defaultDatabaseDirectory};
  try{lastScopeEvidence=reviewScopeEvidence(evidence);}catch{lastScopeEvidence='diagnostic-unavailable';}
  return isolatedReviewScope(evidence);
 };`;
 const replacement=` let lastScopeEvidence='not-checked',firstDeniedScope=null;
 const authority=()=>{
  let evidence;
  try{evidence={os:Platform.OS,development:__DEV__,documentUri:Paths.document.uri,databaseDirectory:SQLite.defaultDatabaseDirectory};}
  catch(error){lastScopeEvidence='native-scope-read-failed';firstDeniedScope??=lastScopeEvidence;throw error;}
  try{lastScopeEvidence=reviewScopeEvidence(evidence);}catch{lastScopeEvidence='diagnostic-unavailable';}
  const allowed=isolatedReviewScope(evidence);
  if(!allowed)firstDeniedScope??=lastScopeEvidence;
  return allowed;
 };`;
 if(original.split(old).length!==2||original.split("+'; '+lastScopeEvidence").length!==2)throw Error("Diagnostic wrapper changed; review anchors");
 const candidate=original.replace(old,()=>replacement).replace("+'; '+lastScopeEvidence",()=>"+'; first-denied-scope='+(firstDeniedScope??'none')+'; last-scope='+lastScopeEvidence");
 function exercise(source,mode){
  const root='/data/user/0/com.godseed.p02review/files',alias='/data/data/com.godseed.p02review/files';
  let reads=0,opens=0;
  const Paths={get document(){reads++;if(mode==='getter'&&reads===1)throw Error("PRIVATE-ERROR");return {uri:'file://'+((mode==='stable'||mode==='transient'&&reads===1)?alias:root)}}};
  const SQLite={defaultDatabaseDirectory:root+'/SQLite'};
  const createApp=new Function("Platform","Paths","SQLite","__DEV__","isolatedReviewScope","reviewScopeEvidence","createAndroidPlatformComposition","createAndroidUiPreferences","createP02UiController",strip(source)+"\nreturn getP02ReviewApp;")({OS:'android'},Paths,SQLite,false,scope.isolatedReviewScope,scope.reviewScopeEvidence,({assertLegacyRetired})=>{
   const m=menuFactory({sqlite:{...SQLite,openDatabaseSync(){opens++;throw Error("unexpected open")}},documentUri:'file://'+root,fileFor(){throw Error("unexpected probe")},identityFor(){throw Error("unexpected identity")},assertLegacyRetired,platformState:()=>'idle'});
   return {inspectAll:m.inspectAll,menuDiagnostic:m.diagnostic,state:m.state};
  },()=>{throw Error('unexpected settings')},()=>({}));
  const app=createApp(),result=app.platform.inspectAll(),before=app.startupDiagnosticText();
  const settings=app.settings(),after=app.startupDiagnosticText();
  return {state:app.platform.state(),result,settings,opens,reads,before,after};
 }
 const expected={stable:'document=data-alias;sqlite=user-zero;agreement=no',transient:'document=data-alias;sqlite=user-zero;agreement=no',getter:'native-scope-read-failed'};
 const outcomes=[];for(const mode of Object.keys(expected)){
  const base=exercise(original,mode),fixed=exercise(candidate,mode);
  const a=base.after.includes(expected[mode]),b=fixed.after.includes('first-denied-scope='+ (mode==='getter'?'native-scope-read-failed':'os=android;release=yes;'+expected[mode]));
  const safety=x=>x.state==='quarantined'&&x.opens===0&&x.settings===null&&Object.values(x.result).every(s=>s.state==='unavailable')&&!x.after.includes('PRIVATE-ERROR');
  if(!safety(base)||!safety(fixed)||base.reads!==fixed.reads)throw Error('Safety parity failed: '+mode);
  outcomes.push({mode,baseline:a,corrected:b,baselineAfter:base.after,correctedAfter:fixed.after,opens:fixed.opens,reads:fixed.reads});
 }
 if(outcomes.filter(x=>x.baseline).length!==1||!outcomes.every(x=>x.corrected))throw Error("Expected 1/3 baseline and 3/3 corrected; investigate source/fixture");
 return outcomes;
}
const root=resolve(process.argv[2]??'.');
const sources={};
for(const [p,expected] of Object.entries(pins)){
 const bytes=readFileSync(resolve(root,p));
 const actual=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 if(actual!==expected)throw Error('Pinned source changed: '+p);
 sources[p]=bytes.toString('utf8');
}
console.log(JSON.stringify(run(sources),null,2));
console.log('Expected baseline 1/3, corrected 3/3; injected ports only.');
