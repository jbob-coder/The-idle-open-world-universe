// Read-only UI-03 projection for the actual pinned review host. Unknown fields remain unknown.
import {statusFields} from './player_preferences.mjs';
import {b2OccupationLabel} from '../tools/b2_employment_status.mjs';
import {validOwnInjuryList} from '../tools/h1_health_review.mjs';
import {projectBalanceEvidence} from './balance_status_evidence.mjs';
import {backgrounds,validatePreviewProfile} from './character_draft.mjs';
import {validateAgeFreeProfile} from './age_free_profile_candidate.mjs';
export const ATTRIBUTE_CATALOG=Object.freeze([{"group":"Physical","name":"Strength","id":"strength","description":"Physical force; lifting, carrying, pushing and pulling."},{"group":"Physical","name":"Agility","id":"agility","description":"Controlled movement and changes in posture or direction."},{"group":"Physical","name":"Endurance","id":"endurance","description":"Sustained physical exertion."},{"group":"Physical","name":"Movement speed","id":"movement_speed","description":"Straight-line locomotion and pursuit."},{"group":"Physical","name":"Durability","id":"durability","description":"Resistance to physical tissue damage."},{"group":"Physical","name":"Dexterity","id":"dexterity","description":"Precise hand and finger control."},{"group":"Physical","name":"Flexibility","id":"flexibility","description":"Usable joint mobility."},{"group":"Physical","name":"Coordination","id":"coordination","description":"Synchronization of body movements."},{"group":"Physical","name":"Balance","id":"balance","description":"Maintaining a stable posture."},{"group":"Physical","name":"Recovery","id":"recovery","description":"Eligible natural physiological recovery."},{"group":"Mental","name":"Intelligence","id":"intelligence","description":"Understanding complex concepts."},{"group":"Mental","name":"Perception","id":"perception","description":"Detecting accessible sensory information."},{"group":"Mental","name":"Willpower","id":"willpower","description":"Sustaining intentional effort under pressure."},{"group":"Mental","name":"Awareness","id":"awareness","description":"Understanding immediate surroundings."},{"group":"Mental","name":"Composure","id":"composure","description":"Maintaining control under stress."},{"group":"Mental","name":"Memory","id":"memory","description":"Retrieving acquired information."},{"group":"Mental","name":"Concentration","id":"concentration","description":"Sustaining attention."},{"group":"Mental","name":"Reasoning","id":"reasoning","description":"Drawing supported conclusions."},{"group":"Mental","name":"Creativity","id":"creativity","description":"Recognizing alternative approaches."},{"group":"Mental","name":"Adaptability","id":"adaptability","description":"Adjusting to changed circumstances."},{"group":"Social","name":"Charisma","id":"charisma","description":"Interpersonal presentation."},{"group":"Social","name":"Persuasion","id":"persuasion","description":"Communicating reasons for cooperation."},{"group":"Social","name":"Empathy","id":"empathy","description":"Interpreting emotional signals."},{"group":"Social","name":"Leadership","id":"leadership","description":"Organizing willing participants."},{"group":"Social","name":"Deception","id":"deception","description":"Presenting plausible misleading accounts."},{"group":"Social","name":"Intimidation","id":"intimidation","description":"Communicating credible interpersonal pressure."},{"group":"Social","name":"Negotiation","id":"negotiation","description":"Finding mutually acceptable terms."},{"group":"Social","name":"Social awareness","id":"social_awareness","description":"Recognizing social context and roles."}].map(Object.freeze));
import {validNaturalBalanceStatus} from '../tools/b2_training.mjs';
export function buildApprovedStatus(view,profile,fields,backgrounds){
 const text=v=>typeof v==='string'&&v.trim().length>0?v:null;
 const name=text(view?.ownStatus?.display_name)??text(profile?.name);
 const h=view?.ownStatus?.health;
 const validHealth=h&&typeof h==='object'&&!Array.isArray(h)&&Object.keys(h).length===2&&Object.hasOwn(h,'current')&&Object.hasOwn(h,'max')&&Number.isSafeInteger(h.current)&&Number.isSafeInteger(h.max)&&h.max>0&&h.current>=0&&h.current<=h.max;
 const candidate=view?.ownStatus?.natural_balance;
 const balance=validNaturalBalanceStatus(candidate,{world_id:view?.worldId,epoch_id:view?.epochId,actor_id:view?.actor,actor_visible_revision:view?.revision})?candidate:null;
 const rawBackground=text(fields.background);
 const background=rawBackground==='custom'&&profile?.background==='custom'?text(profile.custom):backgrounds.find(([id])=>id===rawBackground)?.[1]??rawBackground;
 return {date:text(view?.date),location:text(view?.location),name,alias:profile?(profile.alias===null?'None':text(profile.alias)):null,background,declaredPath:text(fields.declaredPath),alignment:text(fields.alignment),health:validHealth?{current:h.current,max:h.max}:null,clean:fields.clean??null,dirty:fields.dirty??null,level:null,condition:null,species:null,occupation:null,affiliation:null,title:null,injuries:null,effects:null,availablePoints:null,attributes:ATTRIBUTE_CATALOG.map(a=>({...a,value:balance?.version===2?balance.values[a.id]??null:a.id==='balance'&&balance?balance.value:null,training:a.id==='balance'&&balance&&balance.required!==null?balance.toward_next+' / '+balance.required+' sessions':null,restriction:null}))};
}
export function projectApprovedStatus(view,sourceProfile,availability={}){const profile=validateAgeFreeProfile(sourceProfile)||validatePreviewProfile(sourceProfile)?sourceProfile:null;const data=buildApprovedStatus(view,profile,statusFields(view,profile),backgrounds);const injuries=!availability.busy&&!availability.pending&&data.health&&validOwnInjuryList(view?.injuryStatus)?view.injuryStatus.map(r=>({...r,limits:[...r.limits]})):null;const occupation=!availability.busy&&!availability.pending&&view?.actor==='FIX-P'&&view?.worldId==='M1A-FIX'&&typeof view?.epochId==='string'&&view.epochId!=='E1'?b2OccupationLabel(view?.employmentStatus):null;return {...data,occupation,attributes:availability.busy||availability.pending?data.attributes.map(a=>({...a,value:null,training:null})):data.attributes,injuries,balanceEvidence:projectBalanceEvidence(view,availability)};}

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
