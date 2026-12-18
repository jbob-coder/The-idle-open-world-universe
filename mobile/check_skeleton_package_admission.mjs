// Exact JS scope, bridge and app entrypoint test; injected SDK/proof/ports only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {P02_REVIEW_PACKAGE,SKELETON_REVIEW_PACKAGE,isolatedReviewScope,reviewScopeEvidence} from './p02_review_scope.mjs';
import {selectReviewDocumentUri} from '../modules/godseed-review-identity/scope.mjs';
const root=(pkg,alias='data')=>'/data/'+(alias==='data'?'data':'user/0')+'/'+pkg+'/files';
const sample=(pkg,alias='data')=>({os:'android',development:false,documentUri:'file://'+root(pkg,'user')+'/',databaseDirectory:root(pkg,alias)+'/SQLite'});
const proof=(pkg,alias='data')=>({canonicalRoot:root(pkg,alias),sqliteState:'absent'});
const body=p=>readFileSync(new URL(p,import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replace(/^export /gm,'');
test('same fixed private package proof only; old review remains admissible',()=>{
 for(const pkg of [P02_REVIEW_PACKAGE,SKELETON_REVIEW_PACKAGE]){
  for(const alias of ['data','user']){
   const input=sample(pkg,alias),p=proof(pkg,alias),uri='file://'+p.canonicalRoot+'/';
   assert.equal(selectReviewDocumentUri(input,p),uri);
   assert.equal(isolatedReviewScope({...input,documentUri:uri},pkg),true);
   assert.equal(isolatedReviewScope({...input,documentUri:uri},pkg===P02_REVIEW_PACKAGE?SKELETON_REVIEW_PACKAGE:P02_REVIEW_PACKAGE),false);
   assert.equal(selectReviewDocumentUri(input,proof(pkg,alias==='data'?'user':'data')),null);
   assert.equal(selectReviewDocumentUri({...input,development:true},p),null);
   assert.equal(selectReviewDocumentUri({...input,os:'ios'},p),null);
   assert.equal(selectReviewDocumentUri(input,{...p,sqliteState:'unknown'}),null);
   assert.equal(selectReviewDocumentUri(input,null),null);
  }
 }
 assert.equal(selectReviewDocumentUri(sample(P02_REVIEW_PACKAGE),proof(SKELETON_REVIEW_PACKAGE)),null);
 assert.equal(selectReviewDocumentUri(sample(SKELETON_REVIEW_PACKAGE),proof(P02_REVIEW_PACKAGE)),null);
 assert.equal(selectReviewDocumentUri(sample('com.godseed.preview'),proof('com.godseed.preview')),null);
 assert.equal(selectReviewDocumentUri({...sample(SKELETON_REVIEW_PACKAGE),documentUri:'file:///data/user/10/'+SKELETON_REVIEW_PACKAGE+'/files/'},proof(SKELETON_REVIEW_PACKAGE)),null);
});
test('actual application factory uses proven skeleton root for explicit opt-in only',()=>{
 const make=new Function('Platform','Paths','SQLite','isolatedReviewScope','reviewScopeEvidence','proveReviewDocumentUri','createAndroidPlatformComposition','createAndroidUiPreferences','createP02UiController','__DEV__',body('./native_p02_review_app.js')+'\nreturn getP02ReviewApp;');
 for(const pkg of [P02_REVIEW_PACKAGE,SKELETON_REVIEW_PACKAGE,'com.godseed.preview']){
  for(const alias of ['data','user']){
   let input=sample(pkg,alias),p=proof(pkg,alias),captures=[];
   const ports={get document(){return {uri:input.documentUri}}};
   const sdk={get defaultDatabaseDirectory(){return input.databaseDirectory}};
   const app=make({OS:'android'},ports,sdk,isolatedReviewScope,reviewScopeEvidence,x=>selectReviewDocumentUri(x,p),opts=>{captures.push(opts);return{}},()=>{throw Error('unexpected settings')},()=>({}),false)();
   assert.equal(captures.length,1);
   assert.equal(captures[0].enableSkeletonFeatureReview,pkg===SKELETON_REVIEW_PACKAGE);
   assert.equal(app.scope(),pkg!=='com.godseed.preview');
   if(pkg!=='com.godseed.preview'){
    p=null;assert.equal(app.scope(),false);
    p=proof(pkg,alias);assert.equal(app.scope(),false);
   }
  }
 }
});
test('manifest, exact build gate, Kotlin allowlist and historical denial aligned',()=>{
 const m=JSON.parse(readFileSync(new URL('../app.json',import.meta.url),'utf8'));
 const build=readFileSync(new URL('./build-preview-apk.sh',import.meta.url),'utf8');
 const kt=readFileSync(new URL('../modules/godseed-review-identity/android/src/main/java/expo/modules/godseedidentity/ReviewIdentity.kt',import.meta.url),'utf8');
 const native=readFileSync(new URL('./native_platform_composition_candidate.js',import.meta.url),'utf8');
 assert.equal(m.expo.android.package,SKELETON_REVIEW_PACKAGE);assert.equal(m.expo.android.allowBackup,false);
 assert.ok(build.includes("package: name='"+SKELETON_REVIEW_PACKAGE+"'"));assert.ok(!build.includes("package: name='"+P02_REVIEW_PACKAGE+"'"));
 assert.ok(kt.includes('const val PACKAGE = "'+P02_REVIEW_PACKAGE+'"'));assert.ok(kt.includes('const val SKELETON_PACKAGE = "'+SKELETON_REVIEW_PACKAGE+'"'));
 assert.ok(kt.includes('packageName !in listOf(PACKAGE, SKELETON_PACKAGE)'));
 assert.equal((native.match(/allowHistoricalClock:!enableSkeletonFeatureReview/g)||[]).length,2);
});
