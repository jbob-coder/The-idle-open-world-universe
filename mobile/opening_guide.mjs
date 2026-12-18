import {currentMovementChoices} from './streethop.mjs';
// Local tutorial preference, not a quest or world-state record.
export const GUIDE_KEY='godseed-opening-guide-v1';
export function readGuideDismissed(raw){return raw==='dismissed';}
export function openingGuide(view,journal=null){
 // Completion is projected from committed receipts, not the player's current location.
 if(journal?.objective?.title==='Explore the building lobby'&&journal.objective.status==='completed')return null;
 if(!view||view.actor!=='FIX-P'||!Number.isSafeInteger(view.revision)||view.revision<0||!Array.isArray(view.choices))return null;
 const at=view.location;
 if(at==='Building lobby')return null;
 if(!['Apartment B2','Upper-floor landing','In transit'].includes(at))return null;
 // Both journal and legacy fallback use one current, phase-compatible choice.
 const expected=(at==='In transit'?'RESUME':'TRAVEL')+'-'+view.revision;
 const choices=currentMovementChoices(view);
 const choice=choices?.find(c=>c.id===expected)??null;
 const objective=journal?.objective;
 const movement=objective?.title==='Explore the building lobby'
   ?objective.status==='available'&&choice&&objective.instruction===choice.label?choice:null
   :choice;
 return Object.freeze({objective:movement?'Explore the building lobby at your own pace.':null,
  action:movement?movement.label:null,
  instructions:'Select an available action, then press Continue to confirm it. You can change your selection before confirming. Open Character for your status, or open Journal from the Menu for your records. Reading or opening these panels does not advance game time.'});
}
