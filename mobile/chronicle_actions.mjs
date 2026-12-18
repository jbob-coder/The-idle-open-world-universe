// Presentation-only objective selection. The existing story session owns action admission.
// B2 preview route labels are authored by the current gateway. Unknown locations or
// inconsistent labels fail closed; no path is inferred from coordinates or private state.
const returnInstruction='Return to the lobby when you are ready.';
const returnSteps=Object.freeze({
 'Apartment B2':{row:'TRAVEL',labels:['Walk toward Upper-floor landing']},
 'Upper-floor landing':{row:'TRAVEL',labels:['Walk toward Building lobby']},
 'Building entrance':{row:'RETURN',labels:['Return toward Building lobby']},
 'In transit':{row:'RESUME',labels:['Resume toward Apartment B2','Resume toward Upper-floor landing','Resume toward Building lobby','Resume toward Building entrance']}
});
export function chronicleAction(state,kind){
 const {view,journal}=state??{};
 if(state?.busy||state?.pending||state?.recoveryRequired||state?.actionBlocked||!Number.isSafeInteger(view?.revision)||view.revision<0||!Array.isArray(view.choices))return null;
 if(kind==='tactical'){
  const o=journal?.tacticalOpportunity,id='M3_TACTICAL_ENTER-'+view.revision,label='Accept a three-exchange practice bout';
  const matches=view.choices.filter(c=>c?.id===id);
  return o?.id==='B2-TACTICAL-PRACTICE'&&o.status==='available'&&o.choice_id===id&&o.instruction===label&&view.location==='Building lobby'&&matches.length===1&&matches[0].label===label?{id,label}:null;
 }
 const objective=kind==='exploration'?journal?.objective:kind==='observation'?journal?.observationObjective:null;
 if(objective?.status!=='available'||typeof objective.instruction!=='string'||!objective.instruction.trim())return null;
 let rows=kind==='exploration'?['TRAVEL','RESUME']:['LOOK'],labels=[objective.instruction];
 if(kind==='observation'&&view.location!=='Building lobby'){
  if(objective.instruction!==returnInstruction||!Object.hasOwn(returnSteps,view.location))return null;
  const step=returnSteps[view.location];rows=[step.row];labels=step.labels;
 }
 const ids=new Set(rows.map(r=>r+'-'+view.revision));
 const matches=view.choices.filter(c=>ids.has(c?.id)&&labels.includes(c.label));
 if(matches.length!==1||view.choices.filter(c=>c?.id===matches[0].id).length!==1)return null;
 return {id:matches[0].id,label:matches[0].label};
}
export function stageChronicleAction(session,kind,expectedId){
 const current=session.state(),action=chronicleAction(current,kind);
 if(!action||action.id!==expectedId)return null;
 const next=session.select(action.id);
 return !next.busy&&!next.pending&&next.selected===action.id?next:null;
}
