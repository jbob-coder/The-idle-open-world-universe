// P02 closure contract characterization, actual app/bootstrap bodies with injected SQLite/file/native ports.
// Standalone Node recipe: node --input-type=module -e 'import {readFileSync as read} from "node:fs"; import {run} from "./check_settings_lifecycle.mjs"; console.log(run(...process.argv.slice(1).map(p=>read(p,"utf8"))))' APP BOOT FULL_GATE
// Not native SQLite or Android acceptance. Source identities recorded in README; use exact reviewed blobs.
export function run(appSource,bootSource,gateSource){
 const check=(v,m)=>{if(!v)throw Error(m)};
 const needle="settings:()=>authority()&&settings?.state()==='ready'?settings:null";
 check(appSource.split(needle).length===2,"app source drift");
 check(gateSource.includes("settings.close();const cold=")&&gateSource.includes("cold.settings().close();"),"full gate closure contract changed");
 const guard=(name)=>name+":(...args)=>{if(!authority())throw Error('settings authority lost');return settings."+name+"(...args);}";
 const substitute=names=>"settings:()=>authority()&&settings?.state()==='ready'?Object.freeze({"+names.map(guard).join(",")+"}):null";
 const compile=(source,name,ports)=>new Function(...Object.keys(ports),source.replace(/^import .*;\n/gm,'').replace(/^export /gm,'')+'\nreturn '+name)(...Object.values(ports));
 const denied=fn=>{try{fn();return false}catch{return true}};
 const uri="file:///fixture/",directory="/fixture/SQLite",dbname="GodseedUiPreferences",target=directory+"/"+dbname,key="pref";
 function setup(source){
  let proof=true,closed=false,tx=false,closeFault=false,reads=0,writes=0,closes=0;let value=null;
  const sqlite={defaultDatabaseDirectory:directory,deserializeDatabaseSync(){throw Error("unexpected deserialize")},openDatabaseSync(name){check(name===dbname,"wrong database");return {
   execSync(s){check(!closed,"closed db");check(s==="PRAGMA synchronous=EXTRA","unexpected exec "+s)},
   getFirstSync(s){check(!closed,"closed db");reads++;if(s==="PRAGMA database_list")return {name:"main",file:target};if(s==="PRAGMA journal_mode")return {journal_mode:"delete"};if(s==="PRAGMA synchronous")return {synchronous:3};if(s.startsWith("SELECT value"))return value===null?null:{value,kind:"text"};throw Error("unexpected query "+s)},
   runSync(s,k,v){check(!closed&&k===key,"bad write");writes++;value=v;return {changes:1}},
   isInTransactionSync(){check(!closed,"closed db");return tx},
   closeSync(){check(!closed,"double close");closes++;if(closeFault)throw Error("close acknowledgement failure");closed=true}
  }}};
  const bootstrap=compile(bootSource,"createUiPreferencesBootstrap",{importUiPreferences(){},UI_SETTINGS_DB:dbname,UI_PREF_KEY:key,validatePrefs:v=>Number.isInteger(v.textSize),GUIDE_KEY:"guide"});
  const info=p=>({info:()=>({uri:"file://"+p,exists:p===directory||p===target,size:p===target?1024:0})});
  const app=compile(source,"getP02ReviewApp",{Platform:{OS:"android"},Paths:{document:{uri}},SQLite:sqlite,__DEV__:false,isolatedReviewScope:()=>true,reviewScopeEvidence:()=>"fixture",proveReviewDocumentUri:()=>proof?uri:null,createAndroidPlatformComposition:opts=>{opts.preparePreferences({assertExclusive:opts.assertLegacyRetired,assertSourceAbsent:()=>true,sourceMode:"absent"});return {}},createAndroidUiPreferences:opts=>bootstrap({...opts,sqlite,fileFor:info,directoryFor:info}),createP02UiController:()=>({})})();
  const store=app.settings();check(store,"settings bootstrap did not become ready");
  return {app,store,lose:()=>{proof=false},restore:()=>{proof=true},setTx:v=>{tx=v},failClose:()=>{closeFault=true},stats:()=>({reads,writes,closes,closed,value})};
 }
 const results=[];
 const val=JSON.stringify({textSize:16});
 for(const [variant,source] of [["original",appSource],["read-write-only",appSource.replace(needle,substitute(["getItemSync","setItemSync"]))],["guarded-lifecycle",appSource.replace(needle,substitute(["getItemSync","setItemSync","close"]))]]){
  const add=(label,ok)=>results.push({variant,label,ok:!!ok});
  let f=setup(source);
  f.store.setItemSync(key,val);add("normal read/write",f.store.getItemSync(key)===val);
  add("raw prepare not exported",typeof f.store.prepare==="undefined");
  add("normal explicit close available",typeof f.store.close==="function");
  let normalClose=!denied(()=>f.store.close());add("normal close acknowledged",normalClose&&f.stats().closed&&f.stats().closes===1);
  add("closed store no longer acquirable",f.app.settings()===null);
  add("retained read after normal close denied",denied(()=>f.store.getItemSync(key)));
  f=setup(source);f.store.setItemSync(key,val);f.lose();let before=f.stats();
  add("retained read denies without prior scope call",denied(()=>f.store.getItemSync(key))&&f.stats().reads===before.reads);
  add("retained write denies",denied(()=>f.store.setItemSync(key,JSON.stringify({textSize:20})))&&f.stats().writes===before.writes);
  add("denied close does not touch native handle",denied(()=>f.store.close())&&f.stats().closes===before.closes);
  f.restore();add("restored proof stays denied",f.app.settings()===null&&denied(()=>f.store.getItemSync(key)));
  f=setup(source);f.setTx(true);add("unresolved transaction retains handle",denied(()=>f.store.close())&&!f.stats().closed&&f.stats().closes===0&&f.app.settings()===null);
  f=setup(source);f.failClose();add("close acknowledgement failure blocks reacquisition",denied(()=>f.store.close())&&f.stats().closes===1&&!f.stats().closed&&f.app.settings()===null);
 }
 const summary=Object.fromEntries(["original","read-write-only","guarded-lifecycle"].map(v=>[v,results.filter(x=>x.variant===v&&x.ok).length+"/12"]));
 check(results.filter(x=>x.variant==="guarded-lifecycle").every(x=>x.ok),"guarded lifecycle failed");
 return {summary,results,proposal:substitute(["getItemSync","setItemSync","close"])};
}
