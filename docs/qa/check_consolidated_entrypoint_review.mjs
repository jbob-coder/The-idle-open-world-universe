// GODSEED M0 preflight: review-only direct-entrypoint source checks, 2026-12-09.
// Run: node docs/qa/check_consolidated_entrypoint_review.mjs [checkout root]
// Self-test: node docs/qa/check_consolidated_entrypoint_review.mjs --self-test
// Exit 1 on unmet selected wiring checks. No database, APK, runtime or device writes.
// This deliberately checks the agreed direct-import architecture and current
// single-line import style. It is NOT a JS parser, complete import graph,
// proof of call execution, package retirement, authority, or Android readiness.
// If the editor adopts a different legitimate architecture, revise the check
// with evidence instead of introducing unused imports just to pass.
// Preserve package identity and saves; never infer writer exclusion from this gate.
// Prior exact-source audit (V8): P02 92c58394 2/9, #317 f368cdfe 3/9.
// Both are expected RED until the existing designated integration editor adopts
// the unified native factory, isolated settings, and paired navigation modules.
// No new production dependencies; no automatic CI or build.
//
// Continuation prompt: before a build, verify actual package main and entrypoint,
// remove reachable old writer paths, review the native lifecycle and scope of
// retirement, adopt coupled files atomically, run existing native regression
// and actual Android fresh/continue/close tests. Use this preflight only to catch
// obvious wiring mistakes. Revisit previous decisions when source changes.
// Report actual evidence and limitations in existing #108 and #316; avoid a
// parallel host or new tracking system. Independent review remains mandatory.

import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';

function auditEntrypoint({pkg,app,entry,phone,guide,street}){
 const imports=s=>[...s.matchAll(/^\s*import\s+(?:[^;'"\n]+?\s+from\s+)?['"]([^'"\n]+)['"]/gm)].map(x=>x[1]);
 const has=(xs,stem)=>xs.some(x=>x===stem||x===stem+'.js'||x===stem+'.mjs');
 const e=imports(entry), p=imports(phone), g=imports(guide);
 const checks=[
 ['package-entry',pkg.main==='mobile/index.js'],
 ['package-id',app.expo?.android?.package==='com.godseed.preview'],
 ['unified-native-factory',has(e,'./native_platform_composition_candidate')],
 ['isolated-settings-factory',has(e,'./native_ui_preferences_candidate')],
 ['no-default-kv-import',!has(e,'expo-sqlite/kv-store')],
 ['no-old-native-writer-import',!has(e,'./native_preview_store')&&!has(e,'./native_fresh_v4_review')],
 ['no-old-pending-journal-import',!has(e,'./pending_action_journal')],
 ['no-retired-map-import',!has(p,'./ApprovedMapPanel')],
 ['coupled-guide-dependency',has(g,'./streethop')&&/\bimport\s*\{\s*currentMovementChoices\s*\}/.test(guide)&&/^export\s+function\s+currentMovementChoices\s*\(/m.test(street)]
 ];return checks.map(([id,pass])=>({id,pass}));
}
function selfTest(){
 const fixture={pkg:{main:'mobile/index.js'},app:{expo:{android:{package:'com.godseed.preview'}}},entry:"import {createAndroidPlatformComposition} from './native_platform_composition_candidate.js';\nimport {createAndroidUiPreferences} from './native_ui_preferences_candidate.js';",phone:"",guide:"import {currentMovementChoices} from './streethop.mjs';",street:"export function currentMovementChoices(view){}"};
 const failed=x=>auditEntrypoint(x).filter(c=>!c.pass).map(c=>c.id);
 const cases=[
 [fixture,[]],
 [{...fixture,entry:fixture.entry+"\nimport Storage from 'expo-sqlite/kv-store';"},['no-default-kv-import']],
 [{...fixture,entry:fixture.entry+"\nimport {openNativePreview} from './native_preview_store';"},['no-old-native-writer-import']],
 [{...fixture,street:"export function projectStreetHop(){}"},['coupled-guide-dependency']],
 [{...fixture,phone:"import {ApprovedMapPanel} from './ApprovedMapPanel';"},['no-retired-map-import']],
 [{...fixture,pkg:{main:'other.js'}},['package-entry']],
 [{...fixture,entry:"// "+fixture.entry},['unified-native-factory']]
 ];
 for(const [input,expected] of cases){if(JSON.stringify(failed(input))!==JSON.stringify(expected))throw Error("preflight self-test failed: "+JSON.stringify({expected,actual:failed(input)}));}
 return cases.length;
}

if(process.argv[2]==='--self-test'){
 console.log('Preflight fixture self-tests passed: '+selfTest());
}else{
 const root=resolve(process.argv[2]??'.');
 const read=p=>readFileSync(resolve(root,p),'utf8');
 const checks=auditEntrypoint({pkg:JSON.parse(read('package.json')),app:JSON.parse(read('app.json')),entry:read('mobile/index.js'),phone:read('mobile/PhonePanel.js'),guide:read('mobile/opening_guide.mjs'),street:read('mobile/streethop.mjs')});
 for(const c of checks)console.log((c.pass?'PASS ':'REVIEW ')+c.id);
 console.log(checks.filter(c=>c.pass).length+'/'+checks.length+' direct source checks passed; not runtime acceptance.');
 if(checks.some(c=>!c.pass))process.exitCode=1;
}
