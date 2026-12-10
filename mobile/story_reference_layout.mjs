import {currentMovementChoices} from './streethop.mjs';
// Presentation-only reference 02 action rows. No new world commands.
export function storyActionRows(view){
 const choices=Array.isArray(view?.choices)?view.choices:[];
 if(view?.location!=='Apartment B2')return {reference:[],additional:choices};
 const id=Number.isSafeInteger(view.revision)&&view.revision>=0?'TRAVEL-'+view.revision:null;
 const validated=currentMovementChoices(view);
 const leave=validated?.find(c=>c.id===id)??null;
 return {reference:[
  {key:'work',label:'Prepare for work',kind:'unavailable',message:'Player employment is not connected in this build.'},
  {key:'phone',label:'Check your phone',kind:'phone'},
  {key:'ability',label:'Practice an ability',kind:'unavailable',message:'Ability training is not connected in this build. Balance practice is a separate activity.'},
  {key:'leave',label:'Leave the apartment',kind:leave?'choice':'unavailable',...(leave?{choiceId:leave.id}:{message:'No authorized route out of the apartment is available right now.'})}
 ],additional:leave?choices.filter(c=>c.id!==leave.id):choices};
}
export function scenePanelHeight(width,height,fontScale=1){
 if(![width,height,fontScale].every(Number.isFinite)||width<=0||height<=0||fontScale<=0)throw Error('Invalid scene viewport');
 // The live scene always has the same height for a given viewport, even without artwork.
 // Reserve less vertical space on small screens or when accessibility text is large.
 return Math.max(0,Math.floor(Math.min(136,width*.30,height*.17)/Math.max(1,fontScale)));
}
