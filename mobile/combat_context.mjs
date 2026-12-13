// Presentation only. Existing Clock choices are the sole evidence for the
// current M3 active context; this does not authorize an action or a new mode.
import {projectApprovedStatus,boundedProgress} from './approved_status_model.mjs';
const legacyRows=new Set(['M3_EXCHANGE','M3_GUARD','M3_WITHDRAW']),tacticalRows=new Set(['M3_TACTICAL_STRIKE','M3_TACTICAL_COUNTER','M3_TACTICAL_GRIP_BRACE','M3_TACTICAL_GUARD','M3_TACTICAL_WITHDRAW']);
export function combatContext(view,{busy=false,pending=false,recoveryRequired=false}={}){
 if(!Number.isSafeInteger(view?.revision)||view.revision<0||!Array.isArray(view.choices)||!view.choices.length)return null;
 const suffix='-'+view.revision,seen=new Set();
 const activeRows=view.choices.some(c=>c?.id==='M3_TACTICAL_WITHDRAW'+suffix)?tacticalRows:legacyRows;
 for(const c of view.choices){
  if(typeof c?.id!=='string'||!c.id.endsWith(suffix)||seen.has(c.id)||!activeRows.has(c.id.slice(0,-suffix.length))||typeof c.label!=='string'||!c.label.trim())return null;
  seen.add(c.id);
 }
 // An offered M3_ENTER or unrelated choice cannot activate combat presentation.
 // The current existing M3 contract always allows withdrawal in an active view.
 if(!seen.has((activeRows===tacticalRows?'M3_TACTICAL_WITHDRAW':'M3_WITHDRAW')+suffix))return null;
 const uncertain=!!(busy||pending||recoveryRequired);
 const data=uncertain?null:projectApprovedStatus(view,null);
 return {health:boundedProgress(data?.health?.current,data?.health?.max),injuries:data?.injuries??null,uncertain};
}
