// P02 startup diagnostic packet — REVIEW ONLY. Base afc1652fffd0655d874c2b8b2aa05a7b725a28bc.
// Node >=22: node docs/qa/prepare_p02_startup_diagnostic.mjs [--patch-output /new/path.patch]
// Reads pinned repository source, verifies exact Git blobs, runs injected-port checks.
// No runtime source files are changed. Optional patch output uses exclusive creation.
// Independent V8 run: 39/39 assertions. Node CLI/Android not run here.
// Reason: real APK installation passed but fresh UI entered storage quarantine.
// Do not change authorization or treat path alias labels as proof. Review with P02 owner,
// apply on an isolated successor, capture first real failure and cleanup separately.
// Supersede this packet when actual device evidence or changed source disproves assumptions.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
const pins={
  "mobile/native_menu_inspection_candidate.mjs": "6ae9d6a54cb9a0cf14f11e8a7e9b2e5664ad45a6",
  "mobile/p02_review_scope.mjs": "4d5f99d881cb70f5f6ded615b1fcef0c5d74e8d7",
  "mobile/native_platform_composition_candidate.js": "637235c8c2ddedd77c76b9c9fb53ed66de070ea3",
  "mobile/native_p02_review_app.js": "f75f8e34142767755aa2b6ed31f41cf091edc417",
  "mobile/index.js": "3dbef7f85119de33c617b19ec7ac3f70ca40b2f4",
  "mobile/readonly_snapshot_candidate.mjs": "272cd760bea0a419e40f1b55f17131b79c1e4bc1"
};
const edits={
  "mobile/native_menu_inspection_candidate.mjs": [
    [
      "let busy=false,quarantined=false,retainedLock=null,retainedSnapshots=[];",
      "let busy=false,quarantined=false,retainedLock=null,retainedSnapshots=[],diagnostic=null;"
    ],
    [
      "  inspectAll(){",
      "  diagnostic:()=>diagnostic,\n  inspectAll(){"
    ],
    [
      "   busy=true;let result=unavailable(),opening=false,preparing=false,beginAttempted=false,cleanupUncertain=false;",
      "   busy=true;diagnostic=null;let stage='scope',cleanupStage='snapshot-close',primary=null,cleanup=null;let result=unavailable(),opening=false,preparing=false,beginAttempted=false,cleanupUncertain=false;"
    ],
    [
      "    authority();check(typeof documentUri",
      "    authority();stage='document-path';check(typeof documentUri"
    ],
    [
      "    check(sqlite.defaultDatabaseDirectory",
      "    stage='database-directory';check(sqlite.defaultDatabaseDirectory"
    ],
    [
      "    const presence=new Map",
      "    stage='source-presence';const presence=new Map"
    ],
    [
      "    opening=true;retainedLock=",
      "    stage='lock-open';opening=true;retainedLock="
    ],
    [
      "    const lockFile=raw.getFirstSync",
      "    stage='lock-file-identity';const lockFile=raw.getFirstSync"
    ],
    [
      "    if(!lockExists){preparing=true;",
      "    stage='lock-bootstrap';if(!lockExists){preparing=true;"
    ],
    [
      "    authority();beginAttempted=true;",
      "    stage='lock-acquire';authority();beginAttempted=true;"
    ],
    [
      "    resolveClockAdmissionEpoch(lockDb,",
      "    stage='lock-registry';resolveClockAdmissionEpoch(lockDb,"
    ],
    [
      "    const snapshots=new Map",
      "    stage='snapshot-open';const snapshots=new Map"
    ],
    [
      "    const all=Object.fromEntries",
      "    stage='slot-inspection';const all=Object.fromEntries"
    ],
    [
      "    // Optional startup UI-only import,",
      "    stage='settings-bootstrap';// Optional startup UI-only import,"
    ],
    [
      "    check(exclusive(),'menu lock lost');result=all;",
      "    stage='final-authority';check(exclusive(),'menu lock lost');result=all;"
    ],
    [
      "   }catch(error){if(opening",
      "   }catch(error){primary=stage;if(opening"
    ],
    [
      "}catch{cleanupUncertain=true;}}\n    try{",
      "}catch{cleanupUncertain=true;cleanup='snapshot-close';}}\n    try{"
    ],
    [
      "     if(cleanupUncertain)throw",
      "     cleanupStage='retained-resource';if(cleanupUncertain)throw"
    ],
    [
      "     authority();\n     if(retainedLock){",
      "     cleanupStage='cleanup-authority';authority();\n     if(retainedLock){"
    ],
    [
      "retainedLock.execSync('ROLLBACK');",
      "cleanupStage='lock-release';retainedLock.execSync('ROLLBACK');"
    ],
    [
      "}retainedLock.closeSync();",
      "}cleanupStage='lock-close';retainedLock.closeSync();"
    ],
    [
      "    }catch{quarantined=true;result=unavailable();}",
      "    }catch{cleanup=cleanup??cleanupStage;quarantined=true;result=unavailable();}"
    ],
    [
      "    busy=false;\n   }",
      "    diagnostic=Object.freeze({primary,cleanup,outcome:quarantined?'quarantined':Object.values(result).every(s=>s.state==='absent'||s.state==='ready')?'classified':'unavailable'});busy=false;\n   }"
    ],
    [
      "    check(raw.getFirstSync('PRAGMA journal_mode')",
      "    stage='lock-journal-mode';check(raw.getFirstSync('PRAGMA journal_mode')"
    ],
    [
      "    raw.execSync('PRAGMA busy_timeout=0; PRAGMA synchronous=EXTRA');",
      "    stage='lock-configure';raw.execSync('PRAGMA busy_timeout=0; PRAGMA synchronous=EXTRA');"
    ],
    [
      "    for(const snap of retainedSnapshots)snap.verifyStable();\n    for(const p of paths)",
      "    stage='source-stability';for(const snap of retainedSnapshots)snap.verifyStable();\n    for(const p of paths)"
    ]
  ],
  "mobile/p02_review_scope.mjs": [
    [
      "export function isolatedReviewScope(",
      "\n/** Diagnostic only. Never use these labels to authorize a path. */\nexport function reviewScopeEvidence({os,development,documentUri,databaseDirectory}){\n const rootOf=(v,uri)=>{\n  try{\n   if(typeof v!=='string'||(uri&&!v.startsWith('file:///')))return null;\n   return (uri?decodeURIComponent(v.slice(7)):v).replace(/[/]+$/,'');\n  }catch{return null;}\n };\n const doc=rootOf(documentUri,true),db=rootOf(databaseDirectory,false);\n const family=(v,suffix)=>{\n  if(v==='/data/user/0/'+P02_REVIEW_PACKAGE+'/files'+suffix)return 'user-zero';\n  if(v==='/data/data/'+P02_REVIEW_PACKAGE+'/files'+suffix)return 'data-alias';\n  return 'other';\n };\n return 'os='+(os==='android'?'android':'other')+';release='+(development===false?'yes':development===true?'no':'unknown')+';document='+family(doc,'')+';sqlite='+family(db,'/SQLite')+';agreement='+(doc!==null&&db===doc+'/SQLite'?'yes':'no');\n}\n\nexport function isolatedReviewScope("
    ]
  ],
  "mobile/native_platform_composition_candidate.js": [
    [
      "inspectAll:menu.inspectAll,",
      "inspectAll:menu.inspectAll,menuDiagnostic:menu.diagnostic,"
    ]
  ],
  "mobile/native_p02_review_app.js": [
    [
      "import {isolatedReviewScope}",
      "import {isolatedReviewScope,reviewScopeEvidence}"
    ],
    [
      " const authority=()=>isolatedReviewScope({os:Platform.OS,development:__DEV__,documentUri:Paths.document.uri,databaseDirectory:SQLite.defaultDatabaseDirectory});",
      " let lastScopeEvidence='not-checked';\n const authority=()=>{\n  const evidence={os:Platform.OS,development:__DEV__,documentUri:Paths.document.uri,databaseDirectory:SQLite.defaultDatabaseDirectory};\n  try{lastScopeEvidence=reviewScopeEvidence(evidence);}catch{lastScopeEvidence='diagnostic-unavailable';}\n  return isolatedReviewScope(evidence);\n };"
    ],
    [
      "settingsError:()=>settingsError,scope:authority",
      "settingsError:()=>settingsError,scope:authority,startupDiagnosticText:()=>{\n  try{const d=platform.menuDiagnostic();return 'Last menu check: '+(d?.outcome??'not-run')+'; primary='+(d?.primary??'none')+'; cleanup='+(d?.cleanup??'none')+'; '+lastScopeEvidence;}\n  catch{return 'Last menu check: diagnostic unavailable';}\n }"
    ]
  ],
  "mobile/index.js": [
    [
      "No automatic retry or reset is available.</Text>{!!error",
      "No automatic retry or reset is available.</Text><Text style={styles.note}>{app.startupDiagnosticText()}</Text>{!!error"
    ],
    [
      "    <Text style={styles.note}>New Game opens the consolidated P02 Clock review. Existing installations are not imported.</Text>",
      "    <Text style={styles.note}>New Game opens the consolidated P02 Clock review. Existing installations are not imported.</Text>\n    {reviewState==='unavailable'&&<Text style={styles.note}>{app.startupDiagnosticText()}</Text>}"
    ]
  ]
};
const paths=["mobile/native_menu_inspection_candidate.mjs","mobile/p02_review_scope.mjs","mobile/native_platform_composition_candidate.js","mobile/native_p02_review_app.js","mobile/index.js","mobile/readonly_snapshot_candidate.mjs"];
function prepare(sources,edits){
 const output={};
 for(const [p,changes] of Object.entries(edits)){
  let v=sources[p];
  for(const [from,to] of changes){if(v.split(from).length!==2)throw Error("nonunique anchor: "+p+" "+from.slice(0,80));v=v.replace(from,()=>to);}
  output[p]=v;
 }
 return output;
}
function verify(sources,patched,menuPath,scopePath,infoPath,factoryPath,appPath,indexPath){
 const strip=x=>x.replace(/^import .*;\n/gm,"").replace(/^export /gm,"");
 const info=new Function(strip(sources[infoPath])+"\nreturn nativeInspectionFileInfo")();
 const results=[];
 const require=(ok,name)=>{if(!ok)throw Error("FAIL "+name);results.push(name)};
 const cases=[
 ["none",null,null,"idle","classified"],["scope","scope","cleanup-authority","quarantined","quarantined"],["directory","database-directory",null,"idle","unavailable"],["probe","source-presence",null,"idle","unavailable"],["open-before","lock-open","retained-resource","quarantined","quarantined"],["open-after","lock-open","retained-resource","quarantined","quarantined"],["identity","lock-file-identity",null,"idle","unavailable"],["journal","lock-journal-mode",null,"idle","unavailable"],["configure","lock-configure",null,"idle","unavailable"],["bootstrap","lock-bootstrap","retained-resource","quarantined","quarantined"],["begin-before","lock-acquire",null,"idle","unavailable"],["begin-after","lock-acquire",null,"idle","unavailable"],["registry","lock-registry",null,"idle","unavailable"],["settings","settings-bootstrap",null,"idle","unavailable"],["release-before",null,"lock-release","quarantined","quarantined"],["release-after",null,"lock-release","quarantined","quarantined"],["close-before",null,"lock-close","quarantined","quarantined"],["close-after",null,"lock-close","quarantined","quarantined"]
 ];
 for(const [fault,primary,cleanup,state,outcome] of cases){
  const observations=[];
  for(const candidate of [false,true]){
   const dir="/data/user/0/com.godseed.p02review/files",lock=dir+"/godseed-host-lock.db";
   let tx=false,opened=false,existsLock=false;const trace=[];
   const fail=()=>{throw Error("PRIVATE-FIXTURE-SECRET")};
   const make=new Function("nativeInspectionFileInfo","openInspectionSnapshot","inspectTrustedV4MenuSlot","readLegacyKvSnapshot","resolveClockAdmissionEpoch",strip(candidate?patched[menuPath]:sources[menuPath])+"\nreturn createNativeMenuInspection")(info,fail,()=>({state:"absent",profile:null}),()=>null,()=>{if(fault==="registry")fail()});
   const raw={isInTransactionSync:()=>tx,execSync(q){trace.push(q);if(q.startsWith("PRAGMA")&&fault==="configure")fail();if(q==="BEGIN IMMEDIATE"){if(fault==="begin-before")fail();tx=true;if(fault==="begin-after")fail()}if(q==="ROLLBACK"){if(fault==="release-before")fail();tx=false;if(fault==="release-after")fail()}},getFirstSync(q){if(q==="PRAGMA database_list")return{name:"main",file:fault==="identity"?"wrong":lock};if(q==="PRAGMA journal_mode")return{journal_mode:fault==="journal"?"wal":"delete"};return fail()},closeSync(){trace.push("close");if(fault==="close-before")fail();opened=false;if(fault==="close-after")fail()}};
   const menu=make({sqlite:{defaultDatabaseDirectory:fault==="directory"?"/other":dir+"/SQLite",openDatabaseSync(){trace.push("open");if(fault==="open-before")fail();opened=true;existsLock=true;if(fault==="open-after")fail();return raw}},documentUri:"file://"+dir,fileFor:p=>({info:()=>fault==="probe"?{exists:false}:{exists:p===lock&&existsLock,uri:"file://"+p}}),identityFor:m=>({name:m+".db"}),assertLegacyRetired:()=>fault!=="scope",prepareHostLock(){if(fault==="bootstrap")fail()},platformState:()=>"idle",preparePreferences(){if(fault==="settings")fail()}});
   const result=menu.inspectAll();observations.push({result,state:menu.state(),trace,tx,opened,existsLock,diagnostic:candidate?menu.diagnostic():null});
  }
  const [a,b]=observations;
  require(JSON.stringify({...a,diagnostic:null})===JSON.stringify({...b,diagnostic:null})&&b.state===state&&b.diagnostic.primary===primary&&b.diagnostic.cleanup===cleanup&&b.diagnostic.outcome===outcome&&!JSON.stringify(b.diagnostic).includes("PRIVATE-FIXTURE-SECRET"),"menu parity: "+fault);
 }
 const before=new Function(strip(sources[scopePath])+"\nreturn isolatedReviewScope")();
 const after=new Function(strip(patched[scopePath])+"\nreturn {isolatedReviewScope,reviewScopeEvidence}")();
 const roots=["/data/user/0/com.godseed.p02review/files","/data/data/com.godseed.p02review/files","/data/user/0/com.godseed.preview/files","/PRIVATE-FIXTURE-SECRET"];
 for(const a of roots)for(const b of roots){
  const input={os:"android",development:false,documentUri:"file://"+a,databaseDirectory:b+"/SQLite"};
  const labels=after.reviewScopeEvidence(input);
  require(before(input)===after.isolatedReviewScope(input)&&!labels.includes("PRIVATE-FIXTURE-SECRET")&&!labels.includes("/data/"),"scope parity "+roots.indexOf(a)+"/"+roots.indexOf(b));
 }
 for(const input of [{os:"ios",development:false},{os:"android",development:true},{os:"android",development:false,documentUri:"file:///%ZZ",databaseDirectory:"x"}]){
  require(before(input)===after.isolatedReviewScope(input)&&!after.reviewScopeEvidence(input).includes("%ZZ"),"invalid scope parity "+results.length);
 }
 // Use actual app wrapper body with native module ports, not a real Android launch.
 const app=new Function("Platform","Paths","SQLite","__DEV__","isolatedReviewScope","reviewScopeEvidence","createAndroidPlatformComposition","createAndroidUiPreferences","createP02UiController",strip(patched[appPath])+"\nreturn getP02ReviewApp")({OS:"android"},{document:{uri:"file://"+roots[0]}},{defaultDatabaseDirectory:roots[1]+"/SQLite"},false,after.isolatedReviewScope,after.reviewScopeEvidence,({assertLegacyRetired})=>({menuDiagnostic:()=>({primary:"scope",cleanup:"cleanup-authority",outcome:"quarantined"}),check:assertLegacyRetired}),()=>{throw Error("unexpected settings")},()=>({}))();
 require(app.platform.check()===false&&app.startupDiagnosticText().includes("document=user-zero;sqlite=data-alias;agreement=no")&&!app.startupDiagnosticText().includes("/data/"),"app diagnostic routes actual captured scope refusal");
 require(patched[factoryPath].includes("menuDiagnostic:menu.diagnostic")&&patched[indexPath].split("app.startupDiagnosticText()").length===3,"factory/JSX static wiring (not React execution)");
 return results;
}
const sources={};
for(const [path,expected] of Object.entries(pins)){
 const bytes=readFileSync(resolve(path));
 const actual=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 if(actual!==expected)throw Error('Pinned source changed: '+path+' '+actual);
 sources[path]=bytes.toString('utf8');
}
const candidate=prepare(sources,edits);
const results=verify(sources,candidate,...paths.map(p=>p).filter(p=>p===paths[0]||p===paths[1]||p===paths[5]).concat(paths.slice(2,5))); // order menu, scope, info, factory, app, index
for(const name of results)console.log('PASS',name);
console.log(results.length+'/'+results.length+' assertions; injected native ports, not Android.');
const args=process.argv.slice(2);
if(args.length){
 if(args.length!==2||args[0]!=='--patch-output')throw Error('Usage: --patch-output NEW_FILE.patch');
 let patch='';
 for(const [p,next] of Object.entries(candidate)){
  const prev=sources[p];
  if(!prev.endsWith('\n')||!next.endsWith('\n'))throw Error('Expected newline-terminated source');
  const a=prev.slice(0,-1).split('\n'),b=next.slice(0,-1).split('\n');
  patch+='diff --git a/'+p+' b/'+p+'\n--- a/'+p+'\n+++ b/'+p+'\n@@ -1,'+a.length+' +1,'+b.length+' @@\n'+a.map(l=>'-'+l+'\n').join('')+b.map(l=>'+'+l+'\n').join('');
 }
 writeFileSync(args[1],patch,{flag:'wx'});console.log('Created review patch; runtime source unchanged.');
}
