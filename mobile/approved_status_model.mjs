// Read-only UI-03 projection for the actual pinned review host. Unknown fields remain unknown.
import {statusFields} from './player_preferences.mjs';
import {validOwnInjuryList} from '../tools/h1_health_review.mjs';
import {projectBalanceEvidence} from './balance_status_evidence.mjs';
import {backgrounds,validatePreviewProfile} from './character_draft.mjs';
import {validateAgeFreeProfile} from './age_free_profile_candidate.mjs';
import {ATTRIBUTE_CATALOG,validateActorAttributes} from '../tools/actor_attributes.mjs';
export {ATTRIBUTE_CATALOG} from '../tools/actor_attributes.mjs';
export function buildApprovedStatus(view,profile,fields,backgrounds){
 const text=v=>typeof v==='string'&&v.trim().length>0?v:null;
 const name=text(view?.ownStatus?.display_name)??text(profile?.name);
 const h=view?.ownStatus?.health;
 const validHealth=h&&typeof h==='object'&&!Array.isArray(h)&&Object.keys(h).length===2&&Object.hasOwn(h,'current')&&Object.hasOwn(h,'max')&&Number.isSafeInteger(h.current)&&Number.isSafeInteger(h.max)&&h.max>0&&h.current>=0&&h.current<=h.max;
 const rawBackground=text(fields.background);
 const background=rawBackground==='custom'&&profile?.background==='custom'?text(profile.custom):backgrounds.find(([id])=>id===rawBackground)?.[1]??rawBackground;
 return {date:text(view?.date),location:text(view?.location),name,alias:profile?(profile.alias===null?'None':text(profile.alias)):null,background,declaredPath:text(fields.declaredPath),alignment:text(fields.alignment),health:validHealth?{current:h.current,max:h.max}:null,clean:fields.clean??null,dirty:fields.dirty??null,level:null,condition:null,species:null,occupation:null,affiliation:null,title:null,injuries:null,effects:null,availablePoints:null,attributes:ATTRIBUTE_CATALOG.map(a=>({...a,value:null,training:null,restriction:null}))};
}
export function projectApprovedStatus(view,sourceProfile,availability={}){const profile=validateAgeFreeProfile(sourceProfile)||validatePreviewProfile(sourceProfile)?sourceProfile:null;const data=buildApprovedStatus(view,profile,statusFields(view,profile),backgrounds);const injuries=!availability.busy&&!availability.pending&&data.health&&validOwnInjuryList(view?.injuryStatus)?view.injuryStatus.map(r=>({...r,limits:[...r.limits]})):null;const raw=view?.attributeStatus;const values=!availability.busy&&!availability.pending&&validateActorAttributes(raw,{world_id:view?.worldId,epoch_id:view?.epochId,actor_id:view?.actor},raw?.policy_id)?raw.values:null;return {...data,attributes:data.attributes.map(a=>({...a,value:values?.[a.id]??null})),injuries,balanceEvidence:projectBalanceEvidence(view,availability)};}

 // Owner-approved display order. No progression denominators or new stat authority.
 export const CORE_STAT_IDS=Object.freeze(['strength','agility','endurance','intelligence','perception','charisma']);
 export function boundedProgress(current,max){
  return Number.isSafeInteger(current)&&Number.isSafeInteger(max)&&max>0&&current>=0&&current<=max?{current,max,ratio:current/max,percent:Math.round(100*(current/max))}:null;
 }
 export function characterProgress(data){
  return [{label:'Health',progress:boundedProgress(data?.health?.current,data?.health?.max)},{label:'General XP',progress:null},{label:'Ability XP',progress:null},{label:'Ability-use points',progress:null}];
 }
 export function coreStatTiles(data){
  return CORE_STAT_IDS.map(id=>{const def=ATTRIBUTE_CATALOG.find(a=>a.id===id),stat=data?.attributes?.find(a=>a.id===id);return {...def,progress:boundedProgress(stat?.value,20)};});
 }
 export function coreStatTarget(id){
  const a=CORE_STAT_IDS.includes(id)?ATTRIBUTE_CATALOG.find(x=>x.id===id):null;
  return a?{page:'attributes',group:a.group,expanded:a.id}:null;
 }
