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

if(process.argv[2]==='--self-test'){
 console.log('Preflight fixture self-tests passed: '+selfTest());
}else{
 const root=resolve(process.argv[2]??'.');
 const read=p=>readFileSync(resolve(root,p),'utf8');
 const wrapperPath='mobile/native_p02_review_app.js';
 const checks=auditEntrypoint({pkg:JSON.parse(read('package.json')),app:JSON.parse(read('app.json')),entry:read('mobile/index.js'),wrapper:existsSync(resolve(root,wrapperPath))?read(wrapperPath):undefined,phone:read('mobile/PhonePanel.js'),guide:read('mobile/opening_guide.mjs'),street:read('mobile/streethop.mjs')});
 for(const c of checks)console.log((c.pass?'PASS ':'REVIEW ')+c.id);
 console.log(checks.filter(c=>c.pass).length+'/'+checks.length+' isolated-review source checks passed; not runtime acceptance.');
 if(checks.some(c=>!c.pass))process.exitCode=1;
}
