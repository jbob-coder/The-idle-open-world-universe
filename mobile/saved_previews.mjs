// Read-only menu projection for the two existing developer worlds.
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
