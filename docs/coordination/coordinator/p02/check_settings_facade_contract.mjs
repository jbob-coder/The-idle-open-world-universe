// P02 independent API compatibility regression, injected native/SQLite/import ports only.
// Node reproduction: pass seven source paths in order, from exact candidate checkout.
// No database/filesystem operations except reading pinned source files.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const paths=["mobile/native_p02_review_app.js","mobile/ui_preferences_bootstrap_candidate.mjs","mobile/player_preferences.mjs","mobile/opening_guide.mjs","mobile/ui_preferences_import_candidate.mjs","mobile/check_full_app_admission_review.mjs","mobile/index.js"];
const hashes=["7f1456857b10c91a99f3d85bade3a018897709d6","aa57d5bd7c83ad07a02719386c0db8a5b5b04485","0eff43466e5a2b24c2961396cef319958130c7d3","8df1d5c5dc4a5fb72aa01df02a7ba026364f17c1","027dddd6a6cf791c81e7837202a63cefcd8e069d","f63a5daa5ff3db18d660577bd26a4facab02491f","651b3c77e041ae8b8b0c05951a325c7d7ab25bad"];
function run(sources){
 const [appSource,bootSource,prefsSource,guideSource,importSource,admissionSource,indexSource]=sources;
 const compile=(s,n,ports={})=>new Function(...Object.keys(ports),s.replace(/^import .*;\n/gm,'').replace(/^export /gm,'')+'\nreturn '+n)(...Object.values(ports));
 const prefs=compile(prefsSource,'{DEFAULT_PREFS,validatePrefs,readPrefs,changePrefs}');
 const GUIDE_KEY=compile(guideSource,'GUIDE_KEY',{currentMovementChoices:()=>[]});
 const {UI_SETTINGS_DB,UI_PREF_KEY}=compile(importSource,'{UI_SETTINGS_DB,UI_PREF_KEY}',{validatePrefs:prefs.validatePrefs,GUIDE_KEY});
 const needle="settings:()=>authority()&&settings?.state()==='ready'?settings:null";
 if(appSource.split(needle).length!==2)throw Error('unexpected app source');
 if(!admissionSource.includes('settings.close();const cold=')||!admissionSource.includes('cold.settings().close()'))throw Error('integrated close contract changed');
 if(!indexSource.includes('store.setItemSync(')||!indexSource.includes('store.getItemSync('))throw Error('UI contract changed');
 const guard="if(!authority())throw Error('settings authority lost');";
 const proposed=close=>appSource.replace(needle,"settings:()=>authority()&&settings?.state()==='ready'?Object.freeze({getItemSync:(...args)=>{"+guard+"return settings.getItemSync(...args);},setItemSync:(...args)=>{"+guard+"return settings.setItemSync(...args);}"+(close?",close:()=>{"+guard+"return settings.close();}":"")+"}):null");
 const denied=fn=>{try{fn();return false;}catch{return true;}};
 function setup(source,failClose=false){
  let proof=true,closed=false,tx=false,reads=0,writes=0,closes=0;
  const root='/fixture',directory=root+'/SQLite',target=directory+'/'+UI_SETTINGS_DB,uri='file://'+root+'/';
  const existing=new Set([directory,target]),rows=new Map();
  const port=p=>({info:()=>({uri:'file://'+p,exists:existing.has(p),size:4096}),create:()=>existing.add(p)});
  const db={execSync(s){if(s==='BEGIN IMMEDIATE')tx=true;if(s==='COMMIT'||s==='ROLLBACK')tx=false;},
   getFirstSync(s,key){reads++;if(closed)throw Error('closed');if(s==='PRAGMA database_list')return {name:'main',file:target};if(s==='PRAGMA journal_mode')return {journal_mode:'delete'};if(s==='PRAGMA synchronous')return {synchronous:3};if(s.startsWith('SELECT value'))return rows.has(key)?{kind:'text',value:rows.get(key)}:null;throw Error('unexpected query '+s);},
   runSync(s,key,value){writes++;if(closed)throw Error('closed');rows.set(key,value);return {changes:1};},
   isInTransactionSync:()=>tx,closeSync(){closes++;if(failClose)throw Error('close failure');closed=true;}};
  const SQLite={defaultDatabaseDirectory:directory,openDatabaseSync:()=>db,deserializeDatabaseSync(){throw Error('snapshot unexpected');}};
  const boot=compile(bootSource,'createUiPreferencesBootstrap',{importUiPreferences(){},UI_SETTINGS_DB,UI_PREF_KEY,validatePrefs:prefs.validatePrefs,GUIDE_KEY});
  const app=compile(source,'getP02ReviewApp',{Platform:{OS:'android'},Paths:{document:{uri}},SQLite,__DEV__:false,isolatedReviewScope:()=>true,reviewScopeEvidence:()=> 'fixture',proveReviewDocumentUri:()=>proof?uri:null,createAndroidPlatformComposition:opts=>{opts.preparePreferences({assertExclusive:opts.assertLegacyRetired,assertSourceAbsent:()=>true,sourceMode:'absent'});return {};},createAndroidUiPreferences:opts=>boot({...opts,sqlite:SQLite,fileFor:port,directoryFor:port}),createP02UiController:()=>({})})();
  return {app,rows,lose:()=>{proof=false;},restore:()=>{proof=true;},counts:()=>[reads,writes,closes],closed:()=>closed};
 }
 const results=[];
 for(const [variant,source] of [['raw',appSource],['read-write-only',proposed(false)],['guarded-close',proposed(true)]]){
  const check=(label,ok)=>results.push({variant,label,ok:!!ok});
  const good=setup(source),s=good.app.settings();
  const first=JSON.stringify(prefs.DEFAULT_PREFS),second=JSON.stringify(prefs.changePrefs(prefs.DEFAULT_PREFS,{textSize:20}));
  s.setItemSync(UI_PREF_KEY,first);check('valid preference roundtrip',prefs.readPrefs(s.getItemSync(UI_PREF_KEY)).textSize===18);
  const before=good.counts();check('invalid preference rejected before SQL',denied(()=>s.setItemSync(UI_PREF_KEY,'{"textSize":99}'))&&JSON.stringify(before)===JSON.stringify(good.counts()));
  s.setItemSync(GUIDE_KEY,'dismissed');check('guide preference roundtrip',s.getItemSync(GUIDE_KEY)==='dismissed');
  check('bootstrap prepare not exposed',typeof s.prepare==='undefined');
  const normalClose=typeof s.close==='function'&&!denied(()=>s.close());check('existing integrated normal close contract',normalClose&&good.closed()&&good.app.settings()===null);
  check('closed handle cannot read',denied(()=>s.getItemSync(UI_PREF_KEY)));
  const lost=setup(source),stale=lost.app.settings();stale.setItemSync(UI_PREF_KEY,first);lost.lose();
  const prior=lost.counts();check('unobserved proof loss denies retained read',denied(()=>stale.getItemSync(UI_PREF_KEY)));
  check('proof loss denies retained write',denied(()=>stale.setItemSync(UI_PREF_KEY,second)));
  check('proof loss denies retained close',typeof stale.close==='function'&&denied(()=>stale.close()));
  check('no SQL or close after proof loss',JSON.stringify(lost.counts())===JSON.stringify(prior));
  check('stored preference unchanged',lost.rows.get(UI_PREF_KEY)===first);
  lost.restore();check('restored proof cannot reacquire',lost.app.settings()===null);
  check('restored proof cannot use retained handle',denied(()=>stale.getItemSync(UI_PREF_KEY)));
  const failed=setup(source,true),f=failed.app.settings();
  check('close failure blocks further use',typeof f.close==='function'&&denied(()=>f.close())&&failed.app.settings()===null&&denied(()=>f.getItemSync(UI_PREF_KEY)));
 }
 return results;
}
const args=process.argv.slice(2);
if(args.length!==0&&args.length!==paths.length)throw Error('Pass all seven source paths or run from candidate root');
const sources=(args.length?args:paths).map(p=>readFileSync(p,'utf8'));
for(let i=0;i<sources.length;i++){const s=sources[i],hash=createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');if(hash!==hashes[i])throw Error('Source blob mismatch: '+paths[i]);}
const results=run(sources);
for(const row of results)console.log(JSON.stringify(row));
for(const variant of ['raw','read-write-only','guarded-close'])console.log(variant,results.filter(x=>x.variant===variant&&x.ok).length+'/'+results.filter(x=>x.variant===variant).length);
if(results.filter(x=>x.variant==='guarded-close'&&x.ok).length!==14)throw Error('guarded closure regression');
