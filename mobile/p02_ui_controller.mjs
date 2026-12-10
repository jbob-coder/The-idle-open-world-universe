// Presentation coordinator only. Existing platform owns all world writes.
import {canCreatePreview,canOpenMigratedPreview,openFreshMigratedPreview,openExistingMigratedPreview} from './saved_previews.mjs';
import {submitAgeFreeCreation} from './age_free_creation.mjs';
const check=(v,m)=>{if(!v)throw Error(m);};
export function createP02UiController(platform){
 const activeRef={current:null};let busy=false;
 const state=()=>platform.state()==='quarantined'?'blocked':platform.state()==='open'?'active':platform.state()==='idle'?'idle':'blocked';
 const run=async fn=>{check(!busy,'UI operation in progress');busy=true;try{return await fn();}finally{busy=false;}};
 const inspectAll=()=>platform.inspectAll();
 const availability=()=>{if(state()==='blocked')return 'blocked';if(state()==='active')return 'active';const saves=inspectAll();if(state()==='blocked')return 'blocked';return canCreatePreview(saves,'clock')?'missing':canOpenMigratedPreview(saves,'clock')?'present':'unavailable';};
 return Object.freeze({state,availability,session:()=>activeRef.current?.session??null,retained:()=>activeRef.current!==null,
  initializationPending:()=>activeRef.current?.initialRefreshPending===true,
  create:(profile,draft)=>run(()=>{check(state()==='idle','creation unavailable');return submitAgeFreeCreation({profile,draft,operation:'create',mode:'clock',screen:'preview',busy:false,pending:false,canCreate:()=>canCreatePreview(inspectAll(),'clock'),openFresh:p=>openFreshMigratedPreview({platform,activeRef,profile:p,inspectAll})});}),
  open:()=>run(()=>openExistingMigratedPreview({platform,activeRef,targetMode:'clock',inspectAll})),
  retryInitialRefresh:()=>run(()=>{check(state()==='active'&&activeRef.current,'no retained initialization');return openExistingMigratedPreview({platform,activeRef,targetMode:'clock',inspectAll,retryInitialRefresh:activeRef.current.initialRefreshPending===true});}),
  close(){check(!busy&&state()==='active'&&activeRef.current,'retained session unavailable');platform.close();check(platform.state()==='idle','closure unconfirmed');activeRef.current=null;return true;}
 });
}
