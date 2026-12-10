// 2026-12-10 v6 — distinguish UI reopen from observed process restart.
// Actual P02 tools/check_p02_android_review.py blob 4b232b4ff93c97c26aa6c8df8789e3df110aee3a:
// require_exit checks resumed activity only; result=passed is emitted regardless
// of process_restart_observed, computed from two pidof strings. A warm reopen
// may prove UI/state restoration but does not prove cold-process persistence.
// Do not rewrite a legitimate UI pass or publication report; report restart
// separately. Require distinct single valid PIDs and consistent boolean for
// DISTINCT_PID_REOPEN_REPORTED; this is log evidence, not an OS death trace.
// Same PID, missing/multiple PID, conflicting records or inconsistent flag
// must not satisfy cold-process acceptance. Historical failed menu has no
// restart evidence. 13 new V8 fixtures; prior 41 rerun. No Node/device test.
// Self-prompt: retain normal Exit and reopened-state checks. For cold acceptance,
// require confirmed old process gone through an approved non-destructive lifecycle
// and new process identity, then verify saved clock/character/settings; if the OS
// retains the process, mark cold gate pending, do not force-stop or kill it.
// Existing P02 editor owns harness/runtime changes. Prioritize canonical startup
// correction and one authorized build, no separate diagnostic build for this note.
// 2026-12-10 v5 — original completed diagnostic job 149377004366, run 48609325340.
// Source checkout a97ef0f07fbf986d17bf829fdc3a1f744eec3a57 (not workflow head 9af52e41).
// Native 29/29; signed APK/static and emulator install PASS; UI FAIL_AT_01-main-menu.
// First + final bounded captures agree: scope quarantine, cleanup-authority,
// Android release=yes, document=user-zero, sqlite=data-alias, agreement=no.
// This establishes the immediate observed rejection, NOT native physical equivalence.
// Evidence artifact metadata id 16436481370, digest
// sha256:d019068e39aaa66dfaa83a40f69dc459d950cd6a8d0ee80d2038c7595895924a;
// nonexpired at inspection, archive bytes NOT independently retrieved/verified.
// No APK publication scheduled. Classifier now reports stable path-family mismatch
// separately from rootCause=NOT_ESTABLISHED; requires matching first+last captures.
// Nine new V8 fixture cases, all existing 32 fixture checks also rerun.
// Self-prompt: do not relax string check alone or implement competing canonical
// handoff. Existing P02 editor and coordinator own native identity proof and
// dependent guards. Require one native-proven root, real package/UID and no
// symlink escape; then same isolated APK menu/New Game/WAIT/close/cold Continue.
// Retain failing evidence, compare actual new source and original job logs;
// do not rerun unchanged build or claim accepted fix based on this classifier.
// V8 on exact fetched function bodies only, no Node CLI/device execution here.
// 2026-12-10 v4 — #318 merged into P02, diagnostic-only run 48609325340.
// Source a97ef0f07fbf986d17bf829fdc3a1f744eec3a57; workflow 9af52e41.
// Existing runtime diagnostics step prints bounded menu/01-main-menu[-first-denied].xml
// observations. Preserve first and last separately; reject unknown labels and
// conflicting evidence from the same file. No publication step is intentional.
// Report NOT_SCHEDULED, not publication failure. Metadata alone cannot prove
// installation, startup diagnosis or root cause. Actual job still in progress
// at this audit; only completed native/harness steps confirmed by metadata.
// V8 fixtures: 9 new + existing 14 and 9; no Node CLI or Android execution here.
// Continuation: reconcile original completed job and artifact checksums, inspect
// first denied XML/PNG + last sample, then adopt a minimal evidence-led fix.
// A captured stage is not a root-cause proof. If the run is pending, do not
// dispatch a duplicate or create speculative runtime changes. Reuse this file.
// 2026-12-10 amendment v3: preserve build/install/UI/publication as distinct gates.
// Original job 148883077218 (run 48467480097), actual checkout d64c0e7d:
// signed APK/static PASS; streamed install PASS; dataDir=/data/user/0/com.godseed.p02review;
// UI FAIL_AT_01-main-menu; publication SKIPPED; evidence artifact 16363578489.
// Job log confirms installed dataDir family, not actual Expo Paths.document or SQLite
// canonical path. The peer-captured accessibility XML says Saved world unavailable;
// root cause remains unproven. Do not weaken scope on an alias hypothesis.
// SDK54 pin 12d6ea8d: SQLiteModule.kt ensureDatabasePathExists returns canonicalPath;
// FileSystemModule.kt documentDirectory uses Uri.fromFile(persistentFilesDirectory).
// This is a possible mismatch source, not device-level causal evidence.
// --android-job job.json job.log reads saved single-job metadata and decoded log;
// scoped to this exact workflow naming/output convention, not a general CI parser.
// It does not download/verify APK or artifact bytes, screen XML or actual native
// paths, and never proves root cause or physical-device acceptance.
// Before another build: retrieve original logs/artifacts; capture first actual
// guard failure via existing diagnostic proposal, retain quarantine; fix only
// the demonstrated cause, then rerun same isolated app. Never treat command echoes,
// build-only success or skipped publication as a playable artifact.
// V8 exact original job+log classification and 9/9 new synthetic fixtures verified.
// No Node CLI or Android run by this QA amendment; existing v2 static checks remain.
// 
// GODSEED M0 preflight v2: isolated P02 Android review only, 2026-12-09.
// Run: node docs/qa/check_consolidated_entrypoint_review.mjs [checkout root]
// Self-test: node docs/qa/check_consolidated_entrypoint_review.mjs --self-test
// Exit 1 on unmet selected wiring checks. No database, APK, runtime or device writes.
// This is NOT a JS parser, complete import graph, proof of function execution,
// installed package identity, manifest, UID, writer exclusion or Android readiness.
// The checked single-line import conventions and named wrapper are specific to
// the reviewed architecture; change this check if that architecture is superseded.
//
// History: v1 b4af7e73 (blob f26e8d1e) measured old P02 92c58394 2/9,
// #317 f368cdfe 3/9. That check expected the old com.godseed.preview package
// and direct factory imports. New P02 e55f06e8 intentionally uses a distinct
// com.godseed.p02review package with allowBackup:false and one composition
// wrapper. Preserve the isolated test target; do NOT revert the package or add
// duplicate imports merely to satisfy an obsolete check.
// Exact fetched sources in V8: v1 on e55f06e8 6/9; v2 13/13.
// V2 fixture self-tests in V8: 14/14. Node CLI and Android execution not run
// for this revision. Source blobs checked against connector metadata, not local
// full checkout. Source pins (package, config, entry, wrapper, phone, guide, street):
// package.json a3f1831e566784b0bed6c4c239a92e36e0e5162c
// app.json 8465e1566f4b1029edb7c5adc7bc664824e36eec
// mobile/index.js 3dbef7f85119de33c617b19ec7ac3f70ca40b2f4
// mobile/native_p02_review_app.js f75f8e34142767755aa2b6ed31f41cf091edc417
// mobile/PhonePanel.js f16e1982acbaa362e50f58f124a0c59a22f366af
// mobile/opening_guide.mjs 8df1d5c5dc4a5fb72aa01df02a7ba026364f17c1
// mobile/streethop.mjs 22caabd788a15224ef71e7a2a0317028856e3924
//
// Continuation prompt: keep the actual composed app, preserve old installations,
// review generated APK manifest (isolated package, no shared UID, backup disabled),
// verify canonical native paths, real package/UID and no old writer in the actual
// runtime. Execute one isolated build and real device New Game/Continue, select
// without mutation, exactly one committed action, normal close and cold reopen.
// Never treat 13/13 static checks or successful JS export as Android acceptance.
// Review earlier decisions, update existing records on material changes only,
// and preserve the old audit as historical evidence. No duplicate host or CI.

import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';

function auditEntrypoint({pkg,app,entry,wrapper,phone,guide,street}){
 const imports=s=>[...(s??'').matchAll(/^\s*import\s+(?:[^;'"\n]+?\s+from\s+)?['"]([^'"\n]+)['"]/gm)].map(x=>x[1]);
 const has=(xs,stem)=>xs.some(x=>x===stem||x===stem+'.js'||x===stem+'.mjs');
 const e=imports(entry),w=imports(wrapper),p=imports(phone),g=imports(guide),ew=[...e,...w];
 const android=app.expo?.android;
 const checks=[
 ['package-entry',pkg.main==='mobile/index.js'],
 ['isolated-review-package',android?.package==='com.godseed.p02review'],
 ['backup-disabled',android?.allowBackup===false],
 ['entry-composition-wrapper',has(e,'./native_p02_review_app')&&/\bgetP02ReviewApp\s*\(\s*\)/.test(entry)],
 ['wrapper-present',typeof wrapper==='string'&&/^export\s+function\s+getP02ReviewApp\s*\(/m.test(wrapper)],
 ['unified-native-factory',has(w,'./native_platform_composition_candidate')],
 ['isolated-settings-factory',has(w,'./native_ui_preferences_candidate')],
 ['scope-and-controller',has(w,'./p02_review_scope')&&has(w,'./p02_ui_controller')],
 ['no-default-kv-import',!has(ew,'expo-sqlite/kv-store')],
 ['no-old-native-writer-import',!has(ew,'./native_preview_store')&&!has(ew,'./native_fresh_v4_review')],
 ['no-old-pending-journal-import',!has(ew,'./pending_action_journal')],
 ['no-retired-map-import',!has(p,'./ApprovedMapPanel')],
 ['coupled-guide-dependency',has(g,'./streethop')&&/\bimport\s*\{\s*currentMovementChoices\s*\}/.test(guide)&&/^export\s+function\s+currentMovementChoices\s*\(/m.test(street)]
 ];return checks.map(([id,pass])=>({id,pass:!!pass}));
}
function selfTest(){
 const fixture={pkg:{main:'mobile/index.js'},app:{expo:{android:{package:'com.godseed.p02review',allowBackup:false}}},entry:"import {getP02ReviewApp} from './native_p02_review_app.js';\nconst app=getP02ReviewApp();",wrapper:"import {createAndroidPlatformComposition} from './native_platform_composition_candidate.js';\nimport {createAndroidUiPreferences} from './native_ui_preferences_candidate.js';\nimport {isolatedReviewScope} from './p02_review_scope.mjs';\nimport {createP02UiController} from './p02_ui_controller.mjs';\nexport function getP02ReviewApp(){}",phone:"",guide:"import {currentMovementChoices} from './streethop.mjs';",street:"export function currentMovementChoices(view){}"};
 const failed=x=>auditEntrypoint(x).filter(c=>!c.pass).map(c=>c.id);
 const cases=[
 [fixture,[]],
 [{...fixture,app:{expo:{android:{package:'com.godseed.preview',allowBackup:false}}}},['isolated-review-package']],
 [{...fixture,app:{expo:{android:{package:'com.godseed.p02review',allowBackup:true}}}},['backup-disabled']],
 [{...fixture,wrapper:undefined},['wrapper-present','unified-native-factory','isolated-settings-factory','scope-and-controller']],
 [{...fixture,entry:fixture.entry.split('\n')[0]},['entry-composition-wrapper']],
 [{...fixture,entry:"// "+fixture.entry},['entry-composition-wrapper']],
 [{...fixture,wrapper:fixture.wrapper+"\nimport Storage from 'expo-sqlite/kv-store';"},['no-default-kv-import']],
 [{...fixture,entry:fixture.entry+"\nimport {openNativePreview} from './native_preview_store';"},['no-old-native-writer-import']],
 [{...fixture,wrapper:fixture.wrapper+"\nimport {createNativeFreshV4Review} from './native_fresh_v4_review.js';"},['no-old-native-writer-import']],
 [{...fixture,wrapper:fixture.wrapper+"\nimport {createPendingActionJournal} from './pending_action_journal';"},['no-old-pending-journal-import']],
 [{...fixture,wrapper:fixture.wrapper.split('\n').filter(s=>!s.includes('native_ui_preferences_candidate')).join('\n')},['isolated-settings-factory']],
 [{...fixture,street:"export function projectStreetHop(){}"},['coupled-guide-dependency']],
 [{...fixture,phone:"import {ApprovedMapPanel} from './ApprovedMapPanel';"},['no-retired-map-import']],
 [{...fixture,pkg:{main:'other.js'}},['package-entry']]
 ];
 for(const [input,expected] of cases){const actual=failed(input);if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error("preflight fixture failed: "+JSON.stringify({expected,actual}));}
 return cases.length;
}

function startupObservations(job,clean){
 const step=(job?.steps??[]).filter(s=>s.name==='Capture runtime diagnostics');
 if(step.length!==1||step[0].conclusion!=='success')return {status:'NOT_VERIFIED',first:null,last:null};
 const scope='os=(?:android|other);release=(?:yes|no|unknown);document=(?:user-zero|data-alias|other);sqlite=(?:user-zero|data-alias|other);agreement=(?:yes|no)';
 const primary='(?:none|scope|document-path|database-directory|source-presence|lock-open|lock-file-identity|lock-journal-mode|lock-configure|lock-bootstrap|lock-acquire|lock-registry|snapshot-open|slot-inspection|source-stability|settings-bootstrap|final-authority)';
 const cleanup='(?:none|snapshot-close|retained-resource|cleanup-authority|lock-release|lock-close)';
 const pattern=new RegExp('^menu/01-main-menu(-first-denied)?\\.xml: (Last menu check: (?:classified|unavailable|quarantined|not-run); primary='+primary+'; cleanup='+cleanup+'; first-denied-scope=(?:none|native-scope-read-failed|diagnostic-unavailable|'+scope+'); last-scope=(?:not-checked|native-scope-read-failed|diagnostic-unavailable|'+scope+'))$');
 const first=new Set(),last=new Set();
 for(const line of clean){const m=pattern.exec(line);if(m)(m[1]?first:last).add(m[2]);}
 // Conflicting observations at the same evidence filename require artifact review.
 if(first.size>1||last.size>1)return {status:'CONFLICTING_LOG_EVIDENCE',first:null,last:null};
 return {status:first.size||last.size?'BOUNDED_LOG_REPORTED':'NOT_CAPTURED',first:[...first][0]??null,last:[...last][0]??null};
}
function classifyStartupRejection(observations){
 const result=(guard,reason)=>({guard,reason,physicalDirectoryIdentity:'NOT_ESTABLISHED',repairAccepted:false});
 if(observations?.status!=='BOUNDED_LOG_REPORTED')return result('NOT_ESTABLISHED','NO_UNAMBIGUOUS_CAPTURE');
 const first=observations.first,last=observations.last;
 const pattern=/^Last menu check: quarantined; primary=scope; cleanup=cleanup-authority; first-denied-scope=os=android;release=yes;document=(user-zero|data-alias);sqlite=(user-zero|data-alias);agreement=no; last-scope=os=android;release=yes;document=(user-zero|data-alias);sqlite=(user-zero|data-alias);agreement=no$/;
 if(!first||!last)return result('NOT_ESTABLISHED','INCOMPLETE_CAPTURE_PAIR');
 if(first!==last)return result('NOT_ESTABLISHED','CAPTURE_CHANGED_REVIEW_REQUIRED');
 const m=pattern.exec(first);
 if(m&&m[1]!==m[2]&&m[1]===m[3]&&m[2]===m[4])return result('SCOPE','STABLE_ANDROID_PATH_FAMILY_DISAGREEMENT');
 return result('NOT_ESTABLISHED','OTHER_OR_UNRESOLVED_REJECTION');
}
function selfTestStartupRejection(){
 const s='Last menu check: quarantined; primary=scope; cleanup=cleanup-authority; first-denied-scope=os=android;release=yes;document=user-zero;sqlite=data-alias;agreement=no; last-scope=os=android;release=yes;document=user-zero;sqlite=data-alias;agreement=no';
 const pair={status:'BOUNDED_LOG_REPORTED',first:s,last:s};
 const reverse=s.replaceAll('user-zero','TEMP').replaceAll('data-alias','user-zero').replaceAll('TEMP','data-alias');
 const same=s.replaceAll('data-alias','user-zero');
 const cases=[
 [pair,'STABLE_ANDROID_PATH_FAMILY_DISAGREEMENT'],
 [{...pair,first:reverse,last:reverse},'STABLE_ANDROID_PATH_FAMILY_DISAGREEMENT'],
 [{...pair,first:null},'INCOMPLETE_CAPTURE_PAIR'],
 [{...pair,last:null},'INCOMPLETE_CAPTURE_PAIR'],
 [{...pair,last:reverse},'CAPTURE_CHANGED_REVIEW_REQUIRED'],
 [{...pair,first:same,last:same},'OTHER_OR_UNRESOLVED_REJECTION'],
 [{...pair,first:s.replace('primary=scope','primary=lock-open'),last:s.replace('primary=scope','primary=lock-open')},'OTHER_OR_UNRESOLVED_REJECTION'],
 [{...pair,status:'CONFLICTING_LOG_EVIDENCE'},'NO_UNAMBIGUOUS_CAPTURE'],
 [{...pair,first:s.replaceAll('release=yes','release=no'),last:s.replaceAll('release=yes','release=no')},'OTHER_OR_UNRESOLVED_REJECTION']
 ];
 for(const [input,reason] of cases){const out=classifyStartupRejection(input);if(out.reason!==reason||out.guard!==(reason==='STABLE_ANDROID_PATH_FAMILY_DISAGREEMENT'?'SCOPE':'NOT_ESTABLISHED')||out.physicalDirectoryIdentity!=='NOT_ESTABLISHED'||out.repairAccepted!==false)throw Error('startup rejection fixture failed '+JSON.stringify(out));}
 return cases.length;
}

function processRestartEvidence(ui,results){
 if(ui!=='PASS')return 'NOT_VERIFIED';
 const observations=new Map();
 for(const o of results){
  const key=JSON.stringify([o.pid_before_exit??null,o.pid_after_relaunch??null,o.process_restart_observed??null]);
  observations.set(key,o);
 }
 if(observations.size!==1)return observations.size?'CONFLICTING_RESULT':'NOT_RECORDED';
 const o=[...observations.values()][0],a=o.pid_before_exit,b=o.pid_after_relaunch;
 const single=v=>typeof v==='string'&&/^[1-9][0-9]{0,9}$/.test(v);
 if(!single(a)||!single(b))return 'PID_UNVERIFIED';
 if(typeof o.process_restart_observed!=='boolean'||o.process_restart_observed!==(a!==b))return 'INCONSISTENT_RESULT';
 return a===b?'SAME_PID_REOPEN':'DISTINCT_PID_REOPEN_REPORTED';
}
function selfTestProcessRestart(){
 const base={pid_before_exit:'1234',pid_after_relaunch:'5678',process_restart_observed:true};
 const cases=[
 ['PASS',[base],'DISTINCT_PID_REOPEN_REPORTED'],
 ['PASS',[base,{...base}],'DISTINCT_PID_REOPEN_REPORTED'],
 ['PASS',[{...base,pid_after_relaunch:'1234',process_restart_observed:false}],'SAME_PID_REOPEN'],
 ['PASS',[{...base,pid_after_relaunch:'1234'}],'INCONSISTENT_RESULT'],
 ['PASS',[{...base,process_restart_observed:false}],'INCONSISTENT_RESULT'],
 ['PASS',[{...base,pid_after_relaunch:''}],'PID_UNVERIFIED'],
 ['PASS',[{...base,pid_after_relaunch:'5678 9999'}],'PID_UNVERIFIED'],
 ['PASS',[{}],'PID_UNVERIFIED'],
 ['PASS',[base,{...base,pid_after_relaunch:'9999'}],'CONFLICTING_RESULT'],
 ['FAIL_AT_01-main-menu',[base],'NOT_VERIFIED'],
 ['PASS',[],'NOT_RECORDED']
 ];
 for(const [ui,results,expected] of cases){const actual=processRestartEvidence(ui,results);if(actual!==expected)throw Error('restart fixture: '+actual+' expected '+expected);}
 const job={steps:['Assemble signed isolated review APK and verify static manifest','Install exact isolated APK and exercise real offline UI'].map(name=>({name,conclusion:'success'}))};
 const log="package: name='com.godseed.p02review'\nAPK assembled and static alignment, signature, package, manifest, embedded JavaScript and requested ABI checks passed. Device installation NOT tested.\nPerforming Streamed Install\nSuccess\ndataDir=/data/user/0/com.godseed.p02review\n";
 const passed={result:'passed',package:'com.godseed.p02review',age_free_creation:true,settings_retained:true,selection_time_unchanged:true,committed_seconds:5,normal_exit:true,...base};
 const report=auditAndroidJob(job,log+JSON.stringify(passed));
 const warm=auditAndroidJob(job,log+JSON.stringify({...passed,pid_after_relaunch:'1234',process_restart_observed:false}));
 if(report.ui!=='PASS'||report.processRestart!=='DISTINCT_PID_REOPEN_REPORTED'||warm.ui!=='PASS'||warm.processRestart!=='SAME_PID_REOPEN')throw Error('restart parser integration fixture failed');
 return cases.length+2;
}

function auditAndroidJob(job,log){
 const clean=String(log).split(/\r?\n/).map(s=>s.replace(/^\d{4}-\d\d-\d\dT\S+\s/,'')).filter(s=>!/^\x1b\[36;1m/.test(s)).map(s=>s.replace(/\x1b\[[0-9;]*m/g,'').trim());
 const step=name=>{const rows=(job?.steps??[]).filter(s=>s.name===name);return rows.length===1?rows[0].conclusion??'pending':'unknown';};
 const buildStep=step('Assemble signed isolated review APK and verify static manifest');
 const deviceStep=step('Install exact isolated APK and exercise real offline UI');
 const publishStep=step('Publish isolated review APK only on successful emulator gate');
 const buildMarker=clean.some(s=>s==='APK assembled and static alignment, signature, package, manifest, embedded JavaScript and requested ABI checks passed. Device installation NOT tested.');
 const packageMarker=clean.some(s=>/^package: name='com\.godseed\.p02review'(?:\s|$)/.test(s));
 const installMarker=clean.some((s,i)=>s==='Performing Streamed Install'&&clean[i+1]==='Success');
 const family=clean.includes('dataDir=/data/user/0/com.godseed.p02review')?'user-0':clean.includes('dataDir=/data/data/com.godseed.p02review')?'data-alias':'not-verified';
 const assertions=clean.filter(s=>/^AssertionError: [0-9]{2}[a-z]?-[a-z0-9-]+:/.test(s));
 const failureStage=assertions[0]?.match(/^AssertionError: ([0-9]{2}[a-z]?-[a-z0-9-]+):/)?.[1]??null;
 const source=[...new Set(clean.map(s=>s.match(/^\[command\]\/usr\/bin\/git checkout --progress --force ([a-f0-9]{40})$/)?.[1]).filter(Boolean))];
 const uiResults=clean.flatMap(s=>{if(!s.startsWith('{'))return [];try{const o=JSON.parse(s);return o.result==='passed'&&o.package==='com.godseed.p02review'&&o.age_free_creation===true&&o.settings_retained===true&&o.selection_time_unchanged===true&&o.committed_seconds===5&&o.normal_exit===true?[o]:[];}catch{return [];}});
 const uiResult=uiResults.length>0;
 const artifactId=name=>{const ids=clean.map(s=>s.match(new RegExp('^Artifact '+name+'\\.zip successfully finalized\\. Artifact ID ([0-9]+)$'))?.[1]).filter(Boolean);return ids.length===1?ids[0]:null;};
 const built=buildStep==='success'&&buildMarker&&packageMarker;
 const installed=built&&installMarker&&family!=='not-verified';
 const ui=installed&&deviceStep==='success'&&uiResult?'PASS':deviceStep==='failure'&&failureStage?'FAIL_AT_'+failureStage:'NOT_VERIFIED';
 const apkId=artifactId('godseed-p02-review-apk-not-release');
 return {jobId:job?.id??null,source:source.length===1?source[0]:null,build:built?'PASS':buildStep==='failure'?'FAIL':'NOT_VERIFIED',install:installed?'PASS':'NOT_VERIFIED',dataDirFamily:family,ui,processRestart:processRestartEvidence(ui,uiResults),publication:publishStep==='success'&&ui==='PASS'&&apkId?'UPLOAD_REPORTED':publishStep==='skipped'?'SKIPPED':Array.isArray(job?.steps)&&!job.steps.some(s=>s.name==='Publish isolated review APK only on successful emulator gate')?'NOT_SCHEDULED':'NOT_VERIFIED',startupDiagnostic:startupObservations(job,clean),startupRejection:classifyStartupRejection(startupObservations(job,clean)),evidenceArtifactId:artifactId('godseed-p02-android-evidence'),apkArtifactId:publishStep==='success'&&ui==='PASS'?apkId:null,rootCause:'NOT_ESTABLISHED',physicalDevice:'NOT_VERIFIED'};
}
function selfTestAndroidJob(){
 const steps=[['Assemble signed isolated review APK and verify static manifest','success'],['Install exact isolated APK and exercise real offline UI','failure'],['Publish isolated review APK only on successful emulator gate','skipped']].map(([name,conclusion])=>({name,conclusion}));
 const job={id:1,steps},base="BUILD SUCCESSFUL\npackage: name='com.godseed.p02review' versionCode='1'\nAPK assembled and static alignment, signature, package, manifest, embedded JavaScript and requested ABI checks passed. Device installation NOT tested.\nPerforming Streamed Install\nSuccess\n dataDir=/data/user/0/com.godseed.p02review\nAssertionError: 01-main-menu: missing viewport\nArtifact godseed-p02-android-evidence.zip successfully finalized. Artifact ID 123";
 const result=JSON.stringify({result:'passed',package:'com.godseed.p02review',age_free_creation:true,settings_retained:true,selection_time_unchanged:true,committed_seconds:5,normal_exit:true});
 const success={...job,steps:steps.map(s=>({...s,conclusion:'success'}))};
 const cases=[
 [job,base,x=>x.build==='PASS'&&x.install==='PASS'&&x.ui==='FAIL_AT_01-main-menu'&&x.publication==='SKIPPED'&&x.evidenceArtifactId==='123'],
 [job,base.replace('Performing Streamed Install\nSuccess','Performing Streamed Install\nFailure'),x=>x.install==='NOT_VERIFIED'],
 [job,base.replace("package: name='com.godseed.p02review'","package: name='com.godseed.preview'"),x=>x.build==='NOT_VERIFIED'&&x.install==='NOT_VERIFIED'],
 [job,base.replace(' dataDir=/data/user/0/com.godseed.p02review',' dataDir=/data/user/0/com.godseed.preview'),x=>x.install==='NOT_VERIFIED'],
 [job,base.replace('AssertionError: 01-main-menu: missing viewport','Error before device interaction'),x=>x.ui==='NOT_VERIFIED'],
 [job,base.split('\n').map(s=>'\x1b[36;1m'+s+'\x1b[0m').join('\n'),x=>x.build==='NOT_VERIFIED'&&x.install==='NOT_VERIFIED'&&x.ui==='NOT_VERIFIED'],
 [success,base.replace('AssertionError: 01-main-menu: missing viewport',result)+'\nArtifact godseed-p02-review-apk-not-release.zip successfully finalized. Artifact ID 456',x=>x.ui==='PASS'&&x.publication==='UPLOAD_REPORTED'&&x.apkArtifactId==='456'],
 [success,base,x=>x.ui==='NOT_VERIFIED'&&x.publication==='NOT_VERIFIED'],
 [success,base.replace('AssertionError: 01-main-menu: missing viewport',result),x=>x.ui==='PASS'&&x.publication==='NOT_VERIFIED']
 ];
 for(const [j,l,p] of cases){const a=auditAndroidJob(j,l);if(!p(a)||a.rootCause!=='NOT_ESTABLISHED'||a.physicalDevice!=='NOT_VERIFIED')throw Error('Android evidence fixture failed: '+JSON.stringify(a));}
 return cases.length;
}

function selfTestDiagnosticEvidence(){
 const capture={name:'Capture runtime diagnostics',conclusion:'success'};
 const job={steps:[capture]},prefix='menu/01-main-menu',first='Last menu check: quarantined; primary=scope; cleanup=cleanup-authority; first-denied-scope=os=android;release=yes;document=data-alias;sqlite=user-zero;agreement=no; last-scope=os=android;release=yes;document=user-zero;sqlite=user-zero;agreement=yes';
 const last='Last menu check: unavailable; primary=lock-file-identity; cleanup=none; first-denied-scope=none; last-scope=os=android;release=yes;document=user-zero;sqlite=user-zero;agreement=yes';
 const a=prefix+'-first-denied.xml: '+first,b=prefix+'.xml: '+last;
 const cases=[
 [job,[a,b],{status:'BOUNDED_LOG_REPORTED',first,last}],
 [job,[b],{status:'BOUNDED_LOG_REPORTED',first:null,last}],
 [job,[a,a],{status:'BOUNDED_LOG_REPORTED',first,last:null}],
 [job,[a,prefix+'-first-denied.xml: '+last],{status:'CONFLICTING_LOG_EVIDENCE',first:null,last:null}],
 [job,[a.replace('primary=scope','primary=PRIVATE-SECRET')],{status:'NOT_CAPTURED',first:null,last:null}],
 [job,[a.replace('menu/01-main-menu','foreign/01-main-menu')],{status:'NOT_CAPTURED',first:null,last:null}],
 [{steps:[{...capture,conclusion:null}]},[a],{status:'NOT_VERIFIED',first:null,last:null}],
 [job,['UNKNOWN: no bounded startup diagnostic captured'],{status:'NOT_CAPTURED',first:null,last:null}]
 ];
 for(const [j,l,expected] of cases){const actual=startupObservations(j,l);if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error('Diagnostic fixture failure: '+JSON.stringify(actual));}
 // Verify the integration with full log parsing, excluding shell command echoes.
 const report=auditAndroidJob(job,['\x1b[36;1m'+a+'\x1b[0m',b].join('\n'));
 if(report.startupDiagnostic.first!==null||report.startupDiagnostic.last!==last||report.publication!=='NOT_SCHEDULED'||report.rootCause!=='NOT_ESTABLISHED')throw Error('Diagnostic integration fixture failed');
 return cases.length+1;
}

if(process.argv[2]==='--android-job'){
 if(process.argv.length!==5)throw Error('Usage: --android-job job.json job.log');
 const report=auditAndroidJob(JSON.parse(readFileSync(process.argv[3],'utf8')),readFileSync(process.argv[4],'utf8'));
 console.log(JSON.stringify(report,null,2));
 if(report.ui!=='PASS')process.exitCode=1;
}else if(process.argv[2]==='--self-test'){
 console.log('Preflight fixture self-tests passed: '+selfTest());
 console.log('Android evidence fixture self-tests passed: '+selfTestAndroidJob());
 console.log('Startup diagnostic fixtures passed: '+selfTestDiagnosticEvidence());
 console.log('Startup rejection classification fixtures passed: '+selfTestStartupRejection());
 console.log('Process restart evidence fixtures passed: '+selfTestProcessRestart());
}else{
 const root=resolve(process.argv[2]??'.');
 const read=p=>readFileSync(resolve(root,p),'utf8');
 const wrapperPath='mobile/native_p02_review_app.js';
 const checks=auditEntrypoint({pkg:JSON.parse(read('package.json')),app:JSON.parse(read('app.json')),entry:read('mobile/index.js'),wrapper:existsSync(resolve(root,wrapperPath))?read(wrapperPath):undefined,phone:read('mobile/PhonePanel.js'),guide:read('mobile/opening_guide.mjs'),street:read('mobile/streethop.mjs')});
 for(const c of checks)console.log((c.pass?'PASS ':'REVIEW ')+c.id);
 console.log(checks.filter(c=>c.pass).length+'/'+checks.length+' isolated-review source checks passed; not runtime acceptance.');
 if(checks.some(c=>!c.pass))process.exitCode=1;
}
