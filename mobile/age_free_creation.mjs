// Presentation-only profile V2 creation. No storage admission or gameplay grants.
import {validStage} from './character_draft.mjs';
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
export function submitAgeFreeCreation({profile,draft,operation,mode,screen,busy,pending,activeMode,host,canCreate,openFresh,completeExisting}){
 if(screen!=='preview'||busy||pending)throw Error('creation unavailable');
 const expected=ageFreeProfileFromDraft(draft);
 if(!validateAgeFreeProfile(profile)||profile.name!==expected.name||profile.alias!==expected.alias||profile.background!==expected.background||profile.custom!==expected.custom||profile.alignment!==expected.alignment||Object.keys(expected.allocation).some(k=>profile.allocation[k]!==expected.allocation[k])||Object.keys(profile.allocation).length!==Object.keys(expected.allocation).length)throw Error('creation profile changed');
 if(operation==='create'){
  if(mode!=='clock'||typeof canCreate!=='function'||canCreate('clock')!==true)throw Error('fresh Clock admission denied');
  return openFresh(expected);
 }
 if(operation==='attach'){
  if(!['clock','legacy'].includes(mode)||activeMode!==mode||!host||host.state().status!=='needs-profile')throw Error('profile completion unavailable');
  return completeExisting(host,expected);
 }
 throw Error('invalid creation operation');
}
