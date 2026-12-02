// Non-live migration candidate. Not imported by the app or storage.
// Owner #249: no age or age-derived data. No legacy database write here.
import {validatePreviewProfile,validStage} from './character_draft.mjs';
const fields=['version','name','alias','background','custom','allocation','alignment'];
const exact=(p)=>p!==null&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(p).length===fields.length&&fields.every(k=>Object.hasOwn(p,k));
export function validateAgeFreeProfile(p){
 if(!exact(p)||p.version!==2||typeof p.name!=='string'||p.name!==p.name.trim())return false;
 if(!(p.alias===null||typeof p.alias==='string'&&p.alias.length>0&&p.alias===p.alias.trim()))return false;
 if(p.background==='custom'?(typeof p.custom!=='string'||p.custom!==p.custom.trim()):p.custom!==null)return false;
 const d={name:p.name,alias:p.alias??'',background:p.background,custom:p.custom??'',allocation:p.allocation,alignment:p.alignment};
 return ['name','alias','background','mastery','alignment'].every(s=>validStage(d,s));
}
export function candidateAgeFreeProfile(p){
 // Preserve absence; never manufacture a profile for a legacy unnamed world.
 if(p===null)return null;
 if(!validatePreviewProfile(p)&&!validateAgeFreeProfile(p))throw Error('Invalid source profile; preserve existing data');
 const next={version:2,name:p.name,alias:p.alias,background:p.background,custom:p.custom,allocation:{...p.allocation},alignment:p.alignment};
 if(!validateAgeFreeProfile(next))throw Error('Invalid age-free conversion');
 return next;
}
