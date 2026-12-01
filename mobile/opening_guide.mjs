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
 const candidate=c=>typeof c?.id==='string'&&/^(TRAVEL|RESUME)-\d+$/.test(c.id)&&typeof c.label==='string';
 const objective=journal?.objective;
 const movement=objective?.title==='Explore the building lobby'
   ?objective.status==='available'&&typeof objective.instruction==='string'
      ?view.choices.find(c=>candidate(c)&&['TRAVEL-'+view.revision,'RESUME-'+view.revision].includes(c.id)&&c.label===objective.instruction)
      :null
   :view.choices.find(candidate);
 return Object.freeze({objective:movement?'Explore the building lobby at your own pace.':null,
  action:movement?movement.label:null,
  instructions:'Select an available action, then press Continue to confirm it. You can change your selection before confirming. The phone opens your status and other available information. Reading or using the phone does not advance game time.'});
}
