// Strict acceptance of supplied application source: no in-memory source correction.
// Adapted from check_settings_close_sqlite.mjs, blob 96c6198bfafacf4fe1d28cd5febf8240f6e01cf9.
// Actual disposable SQLite; native proof/platform/importer/validator injected.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdtempSync,mkdirSync,openSync,closeSync,statSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const paths=process.argv.slice(2);
assert.equal(paths.length,3,'usage: node check_settings_adopted.mjs APP BOOT EXPECTED_APP_BLOB');
const [app,boot]=paths.slice(0,2).map(p=>readFileSync(p,'utf8'));
const blob=s=>createHash('sha1').update(`blob ${Buffer.byteLength(s)}\0`).update(s).digest('hex');
assert.match(paths[2],/^[0-9a-f]{40}$/);
assert.equal(blob(app),paths[2],'application source mismatch');
assert.equal(blob(boot),'aa57d5bd7c83ad07a02719386c0db8a5b5b04485','bootstrap source mismatch');
const compile=(s,n,p)=>new Function(...Object.keys(p),s.replace(/^import .*;\n/gm,'').replace(/^export /gm,'')+'\nreturn '+n)(...Object.values(p));
const key='pref',value='{"textSize":18}',dbName='prefs.db';
const throws=fn=>{try{fn();return false;}catch{return true;}};
function fixture(source,scenario){
 const root=mkdtempSync(join(tmpdir(),'godseed-close-')),dir=join(root,'SQLite'),uri='file://'+root+'/',handles=new Set();
 let proof=true,closeFault=false,closes=0,sql=0;const rows={};
 const f=(p,d)=>({info(){try{return {uri:'file://'+p,exists:true,size:statSync(p).size};}catch(e){if(e.code==='ENOENT')return {uri:'file://'+p,exists:false};throw e;}},create(){if(d)mkdirSync(p);else closeSync(openSync(p,'wx'));}});
 const sqlite={defaultDatabaseDirectory:dir,deserializeDatabaseSync(){throw Error('unused');},openDatabaseSync(name){const db=new DatabaseSync(join(dir,name));handles.add(db);return {execSync(s){sql++;db.exec(s);},getFirstSync(s,...p){sql++;return db.prepare(s).get(...p)??null;},getAllSync(s,...p){sql++;return db.prepare(s).all(...p);},runSync(s,...p){sql++;return db.prepare(s).run(...p);},isInTransactionSync:()=>db.isTransaction,closeSync(){closes++;if(closeFault)throw Error('injected close failure before physical close');db.close();handles.delete(db);}};}};
 const bootstrap=compile(boot,'createUiPreferencesBootstrap',{importUiPreferences(){},UI_SETTINGS_DB:dbName,UI_PREF_KEY:key,validatePrefs:p=>Number.isInteger(p.textSize),GUIDE_KEY:'guide'});
 const make=()=>compile(source,'getP02ReviewApp',{Platform:{OS:'android'},Paths:{document:{uri}},SQLite:sqlite,__DEV__:false,isolatedReviewScope:()=>true,reviewScopeEvidence:()=> 'fixture',proveReviewDocumentUri:()=>proof?uri:null,createAndroidPlatformComposition:o=>{o.preparePreferences({assertExclusive:o.assertLegacyRetired,assertSourceAbsent:()=>true,sourceMode:'absent'});return {};},createAndroidUiPreferences:o=>bootstrap({...o,sqlite,fileFor:p=>f(p,false),directoryFor:p=>f(p,true)}),createP02UiController:()=>({})})();
 try{
  const a=make(),s=a.settings();assert.ok(s);s.setItemSync(key,value);assert.equal(s.getItemSync(key),value);
  rows.noRawPrepare=typeof s.prepare==='undefined';
  if(scenario==='normal'){
   let success=false;try{if(typeof s.close==='function'){s.close();success=true;}}catch{}
   rows.authorizedClose=success&&closes===1&&handles.size===0;
   rows.noNewHandle=a.settings()===null;
   rows.staleReadRefused=throws(()=>s.getItemSync(key));
   if(success){const next=make(),store=next.settings();rows.coldReopen=store?.getItemSync(key)===value;store.close();}else rows.coldReopen=false;
  }else if(scenario==='loss'){
   proof=false;assert.equal(a.scope(),false);const before=[closes,sql];
   // Test access before close; closing the raw DB could mask a stale read/write defect.
   rows.staleReadDenied=throws(()=>s.getItemSync(key));rows.staleWriteDenied=throws(()=>s.setItemSync(key,'{"textSize":24}'));
   proof=true;
   rows.restoredProofStillDenied=a.scope()===false;
   rows.restoredReadDenied=throws(()=>s.getItemSync(key));
   rows.restoredWriteDenied=throws(()=>s.setItemSync(key,'{"textSize":32}'));
   rows.deniedClose=typeof s.close==='function'&&throws(()=>s.close())&&closes===before[0];
   rows.noNativeClose=closes===before[0];
   rows.noSql=sql===before[1];
   const db=new DatabaseSync(join(dir,dbName),{readOnly:true});try{rows.diskRetained=db.prepare('SELECT value FROM storage WHERE key=?').get(key).value===value;}finally{db.close();}
  }else{
   closeFault=true;const before=closes;
   rows.failedCloseReported=typeof s.close==='function'&&throws(()=>s.close())&&closes===before+1;
   rows.failedCloseBlocksNew=a.settings()===null;
   rows.failedCloseBlocksStale=throws(()=>s.getItemSync(key));
   rows.failedCloseHandleRetained=handles.size===1;
  }
  return rows;
 }finally{for(const d of handles)d.close();rmSync(root,{recursive:true,force:true});}
}
const rows=Object.fromEntries(['normal','loss','fault'].flatMap(sc=>Object.entries(fixture(app,sc)).map(([k,v])=>[sc+'.'+k,v])));
const expected=['normal.noRawPrepare','normal.authorizedClose','normal.noNewHandle','normal.staleReadRefused','normal.coldReopen','loss.noRawPrepare','loss.deniedClose','loss.noNativeClose','loss.staleReadDenied','loss.staleWriteDenied','loss.restoredProofStillDenied','loss.restoredReadDenied','loss.restoredWriteDenied','loss.noSql','loss.diskRetained','fault.noRawPrepare','fault.failedCloseReported','fault.failedCloseBlocksNew','fault.failedCloseBlocksStale','fault.failedCloseHandleRetained'];
assert.deepEqual(Object.keys(rows).sort(),expected.slice().sort(),'required test inventory mismatch');
const failed=expected.filter(k=>rows[k]!==true);
console.log(JSON.stringify({application_blob:blob(app),bootstrap_blob:blob(boot),pass:expected.length-failed.length,total:expected.length,failed}));
assert.deepEqual(failed,[],'supplied source failed settings acceptance');
