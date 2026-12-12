// Independent P02 UI handler characterization; no React renderer, Android or SQLite.
// Run: node check_settings_ui_publication.mjs <path-to-pinned-candidate-checkout>
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const paths=["mobile/index.js","mobile/player_preferences.mjs","mobile/opening_guide.mjs"];
const hashes=["651b3c77e041ae8b8b0c05951a325c7d7ab25bad","0eff43466e5a2b24c2961396cef319958130c7d3","8df1d5c5dc4a5fb72aa01df02a7ba026364f17c1"];
const sources=paths.map((path,i)=>{const content=readFileSync(join(process.argv[2]??".",path),"utf8");assert.equal(createHash("sha1").update("blob "+Buffer.byteLength(content)+"\0").update(content).digest("hex"),hashes[i]);return content;});
const [ui,pref,guide]=sources.map(content=>({content}));
const body=ui.content.split("\n").find(l=>l.includes("setPrefs(readPrefs(store.getItemSync"));
const update=ui.content.split("\n").find(l=>l.includes("function updatePrefs(patch)"));
const skip=ui.content.split("\n").find(l=>l.includes("function skipGuide()"));
const old="setPrefs(readPrefs(store.getItemSync('godseed-ui-preferences-v1')));setGuideDismissed(readGuideDismissed(store.getItemSync(GUIDE_KEY)));";
const replacement="const loadedPrefs=readPrefs(store.getItemSync('godseed-ui-preferences-v1'));const loadedGuide=readGuideDismissed(store.getItemSync(GUIDE_KEY));setPrefs(loadedPrefs);setGuideDismissed(loadedGuide);";
if(!body||!update||!skip||body.split(old).length!==2)throw Error("source drift");
const compile=(s,n)=>new Function(s.replace(/^import .*;\n/gm,"").replace(/^export /gm,"")+"\nreturn "+n)();
const pp=compile(pref.content,"{DEFAULT_PREFS,readPrefs,changePrefs}");
const gg=compile(guide.content,"{GUIDE_KEY,readGuideDismissed}");
const custom={...pp.DEFAULT_PREFS,textSize:24,motion:false};
const results=[];
for(const variant of ["baseline","proposed"]){
 for(const mode of ["normal","no-store","first-read-fails","second-read-fails","invalid-pref","write-success","write-fails","skip-write-fails"]){
  let prefs={...pp.DEFAULT_PREFS},dismissed=null,prefsError=null,guideError=null,writes=0,reads=0;
  const store={getItemSync(key){reads++;if(mode==="first-read-fails"&&reads===1||mode==="second-read-fails"&&reads===2)throw Error("denied");return key===gg.GUIDE_KEY?null:mode==="invalid-pref"?"bad":JSON.stringify(custom)},setItemSync(){if(mode.endsWith("write-fails"))throw Error("denied");writes++}};
  const app={settings:()=>mode==="no-store"?null:store,settingsError:()=>null};
  const bindings={...pp,...gg,app,lock:{current:false},setPrefs:x=>prefs=x,setGuideDismissed:x=>dismissed=x,setPrefsError:x=>prefsError=x,setGuideError:x=>guideError=x};
  const run=(source,extra={})=>{const d={...bindings,...extra};new Function(...Object.keys(d),source)(...Object.values(d))};
  if(mode.startsWith("write")){run(update+"\nupdatePrefs({textSize:24});",{prefs})}
  else if(mode==="skip-write-fails"){run(skip+"\nskipGuide();")}
  else run(variant==="proposed"?body.replace(old,replacement):body);
  let ok=false;const def=JSON.stringify(prefs)===JSON.stringify(pp.DEFAULT_PREFS);
  if(mode==="normal")ok=prefs.textSize===24&&dismissed===false&&!prefsError;
  else if(["no-store","first-read-fails","second-read-fails"].includes(mode))ok=def&&dismissed===true&&prefsError?.includes("Defaults in use");
  else if(mode==="invalid-pref")ok=def&&dismissed===false&&!prefsError;
  else if(mode==="write-success")ok=prefs.textSize===24&&writes===1&&!prefsError;
  else if(mode==="write-fails")ok=def&&writes===0&&!!prefsError;
  else if(mode==="skip-write-fails")ok=dismissed===true&&writes===0&&guideError?.includes("this session");
  results.push({variant,mode,ok:!!ok,textSize:prefs.textSize,dismissed,prefsError,guideError,writes,reads});
 }
}
for(const result of results)console.log(JSON.stringify(result));
assert.deepEqual(results.filter(x=>!x.ok).map(x=>[x.variant,x.mode]),[["baseline","second-read-fails"]]);
console.log("Baseline 7/8; proposed 8/8. Expected partial-publication defect confirmed.");
