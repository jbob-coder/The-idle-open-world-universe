// Review-only: actual Node SQLite, exact app/bootstrap/importer/validator/guide source.
// Run from candidate checkout with no arguments, or pass five exact source paths in order.
// Android proof and platform are injected; absent legacy source only. No real saves.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdtempSync,mkdirSync,openSync,closeSync,statSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const specs=[['mobile/native_p02_review_app.js','7f1456857b10c91a99f3d85bade3a018897709d6'],['mobile/ui_preferences_bootstrap_candidate.mjs','aa57d5bd7c83ad07a02719386c0db8a5b5b04485'],['mobile/ui_preferences_import_candidate.mjs','027dddd6a6cf791c81e7837202a63cefcd8e069d'],['mobile/player_preferences.mjs','0eff43466e5a2b24c2961396cef319958130c7d3'],['mobile/opening_guide.mjs','8df1d5c5dc4a5fb72aa01df02a7ba026364f17c1']];
const args=process.argv.slice(2);assert.ok(args.length===0||args.length===specs.length);
const [appSource,bootstrapSource,importSource,prefSource,guideSource]=specs.map(([p,expected],i)=>{const s=readFileSync(args[i]??p,'utf8');assert.equal(createHash('sha1').update(`blob ${Buffer.byteLength(s)}\0`).update(s).digest('hex'),expected,p);return s;});
const compile=(s,name,ports={})=>new Function(...Object.keys(ports),s.replace(/^import .*;\n/gm,'').replace(/^export /gm,'')+'\nreturn '+name)(...Object.values(ports));
const {validatePrefs,DEFAULT_PREFS}=compile(prefSource,'({validatePrefs,DEFAULT_PREFS})');
const GUIDE_KEY=compile(guideSource,'GUIDE_KEY');
const imports=compile(importSource,'({importUiPreferences,UI_SETTINGS_DB,UI_PREF_KEY,UI_IMPORT_KEY})',{validatePrefs,GUIDE_KEY});
const {UI_SETTINGS_DB,UI_PREF_KEY,UI_IMPORT_KEY}=imports;
const bootstrap=compile(bootstrapSource,'createUiPreferencesBootstrap',{...imports,validatePrefs,GUIDE_KEY});
const needle="settings:()=>authority()&&settings?.state()==='ready'?settings:null";
const replacement="settings:()=>authority()&&settings?.state()==='ready'?Object.freeze({getItemSync:(...args)=>{if(!authority())throw Error('settings authority lost');return settings.getItemSync(...args);},setItemSync:(...args)=>{if(!authority())throw Error('settings authority lost');return settings.setItemSync(...args);}}):null";
assert.equal(appSource.split(needle).length,2);
const results=[];const denied=fn=>{try{fn();return false;}catch{return true;}};
function run(variant,source){
 const root=mkdtempSync(join(tmpdir(),'godseed-real-prefs-')),directory=join(root,'SQLite'),file=join(directory,UI_SETTINGS_DB),uri='file://'+root+'/';
 const handles=[];let validProof=true,reads=0,writes=0;
 const initial=JSON.stringify({...DEFAULT_PREFS,textSize:16}),changed=JSON.stringify({...DEFAULT_PREFS,textSize:24});
 const check=(label,ok)=>results.push({variant,label,ok:!!ok});
 const f=(path,isDirectory)=>({info(){try{const st=statSync(path);return {uri:'file://'+path,exists:true,size:st.size};}catch(e){if(e.code==='ENOENT')return {uri:'file://'+path,exists:false};throw e;}},create(){if(isDirectory)mkdirSync(path);else closeSync(openSync(path,'wx'));}});
 const SQLite={defaultDatabaseDirectory:directory,deserializeDatabaseSync(){throw Error('snapshot not in scope');},openDatabaseSync(name){assert.equal(name,UI_SETTINGS_DB);const d=new DatabaseSync(join(directory,name));handles.push(d);return {execSync:s=>d.exec(s),getFirstSync(s,...args){reads++;return d.prepare(s).get(...args)??null;},getAllSync:(s,...args)=>d.prepare(s).all(...args),runSync(s,...args){writes++;return d.prepare(s).run(...args);},isInTransactionSync:()=>d.isTransaction,closeSync:()=>{d.close();handles.splice(handles.indexOf(d),1);}};}};
 const app=()=>compile(source,'getP02ReviewApp',{Platform:{OS:'android'},Paths:{document:{uri}},SQLite,__DEV__:false,isolatedReviewScope:()=>true,reviewScopeEvidence:()=> 'fixture',proveReviewDocumentUri:()=>validProof?uri:null,createAndroidPlatformComposition:opts=>{opts.preparePreferences({assertExclusive:opts.assertLegacyRetired,assertSourceAbsent:()=>true,sourceMode:'absent'});return {};},createAndroidUiPreferences:opts=>bootstrap({...opts,sqlite:SQLite,fileFor:p=>f(p,false),directoryFor:p=>f(p,true)}),createP02UiController:()=>({})})();
 const disk=key=>{const d=new DatabaseSync(file,{readOnly:true});try{return d.prepare('SELECT value FROM storage WHERE key=?').get(key)?.value;}finally{d.close();}};
 try{
  const a=app(),store=a.settings();assert.ok(store,'real importer/bootstrap not ready');
  check('real import marker',disk(UI_IMPORT_KEY)==='complete-v1');
  check('initial preferences and guide absent',store.getItemSync(UI_PREF_KEY)===null&&store.getItemSync(GUIDE_KEY)===null);
  store.setItemSync(UI_PREF_KEY,initial);check('valid preferences',store.getItemSync(UI_PREF_KEY)===initial);
  store.setItemSync(GUIDE_KEY,'dismissed');check('valid guide',store.getItemSync(GUIDE_KEY)==='dismissed');
  check('invalid preferences rejected',denied(()=>store.setItemSync(UI_PREF_KEY,JSON.stringify({textSize:17})))&&disk(UI_PREF_KEY)===initial);
  check('invalid guide rejected',denied(()=>store.setItemSync(GUIDE_KEY,'invalid'))&&disk(GUIDE_KEY)==='dismissed');
  check('no legacy database created',!existsSync(join(directory,'ExpoSQLiteStorage')));
  validProof=false;check('denial and new handle refused',a.scope()===false&&a.settings()===null);
  const before=[reads,writes];
  check('stale preferences read refused',denied(()=>store.getItemSync(UI_PREF_KEY)));
  check('stale preferences write refused',denied(()=>store.setItemSync(UI_PREF_KEY,changed)));
  check('stale guide read refused',denied(()=>store.getItemSync(GUIDE_KEY)));
  check('stale guide write refused',denied(()=>store.setItemSync(GUIDE_KEY,'dismissed')));
  check('no SQL after denial',reads===before[0]&&writes===before[1]);
  check('disk values preserved',disk(UI_PREF_KEY)===initial&&disk(GUIDE_KEY)==='dismissed');
  validProof=true;check('sticky denial after proof restoration',a.scope()===false&&a.settings()===null&&denied(()=>store.getItemSync(UI_PREF_KEY)));
  // Fixture owns these handles; orderly close simulates a new app lifetime, not Android process acceptance.
  for(const d of handles.splice(0))d.close();
  const reopened=app().settings();check('normal reopen retains values and marker',!!reopened&&reopened.getItemSync(UI_PREF_KEY)===initial&&reopened.getItemSync(GUIDE_KEY)==='dismissed'&&disk(UI_IMPORT_KEY)==='complete-v1');
 }finally{for(const d of handles)d.close();rmSync(root,{recursive:true,force:true});}
}
run('baseline',appSource);run('guarded',appSource.replace(needle,replacement));
for(const row of results)console.log(JSON.stringify(row));
for(const name of ['baseline','guarded']){const rows=results.filter(r=>r.variant===name);console.log(`${name}: ${rows.filter(r=>r.ok).length}/${rows.length}`);}
assert.equal(results.filter(r=>r.variant==='baseline'&&r.ok).length,8);
assert.equal(results.filter(r=>r.variant==='guarded'&&r.ok).length,16);
