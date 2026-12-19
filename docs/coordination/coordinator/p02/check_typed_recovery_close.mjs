// P02 typed recovery closure review. Synthetic session, lifecycle and React ports only.
// Run node <fixture-path> <exact-candidate-root>. No Android or SQLite.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const paths=["mobile/index.js","mobile/migrated_gameplay_candidate.mjs","mobile/saved_previews.mjs","tools/m1a_player_session.mjs"], hashes=["651b3c77e041ae8b8b0c05951a325c7d7ab25bad","375cfb40b25309bfc576155b0c0d457b2bdfa2da","94cc5b790830462f57a621769045c4eb4d98f78b","d24e9929089649d7e3f3e9ecd354070bd823ed9a"];
const harness="\n let actual={view:{revision:1},pending:!!options.pending,busy:!!options.busy,recoveryRequired:!!options.recovery};\n let model=options.staleModel?{...actual,recoveryRequired:false}:{...actual},locked=!options.staleModel&&(actual.pending||actual.busy||actual.recoveryRequired);\n let phase=options.phase??'OPEN',releaseCalls=0,sessionReads=0,screen='game',error=null,required=false;\n const lock={current:false},actionRecovery={current:false};\n const check=(v,m)=>{if(!v)throw Error(m);},guardedLifecycle=fn=>fn(),active=()=>{};\n const advanceRelease=()=>{releaseCalls++;phase='CLOSED';return {status:'CLOSED'};};\n const session={state(){sessionReads++;return {...actual}},async continue(){actual={...actual,recoveryRequired:true};return {...actual}},async refresh(){actual={...actual,recoveryRequired:false,busy:false,pending:false};return {...actual}}};\n const gameHost={CLOSE_PLACEHOLDER};\n const sessionRef={current:session},reviewRef={current:{state:()=>phase==='OPEN'?'active':'idle',retained:()=>phase!=='CLOSED',initializationPending:()=>false,close(){gameHost.close();},availability:()=>phase==='OPEN'?'active':'present'}};\n const setModel=x=>{model=x},setError=x=>{error=x},setActionRecoveryRequired=x=>{required=x};\n const setReviewState=()=>{},setBusy=()=>{},setProfile=()=>{},setIntroIndex=()=>{},setIntroPresented=()=>{},setPhoneScreen=()=>{},setScreen=x=>{screen=x};";
async function run(sources){
 const [entry,host,saved,session]=sources;
 function slice(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<=i)throw Error('changed source boundary '+a);return s.slice(i,j);}
 function replace(s,a,b){if(s.split(a).length!==2)throw Error('nonunique patch '+a);return s.replace(a,b);}
 const menu=slice(entry,' const showMenu=()=>{',' const select=id=>');
 const act=slice(entry,' function reportActionFailure(){',' function publishOpened(');
 const close=slice(host,'  close(){return guardedLifecycle(()=>{','\n });\n const admission=');
 if(!saved.includes('!model.pending&&!model.busy&&!model.recoveryRequired&&model.view')||!session.includes('let busy=false,notice=null,recoveryRequired=false;'))throw Error('typed contract changed');
 const m=replace(menu,"if(lock.current||actionRecovery.current||reviewRef.current.state()==='blocked')return;","if(lock.current||actionRecovery.current||locked||reviewRef.current.state()==='blocked')return;");
 const a=replace(act,'const next=await sessionRef.current[method](arg);setModel(next);','const next=await sessionRef.current[method](arg);if(next.recoveryRequired===true){actionRecovery.current=true;setActionRecoveryRequired(true);}setModel(next);');
 const c=replace(close,"check(!s.busy&&!s.pending,'cannot close unresolved gameplay session');","check(!s.busy&&!s.pending&&!s.recoveryRequired,'cannot close unresolved gameplay session');");
 const results=[];
 for(const [variant,mm,aa,cc] of [['baseline',menu,act,close],['proposed',m,a,c]]){
  function make(options={}){
   return new Function('options',harness.replace('CLOSE_PLACEHOLDER',cc)+'\n'+aa+'\n'+mm+'\nreturn {act,showMenu,close:()=>gameHost.close(),state:()=>({phase,releaseCalls,sessionReads,screen,model,latched:actionRecovery.current,required,error,lock:lock.current}),recover:()=>{actual={...actual,recoveryRequired:false,pending:false,busy:false};},setLocked:x=>{locked=x;}};')(options);
  }
  const check=(name,ok)=>results.push({variant,name,ok:!!ok});
  let f=make({recovery:true});f.showMenu();check('typed unresolved close refused at UI/host boundary',f.state().phase==='OPEN'&&f.state().releaseCalls===0&&f.state().screen==='game');
  f=make({recovery:true});let denied=false;try{f.close()}catch{denied=true}check('direct host close refuses typed unresolved state',denied&&f.state().phase==='OPEN'&&f.state().releaseCalls===0);
  f=make({recovery:true,staleModel:true});f.showMenu();check('stale render cannot close typed unresolved session',f.state().phase==='OPEN'&&f.state().releaseCalls===0);
  f=make({});await f.act('continue');check('fulfilled technical failure synchronously latches UI',f.state().latched&&f.state().required);
  f.showMenu();check('immediate menu after fulfilled failure preserves host',f.state().phase==='OPEN'&&f.state().releaseCalls===0);
  f=make({recovery:true});f.recover();f.setLocked(false);await f.act('refresh');f.showMenu();check('verified refresh permits normal close',f.state().phase==='CLOSED'&&f.state().releaseCalls===1&&f.state().screen==='menu');
  f=make({pending:true});f.showMenu();check('existing pending close refusal retained',f.state().phase==='OPEN'&&f.state().releaseCalls===0);
  f=make({busy:true});try{f.close()}catch{}check('existing busy close refusal retained',f.state().phase==='OPEN'&&f.state().releaseCalls===0);
  f=make({});f.showMenu();check('normal ready close remains available',f.state().phase==='CLOSED'&&f.state().releaseCalls===1);
  f=make({phase:'CLOSING_UNRESOLVED',recovery:true});f.close();check('already-started release can resume without rechecking session',f.state().phase==='CLOSED'&&f.state().sessionReads===0);
  f=make({recovery:true});try{f.close()}catch{}if(f.state().phase==='OPEN'){f.recover();f.close();check('typed refusal does not permanently block recovered host',f.state().phase==='CLOSED'&&f.state().releaseCalls===1);}else check('typed refusal does not permanently block recovered host',false);
 }
 return {results,proposal:{menu:m,act:a,close:c}};
}
const sources=paths.map(p=>readFileSync(join(process.argv[2]??'.',p),'utf8'));
for(let i=0;i<sources.length;i++){const s=sources[i];assert.equal(createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex'),hashes[i]);}
const out=await run(sources);for(const row of out.results)console.log(JSON.stringify(row));
for(const v of ['baseline','proposed']){const rows=out.results.filter(r=>r.variant===v);console.log(v,rows.filter(r=>r.ok).length+'/'+rows.length);}
assert.equal(out.results.filter(r=>r.variant==='proposed'&&r.ok).length,11);
