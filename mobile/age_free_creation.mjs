// Presentation-only profile V2 creation. No storage admission or gameplay grants.
import {backgrounds,validStage} from './character_draft.mjs';
import {validateAgeFreeProfile} from './age_free_profile_candidate.mjs';

export const ageFreeStages=Object.freeze(['name','alias','background','mastery','alignment','review']);
const draftFields=['name','alias','background','custom','allocation','alignment'];
export function newAgeFreeDraft(){
 return {name:'',alias:'',background:'',custom:'',allocation:{},alignment:''};
}
function exactDraft(d){
 return d!==null&&typeof d==='object'&&!Array.isArray(d)&&
  Object.keys(d).length===draftFields.length&&draftFields.every(k=>Object.hasOwn(d,k));
}
// Explicit draft-only random preset choice. The sampled choice is stored in the
// existing V2 profile; no random generation on save, reopen or simulation replay.
export function randomizeAgeFreeBackground(d,sample){
 if(!exactDraft(d)||!Number.isFinite(sample)||sample<0||sample>=1)return d;
 const presets=backgrounds.filter(([id])=>id!=='custom');
 if(!presets.length)return d;
 const background=presets[Math.floor(sample*presets.length)][0];
 return background===d.background?d:{...d,background};
}
function buildProfile(d){
 return {version:2,name:d.name.trim(),alias:d.alias.trim()||null,background:d.background,
  custom:d.background==='custom'?d.custom.trim():null,allocation:{...d.allocation},alignment:d.alignment};
}
export function validAgeFreeStage(d,stage){
 if(!exactDraft(d)||!ageFreeStages.includes(stage))return false;
 if(stage!=='review')return validStage(d,stage);
 return ageFreeStages.slice(0,-1).every(s=>validStage(d,s))&&validateAgeFreeProfile(buildProfile(d));
}
export function ageFreeProfileFromDraft(d){
 if(!validAgeFreeStage(d,'review'))throw Error('Incomplete age-free creation profile');
 return buildProfile(d);
}

// UI submission boundary only. The caller must synchronously fence the current
// operation and retain admitted host authority until its result is acknowledged.
export function submitAgeFreeCreation({profile,draft,operation,mode,screen,busy,pending,activeRef,platform,canCreate,openFresh}){
 if(screen!=='preview'||busy||pending)throw Error('creation unavailable');
 const expected=ageFreeProfileFromDraft(draft);
 if(!validateAgeFreeProfile(profile)||profile.name!==expected.name||profile.alias!==expected.alias||profile.background!==expected.background||profile.custom!==expected.custom||profile.alignment!==expected.alignment||Object.keys(expected.allocation).some(k=>profile.allocation[k]!==expected.allocation[k])||Object.keys(profile.allocation).length!==Object.keys(expected.allocation).length)throw Error('creation profile changed');
 if(operation==='create'){
  if(mode!=='clock'||typeof canCreate!=='function'||canCreate('clock')!==true)throw Error('fresh Clock admission denied');
  return openFresh(expected);
 }
 if(operation==='attach'){
  const current=activeRef?.current;
  if(!['clock','legacy'].includes(mode)||current?.mode!==mode||current.session!==null||current.initialRefreshPending!==true||
     typeof platform?.state!=='function'||typeof platform.hostState!=='function'||typeof platform.completeProfile!=='function'||platform.state()!=='open')throw Error('profile completion unavailable');
  const admitted=platform.hostState(); // Existing platform polls the retained lock/authority.
  if(admitted?.status!=='needs-profile'||admitted.profile!==null||platform.state()!=='open'||
     activeRef.current!==current||current.mode!==mode||current.session!==null||current.initialRefreshPending!==true)throw Error('profile completion unavailable');
  return platform.completeProfile(expected);
 }
 throw Error('invalid creation operation');
}
