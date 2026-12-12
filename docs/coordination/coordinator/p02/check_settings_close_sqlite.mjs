// Independent review: actual app and bootstrap source, real disposable Node SQLite.
// Injected native proof, platform, importer and validator; not Android or full-app gate.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdtempSync,mkdirSync,openSync,closeSync,statSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const paths=process.argv.slice(2);assert.ok(paths.length===0||paths.length===2);
const [app,boot]=(paths.length?paths:['mobile/native_p02_review_app.js','mobile/ui_preferences_bootstrap_candidate.mjs']).map(p=>readFileSync(p,'utf8'));
const blob=s=>createHash('sha1').update(`blob ${Buffer.byteLength(s)}\0`).update(s).digest('hex');
assert.equal(blob(app),'7f1456857b10c91a99f3d85bade3a018897709d6');
assert.equal(blob(boot),'aa57d5bd7c83ad07a02719386c0db8a5b5b04485');
const compile=(s,n,p)=>new Function(...Object.keys(p),s.replace(/^import .*;\n/gm,'').replace(/^export /gm,'')+'\nreturn '+n)(...Object.values(p));
const needle="settings:()=>authority()&&settings?.state()==='ready'?settings:null";
assert.equal(app.split(needle).length,2);
const facade=methods=>"settings:()=>authority()&&settings?.state()==='ready'?Object.freeze({"+methods.map(m=>`${m}:(...args)=>{if(!authority())throw Error('settings authority lost');return settings.${m}(...args);}`).join(',')+"}):null";
const variants={raw:app,readWrite:app.replace(needle,facade(['getItemSync','setItemSync'])),guarded:app.replace(needle,facade(['getItemSync','setItemSync','close']))};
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
   rows.deniedClose=typeof s.close==='function'&&throws(()=>s.close())&&closes===before[0];
   rows.noNativeClose=closes===before[0];
   rows.staleReadDenied=throws(()=>s.getItemSync(key));rows.staleWriteDenied=throws(()=>s.setItemSync(key,'{"textSize":24}'));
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
for(const [name,source] of Object.entries(variants)){
 const rows=Object.fromEntries(['normal','loss','fault'].flatMap(sc=>Object.entries(fixture(source,sc)).map(([k,v])=>[sc+'.'+k,v])));const pass=Object.values(rows).filter(Boolean).length,total=Object.keys(rows).length;console.log(JSON.stringify({name,pass,total,failed:Object.keys(rows).filter(k=>!rows[k])}));if(name==='guarded')assert.equal(pass,total);else assert.ok(pass<total);
}
