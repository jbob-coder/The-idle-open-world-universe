import {statusRouteParts,statusTransition} from './approved_status_routes.mjs';
// Presentation-only phone state. No gateway, save, action or clock authority.
const rows=[["status","Status","Character status","ready"],["maps","Maps","Current location","partial"],["whisper","Whisper","Messages","partial"],["threadline","Threadline","Contacts","partial"],["streethop","StreetHop","Transportation","partial"],["dayframe","Dayframe","Calendar","partial"],["pulsewire","Pulsewire","News","pending"],["chronicle","Chronicle","Story journal & quests","partial"]];
export const PHONE_APPS=Object.freeze(rows.map(([id,name,label,availability])=>Object.freeze({id,name,label,availability})));
export function phoneAvailabilityLabel(availability,appId=null,hasJournal=false,hasMap=false,hasCalendar=false,hasContacts=false,hasWhisper=false,hasMovement=false){
 if(appId==='streethop')return hasMovement&&availability==='partial'?'Walking options':'Not connected';
 if(appId==='whisper')return hasWhisper&&availability==='partial'?'Outgoing messages':'Not connected';
 if(appId==='threadline')return hasContacts&&availability==='partial'?'Contact permissions':'Not connected';
 if(appId==='dayframe')return hasCalendar&&availability==='partial'?'Fictional calendar':'Not connected';
 if(appId==='maps'&&availability==='partial'&&hasMap)return 'Explored locations';
 if(appId==='chronicle')return hasJournal&&availability==='partial'?'Exploration journal':'Not connected';
 return availability==='ready'?'Available':availability==='partial'?'Location only':'Not connected';
}
export function transitionPhone(route,action,appId){
 const valid=route==='story'||route==='home'||route==='direct-status'||PHONE_APPS.some(a=>a.id===route)||!!statusRouteParts(route);
 if(!valid)throw Error('Invalid phone route');
 const scoped=statusTransition(route,action,appId);if(scoped!==null)return scoped;
 if(action==='close')return 'story';
 if(action==='direct-status')return 'direct-status';
 if(action==='back')return route==='home'||route==='direct-status'||route==='story'?'story':'home';
 if(action==='open'&&route==='story')return 'home';
 if(action==='app'&&route==='home'&&PHONE_APPS.some(a=>a.id===appId))return appId;
 return route;
}
export function phoneFacts(view){
 const label=v=>typeof v==='string'&&v.trim()?v:null;
 return {date:label(view?.date),location:label(view?.location)};
}
