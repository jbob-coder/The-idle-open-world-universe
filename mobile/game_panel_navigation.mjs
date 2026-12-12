// UI02 presentation-only routes; reuse existing status detail transitions.
// No world/session/save port; no action commits or simulated facts.
import {statusRouteParts,statusTransition} from './approved_status_routes.mjs';
export const JOURNAL_RECORDS=Object.freeze([['maps','Explored locations'],['streethop','Walking information'],['threadline','Contacts'],['whisper','Messages'],['dayframe','Calendar'],['pulsewire','News']].map(Object.freeze));
const record=id=>JOURNAL_RECORDS.some(([key])=>key===id);
export function transitionGamePanel(route,action,id){
 const valid=route==='story'||route==='chronicle'||record(route)||statusRouteParts(route)?.base==='direct-status';
 if(!valid)throw Error('Invalid game panel route');
 if(action==='close')return 'story';
 if(route==='story'){
  if(action==='direct-status')return 'direct-status';
  if(action==='journal')return 'chronicle';
  return route;
 }
 if(statusRouteParts(route)){
  if(action==='back'&&route==='direct-status')return 'story';
  if(action==='status-phone')return route;
  return statusTransition(route,action,id)??route;
 }
 if(action==='back')return route==='chronicle'?'story':'chronicle';
 if(action==='record'&&record(id)&&(route==='chronicle'||route==='threadline'&&id==='whisper'))return id;
 return route;
}
export function titleReturnAllowed({locked,localLock,recovery,blocked}){
 return !locked&&!localLock&&!recovery&&!blocked;
}
