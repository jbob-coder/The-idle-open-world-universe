// Read-only menu projection for the two existing developer worlds.
import {validateAgeFreeProfile} from './age_free_profile_candidate.mjs';
export const PREVIEW_MODES=Object.freeze(['legacy','clock']);
export const pendingSummary=()=>({state:'checking',profile:null});
export const readySummary=(profile,recovery=false)=>({state:'ready',profile,recovery:recovery===true});
export function inspectSavedPreview(mode,{exists,open,readPending=()=>null}){
 if(!PREVIEW_MODES.includes(mode))throw Error('invalid preview mode');
 let result;
 try{
  // A journal is independent of the database. Never classify an orphan or
  // unreadable journal as an empty slot, and never clear it from the menu.
  const pending=readPending(mode);
  if(pending!==null&&(typeof pending!=='object'||!pending.pending))throw Error('invalid recovery summary');
  const recovery=pending!==null;
  const present=exists(mode);
  if(present===false){if(recovery)throw Error('orphan recovery journal');return {state:'absent',profile:null};}
  if(present!==true)throw Error('unknown storage state');
  const store=open(mode);
  try{result=readySummary(store.readProfile(),recovery);}finally{store.close();}
 }catch{return {state:'unavailable',profile:null};}
 return result;
}
export function saveExists(summary){
 return summary?.state==='ready'?true:summary?.state==='absent'?false:null;
}
export function continueTarget(saves,activeMode=null,pending=false){
 if(pending)return PREVIEW_MODES.includes(activeMode)?activeMode:null;
 if(PREVIEW_MODES.some(mode=>['checking','occupied','pending','profile-required'].includes(saves[mode]?.state)))return null;
 const ready=PREVIEW_MODES.filter(mode=>saves[mode]?.state==='ready');
 if(ready.length===0)return null;
 const recovery=ready.filter(mode=>saves[mode].recovery===true);
 if(recovery.length===1)return recovery[0];
 if(recovery.length>1)return 'choose';
 if(ready.length===1&&PREVIEW_MODES.every(mode=>mode===ready[0]||saves[mode]?.state==='absent'))return ready[0];
 return 'choose';
}
export function savedPreviewLabel(summary){
 switch(summary?.state){
 case 'ready':return summary.name??summary.profile?.name??'Unnamed test character';
 case 'occupied':return 'Save is owned by a gameplay session.';
 case 'pending':return 'Pending action requires verified recovery.';
 case 'profile-required':return 'Profile completion is not available for this save. Existing data preserved.';
 case 'absent':return 'No saved preview';
 case 'unavailable':return 'Storage could not be verified; existing data preserved.';
 default:return 'Checking local storage…';
 }
}

// Creation is opt-in and must not bypass a pending or unreadable world.
export function canCreatePreview(saves,mode,activePending=false){
 return activePending===false&&PREVIEW_MODES.includes(mode)&&saves?.[mode]?.state==='absent'&&
   PREVIEW_MODES.every(m=>saves[m]?.state==='absent'||(saves[m]?.state==='ready'&&saves[m].recovery===false));
}

// Recheck both stores at the actual creation boundary, not only at wizard entry.
export function inspectPreviewSaves(access){
 return Object.fromEntries(PREVIEW_MODES.map(mode=>[mode,inspectSavedPreview(mode,access)]));
}
export function inspectCreationAdmission(access,mode,activePending){
 const saves=inspectPreviewSaves(access);
 return {saves,allowed:canCreatePreview(saves,mode,activePending)};
}

// Translate only the validated, read-only V4 inspector contract.
// A menu summary is never a lease, recovery token or full profile.
export function projectMigratedSlotSummary(slot){
 const unavailable=()=>({state:'unavailable',profile:null});
 if(!slot||typeof slot!=='object'||Array.isArray(slot)||Object.keys(slot).length!==3||
    !['state','name','profileMissing'].every(k=>Object.hasOwn(slot,k)))return unavailable();
 const {state,name,profileMissing}=slot;
 if(!['ready','occupied','pending'].includes(state))return unavailable();
 if(typeof profileMissing!=='boolean'||(profileMissing?name!==null:
    typeof name!=='string'||name.length===0||name.length>128))return unavailable();
 if(state!=='ready')return {state,profile:null,name};
 if(profileMissing)return {state:'profile-required',profile:null};
 return {state:'ready',profile:null,name,recovery:false};
}
// Cold admission only: a verified active handle must use its existing
// resume/recovery path, never acquire a replacement lease from this menu.
export function canOpenMigratedPreview(saves,mode){
 return PREVIEW_MODES.includes(mode)&&saves?.[mode]?.state==='ready'&&
   saves[mode].recovery===false&&PREVIEW_MODES.every(m=>
     saves[m]?.state==='absent'||(saves[m]?.state==='ready'&&saves[m].recovery===false));
}

// Existing-save application caller for the exclusive platform candidate.
// The UI must hold its synchronous operation fence for this entire call.
// activeRef is UI-owned retained admission state, not storage authority.
// Inspection ports must be reviewed non-writers. No creation, migration
// retry, lease repair or profile completion is authorized by this caller.
export async function openExistingMigratedPreview({platform,activeRef,targetMode,inspectTarget,inspectAll,retryInitialRefresh=false}){
 const check=(ok,message)=>{if(!ok)throw Error(message);};
 check(PREVIEW_MODES.includes(targetMode)&&typeof retryInitialRefresh==='boolean','invalid target or retry');
 let current=activeRef.current;
 if(retryInitialRefresh)check(current?.mode===targetMode&&current.initialRefreshPending===true,'no matching retained initialization to retry');
 const phase=platform.state();
 check((phase==='idle'&&current===null)||(phase==='open'&&current&&PREVIEW_MODES.includes(current.mode)),'unresolved platform admission');
 const readSession=session=>{
  check(session&&typeof session.state==='function','active session unavailable');
  const model=session.state();
  check(platform.state()==='open'&&model&&typeof model.pending==='boolean'&&typeof model.busy==='boolean'&&typeof model.recoveryRequired==='boolean','unverified gameplay state');
  return model;
 };
 if(current&&current.mode!==targetMode){
  const model=readSession(current.session);
  check(current.initialRefreshPending===false&&!model.pending&&!model.busy&&!model.recoveryRequired&&model.view,'active world needs recovery');
  const target=inspectTarget(targetMode);
  check(target?.state==='ready'&&target.recovery===false,'target not verified ready');
  platform.close();
  check(platform.state()==='idle','platform disposal not confirmed');
  activeRef.current=null;current=null;
 }
 if(!current){
  check(!retryInitialRefresh,'no retained initialization to retry');
  check(canOpenMigratedPreview(inspectAll(),targetMode),'cold admission denied');
  const admitted=await platform.open(targetMode);
  if(admitted?.status==='blocked'){
   check(platform.state()==='idle','blocked admission not disposed');
   return admitted;
  }
  check(admitted?.status==='open'&&platform.state()==='open','unresolved target admission');
  // Retain before reading profile, starting gameplay or refreshing.
  current={mode:targetMode,session:null,initialRefreshPending:true};
  activeRef.current=current;
 }
 const resumed=current.session!==null;
 const host=platform.hostState();
 check(platform.state()==='open'&&host&&host.profile&&typeof host.profile.name==='string'&&host.profile.name.length>0,'admitted profile unavailable');
 if(current.expectedFreshProfile!==undefined)check(sameCreationProfile(host.profile,current.expectedFreshProfile),'fresh admitted profile mismatch');
 if(!resumed){
  check(host.status==='ready'||host.status==='admission-unresolved','gameplay admission unavailable');
  current.session=platform.startGameplay();
 }else check(host.status==='playing','retained gameplay host mismatch');
 // After an interrupted first refresh, only explicit same-world retry can
 // complete initialization. An ordinary resume never resubmits anything.
 if(!resumed||retryInitialRefresh&&current.initialRefreshPending){
  await current.session.refresh();
  const model=readSession(current.session);
  if(!model.busy&&!model.pending&&!model.recoveryRequired&&model.view)current.initialRefreshPending=false;
 }
 const model=readSession(current.session);
 if(current.initialRefreshPending||model.pending||model.busy||model.recoveryRequired||!model.view)return {status:'recovery',mode:targetMode,profile:host.profile,model};
 return {status:resumed?'resume':'open',mode:targetMode,profile:host.profile,model};
}

// Same profile semantics as the creation boundary, independent of property order.
function sameCreationProfile(a,b){
 return validateAgeFreeProfile(a)&&validateAgeFreeProfile(b)&&
  ['version','name','alias','background','custom','alignment'].every(k=>a[k]===b[k])&&
  Object.keys(a.allocation).length===Object.keys(b.allocation).length&&
  Object.keys(b.allocation).every(k=>a.allocation[k]===b.allocation[k]);
}
// Fresh Clock application caller. The UI owns a synchronous operation fence
// and supplies reviewed read-only inspection. No previous host is replaced.
export async function openFreshMigratedPreview(request){
 const check=(ok,message)=>{if(!ok)throw Error(message);};
 // This legacy review entry admits a profile only. Do not silently discard
 // an unresolved A02 envelope or any future unadmitted genesis fields.
 const keys=['platform','activeRef','profile','inspectAll'];
 check(request!==null&&typeof request==='object'&&!Array.isArray(request)&&Reflect.ownKeys(request).length===keys.length&&keys.every(k=>Object.hasOwn(request,k)),'unsupported fresh genesis request');
 const {platform,activeRef,profile,inspectAll}=request;
 const idle=()=>activeRef?.current===null&&platform.state()==='idle';
 check(idle()&&typeof platform.createFreshClock==='function'&&typeof inspectAll==='function','fresh application admission unavailable');
 check(validateAgeFreeProfile(profile),'invalid fresh application profile');
 const expected=Object.freeze({...profile,allocation:Object.freeze({...profile.allocation})});
 check(canCreatePreview(inspectAll(),'clock',false)&&idle(),'fresh creation denied');
 // The platform owns reservation and file mutation; never retry this call.
 const admitted=await platform.createFreshClock(expected);
 check(admitted?.status==='open'&&platform.state()==='open'&&activeRef.current===null,'unresolved fresh application admission');
 // Retain the new mode and expected profile before any host read or gameplay
 // operation. A failed first refresh must recover the same session, not create.
 const current={mode:'clock',session:null,initialRefreshPending:true,expectedFreshProfile:expected};
 activeRef.current=current;
 return openExistingMigratedPreview({platform,activeRef,targetMode:'clock'});
}
