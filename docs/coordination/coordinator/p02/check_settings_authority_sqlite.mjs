// Independent P02 characterization. Real Node SQLite + temporary files; injected native proof, platform, import and validators. No Expo/Android.
// Run from repository root: node docs/coordination/coordinator/p02/check_settings_authority_sqlite.mjs
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdtempSync,mkdirSync,openSync,closeSync,statSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const paths=process.argv.slice(2);
const files=paths.length===2?paths:['mobile/native_p02_review_app.js','mobile/ui_preferences_bootstrap_candidate.mjs'];
const [appSource,bootstrapSource]=files.map(p=>readFileSync(p,'utf8'));
const blob=s=>createHash('sha1').update(`blob ${Buffer.byteLength(s)}\0`).update(s).digest('hex');
assert.equal(blob(appSource),'7f1456857b10c91a99f3d85bade3a018897709d6');
assert.equal(blob(bootstrapSource),'aa57d5bd7c83ad07a02719386c0db8a5b5b04485');
const compile=(source,name,ports)=>new Function(...Object.keys(ports),source.replace(/^import .*;\n/gm,'').replace(/^export /gm,'')+'\nreturn '+name)(...Object.values(ports));
const key='pref',first=JSON.stringify({textSize:16}),second=JSON.stringify({textSize:20});
const needle="settings:()=>authority()&&settings?.state()==='ready'?settings:null";
const replacement="settings:()=>authority()&&settings?.state()==='ready'?Object.freeze({getItemSync:(...args)=>{if(!authority())throw Error('settings authority lost');return settings.getItemSync(...args);},setItemSync:(...args)=>{if(!authority())throw Error('settings authority lost');return settings.setItemSync(...args);}}):null";
assert.equal(appSource.split(needle).length,2);
const results=[];
const denied=fn=>{try{fn();return false;}catch{return true;}};
function run(variant,source){
 const root=mkdtempSync(join(tmpdir(),'godseed-settings-'));const directory=join(root,'SQLite');const dbname='GodseedUiPreferences';const file=join(directory,dbname);const handles=[];let validProof=true;let dbReads=0,dbWrites=0;
 try{
  const uri='file://'+root+'/';
  const f=(path,isDirectory)=>({info(){try{const st=statSync(path);return {uri:'file://'+path,exists:true,size:st.size};}catch(e){if(e.code==='ENOENT')return {uri:'file://'+path,exists:false};throw e;}},create(){if(isDirectory)mkdirSync(path);else closeSync(openSync(path,'wx'));}});
  const SQLite={defaultDatabaseDirectory:directory,deserializeDatabaseSync(){throw Error('unexpected snapshot');},openDatabaseSync(name){const d=new DatabaseSync(join(directory,name));handles.push(d);return {execSync:s=>d.exec(s),getFirstSync(s,...args){dbReads++;return d.prepare(s).get(...args)??null;},getAllSync:(s,...args)=>d.prepare(s).all(...args),runSync(s,...args){dbWrites++;return d.prepare(s).run(...args);},isInTransactionSync:()=>d.isTransaction,closeSync:()=>{d.close();handles.splice(handles.indexOf(d),1);}};}};
  const bootstrap=compile(bootstrapSource,'createUiPreferencesBootstrap',{importUiPreferences(){},UI_SETTINGS_DB:dbname,UI_PREF_KEY:key,validatePrefs:v=>Number.isInteger(v.textSize),GUIDE_KEY:'guide'});
  const app=compile(source,'getP02ReviewApp',{Platform:{OS:'android'},Paths:{document:{uri}},SQLite,__DEV__:false,isolatedReviewScope:()=>true,reviewScopeEvidence:()=> 'fixture',proveReviewDocumentUri:()=>validProof?uri:null,createAndroidPlatformComposition:opts=>{opts.preparePreferences({assertExclusive:opts.assertLegacyRetired,assertSourceAbsent:()=>true,sourceMode:'absent'});return {};},createAndroidUiPreferences:opts=>bootstrap({...opts,sqlite:SQLite,fileFor:p=>f(p,false),directoryFor:p=>f(p,true)}),createP02UiController:()=>({})})();
  const stale=app.settings();assert.ok(stale,'bootstrap did not reach ready');
  const check=(label,ok)=>results.push({variant,label,ok:!!ok});
  stale.setItemSync(key,first);check('authorized write/read',stale.getItemSync(key)===first);
  validProof=false;check('native denial latched',app.scope()===false);check('new handle refused',app.settings()===null);
  const before=[dbReads,dbWrites];check('retained read denied',denied(()=>stale.getItemSync(key)));check('retained write denied',denied(()=>stale.setItemSync(key,second)));
  check('no SQL after denial',dbReads===before[0]&&dbWrites===before[1]);
  const verify=new DatabaseSync(file,{readOnly:true});try{check('disk value unchanged',verify.prepare('SELECT value FROM storage WHERE key=?').get(key)?.value===first);}finally{verify.close();}
  validProof=true;check('restored proof remains denied',app.scope()===false&&app.settings()===null);
  check('restored proof retained read denied',denied(()=>stale.getItemSync(key)));check('restored proof retained write denied',denied(()=>stale.setItemSync(key,second)));
 }finally{for(const d of handles)d.close();rmSync(root,{recursive:true,force:true});}
}
run('baseline',appSource);run('proposed-facade',appSource.replace(needle,replacement));
for(const result of results)console.log(JSON.stringify(result));
for(const name of ['baseline','proposed-facade']){const rows=results.filter(r=>r.variant===name);console.log(`${name}: ${rows.filter(r=>r.ok).length}/${rows.length}`);}
assert.equal(results.filter(r=>r.variant==='baseline'&&r.ok).length,4);
assert.equal(results.filter(r=>r.variant==='proposed-facade'&&r.ok).length,10);
console.log('Expected failure characterization and proposed correction confirmed.');
