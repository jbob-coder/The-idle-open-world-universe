import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {isolatedReviewScope,P02_REVIEW_PACKAGE,SKELETON_REVIEW_PACKAGE} from './p02_review_scope.mjs';
const root=fileURLToPath(new URL('..',import.meta.url)),load=p=>readFileSync(resolve(root,p),'utf8');
test('actual build configuration matches its explicit isolated review contract',()=>{
 const config=JSON.parse(load('app.json')),pkg=JSON.parse(load('package.json'));
 const historical=JSON.parse(load('mobile/p02-review-build-contract.json')),skeleton=JSON.parse(load('mobile/skeleton-review-build-contract.json'));
 const expected=new Map([[P02_REVIEW_PACKAGE,historical],[SKELETON_REVIEW_PACKAGE,skeleton]]);
 assert.equal(historical.androidPackage,P02_REVIEW_PACKAGE);assert.equal(skeleton.androidPackage,SKELETON_REVIEW_PACKAGE);
 assert.equal(historical.emulatorAcceptance,'tools/check_p02_android_review.py');
 assert.equal(skeleton.emulatorAcceptance,'tools/check_godseed_ui09_smoke.py');
 assert.equal(skeleton.skeletonFeatureReview,true);assert.notEqual(historical.skeletonFeatureReview,true);
 const contract=expected.get(config.expo.android.package);assert.ok(contract,'unsupported review manifest package');
 assert.equal(config.expo.android.package,contract.androidPackage);assert.equal(config.expo.android.allowBackup,false);
 assert.equal(pkg.main,contract.entrypoint);assert.equal(contract.scope,'isolated-review-only');
 assert.equal(contract.requireDeviceAcceptance,true);assert.equal(contract.historicalPackagesDenied,true);
 assert.equal(contract.allowBackup,false);assert.equal(contract.normalExitOnly,true);
 assert.deepEqual(contract.reviewAbis,['arm64-v8a','x86_64']);assert.ok(existsSync(resolve(root,contract.emulatorAcceptance)));
 const build=load('mobile/build-preview-apk.sh');assert.ok(build.includes("package: name='"+contract.androidPackage+"'"),'build package check must match selected contract');
});
test('both review packages require their own exact document and database roots',()=>{
 for(const pkg of [P02_REVIEW_PACKAGE,SKELETON_REVIEW_PACKAGE]){
  const other=pkg===P02_REVIEW_PACKAGE?SKELETON_REVIEW_PACKAGE:P02_REVIEW_PACKAGE;
  for(const prefix of ['/data/user/0/','/data/data/']){
   const dir=prefix+pkg+'/files',valid={os:'android',development:false,documentUri:'file://'+dir+'/',databaseDirectory:dir+'/SQLite'};
   assert.equal(isolatedReviewScope(valid,pkg),true);
   assert.equal(isolatedReviewScope(valid,other),false);
   assert.equal(isolatedReviewScope({...valid,databaseDirectory:prefix+other+'/files/SQLite'}),false);
   assert.equal(isolatedReviewScope({...valid,development:true},pkg),false);
  }
 }
});
test('review scope refuses historical package, Expo Go, development and wrong native paths',()=>{
 const dir='/data/user/0/'+P02_REVIEW_PACKAGE+'/files',valid={os:'android',development:false,documentUri:'file://'+dir+'/',databaseDirectory:dir+'/SQLite'};
 assert.equal(isolatedReviewScope(valid),true);
 const alias='/data/data/'+P02_REVIEW_PACKAGE+'/files';assert.equal(isolatedReviewScope({...valid,documentUri:'file://'+alias+'/',databaseDirectory:alias+'/SQLite'}),true);
 for(const patch of [{os:'ios'},{development:true},{development:undefined},{databaseDirectory:dir+'/other'},{documentUri:'file:///data/user/0/com.godseed.preview/files/'},{documentUri:'file:///data/user/0/com.godseed.ui03v4review/files/'},{documentUri:'file:///data/user/0/host.exp.exponent/files/'},{documentUri:'file:///data/user/0/%GG'},{documentUri:'file://foreign'+dir},{documentUri:'file:///data/user/0/'+P02_REVIEW_PACKAGE+'/files/../files/'}])assert.equal(isolatedReviewScope({...valid,...patch}),false);
});
test('entrypoint reachable static modules exclude default KV and previous native writers',()=>{
 const seen=new Set(),forbidden=['native_preview_store','native_fresh_v4_review','fresh_v4_review_controller','expo-sqlite/kv-store'];
 function visit(path){if(seen.has(path))return;seen.add(path);const source=readFileSync(path,'utf8');
  for(const m of source.matchAll(/(?:^import[^\n]*?\bfrom\s*|^import\s*|^export[^\n]*?\bfrom\s*|\brequire\(\s*)['"]([^'"]+)['"]/gm)){
   const name=m[1];assert.ok(!forbidden.some(f=>name.includes(f)),'forbidden runtime dependency '+name);
   if(!name.startsWith('.'))continue;const target=resolve(dirname(path),name),found=[target,target+'.js',target+'.mjs',target+'.json'].find(existsSync);assert.ok(found,'unresolved local import '+name+' from '+path);
   if(['.js','.mjs'].includes(extname(found)))visit(found);
  }
 }
 visit(resolve(root,'mobile/index.js'));
 for(const name of ['../modules/godseed-review-identity/index.js','../modules/godseed-review-identity/scope.mjs','native_p02_review_app.js','p02_ui_controller.mjs','native_platform_composition_candidate.js','native_menu_inspection_candidate.mjs','native_ui_preferences_candidate.js','opening_guide.mjs','streethop.mjs'])assert.ok(seen.has(resolve(root,'mobile',name)),'missing runtime dependency '+name);
 const index=load('mobile/index.js');assert.match(index,/reviewRef.current=app.controller/);assert.match(index,/Retry initialization/);assert.doesNotMatch(index,/recoverCommittedClose\(/);assert.match(index,/actionRecovery.current=true/);
});
