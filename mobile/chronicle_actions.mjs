// Presentation-only objective selection. The existing story session owns action admission.
export function chronicleAction(state,kind){
 const {view,journal}=state??{};
 if(state?.busy||state?.pending||!Number.isSafeInteger(view?.revision)||view.revision<0||!Array.isArray(view.choices))return null;
 const objective=kind==='exploration'?journal?.objective:kind==='observation'?journal?.observationObjective:null;
 if(objective?.status!=='available'||typeof objective.instruction!=='string'||!objective.instruction.trim())return null;
 const rows=kind==='exploration'?['TRAVEL','RESUME']:['LOOK'];
 if(kind==='observation'&&view.location!=='Building lobby')return null;
 const ids=new Set(rows.map(r=>r+'-'+view.revision));
 const matches=view.choices.filter(c=>ids.has(c?.id)&&c.label===objective.instruction);
 if(matches.length!==1||view.choices.filter(c=>c?.id===matches[0].id).length!==1)return null;
 return {id:matches[0].id,label:matches[0].label};
}
export function stageChronicleAction(session,kind,expectedId){
 const current=session.state(),action=chronicleAction(current,kind);
 if(!action||action.id!==expectedId)return null;
 const next=session.select(action.id);
 return !next.busy&&!next.pending&&next.selected===action.id?next:null;
}
