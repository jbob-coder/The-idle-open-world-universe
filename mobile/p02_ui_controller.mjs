// Presentation coordinator only. Existing platform owns all world writes.
import {canCreatePreview,canOpenMigratedPreview,openFreshMigratedPreview,openExistingMigratedPreview} from './saved_previews.mjs';
import {submitAgeFreeCreation} from './age_free_creation.mjs';
const check=(v,m)=>{if(!v)throw Error(m);};
export function createP02UiController(platform){
 const activeRef={current:null};let busy=false;
 const state=()=>platform.state()==='quarantined'?'blocked':platform.state()==='open'?'active':platform.state()==='idle'?'idle':'blocked';
 const run=async fn=>{check(!busy,'UI operation in progress');busy=true;try{return await fn();}finally{busy=false;}};
 const inspectAll=()=>platform.inspectAll();
 // Use one existing inspection; expose only the verified display name, not the profile or storage metadata.
 const menuSummary=()=>{
  const phase=state();if(phase==='blocked'||phase==='active')return {state:phase,name:null};
  const saves=inspectAll();if(state()!=='idle')return {state:'blocked',name:null};
  if(canCreatePreview(saves,'clock'))return {state:'missing',name:null};
  if(!canOpenMigratedPreview(saves,'clock'))return {state:'unavailable',name:null};
  const name=saves.clock.name;
  return {state:'present',name:typeof name==='string'&&name.length<=128&&name.trim().length>0?name:null};
 };
 const availability=()=>menuSummary().state;
 return Object.freeze({state,availability,menuSummary,session:()=>activeRef.current?.session??null,retained:()=>activeRef.current!==null,
  initializationPending:()=>activeRef.current?.initialRefreshPending===true,
  create:(profile,draft)=>run(()=>{check(state()==='idle','creation unavailable');return submitAgeFreeCreation({profile,draft,operation:'create',mode:'clock',screen:'preview',busy:false,pending:false,canCreate:()=>canCreatePreview(inspectAll(),'clock'),openFresh:p=>openFreshMigratedPreview({platform,activeRef,profile:p,inspectAll})});}),
  open:()=>run(()=>openExistingMigratedPreview({platform,activeRef,targetMode:'clock',inspectAll})),
  retryInitialRefresh:()=>run(()=>{check(state()==='active'&&activeRef.current,'no retained initialization');return openExistingMigratedPreview({platform,activeRef,targetMode:'clock',inspectAll,retryInitialRefresh:activeRef.current.initialRefreshPending===true});}),
  close(){check(!busy&&state()==='active'&&activeRef.current,'retained session unavailable');platform.close();check(platform.state()==='idle','closure unconfirmed');activeRef.current=null;return true;}
 });
}
