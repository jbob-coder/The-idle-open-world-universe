// Threadline may stage an existing contact action, never grant permission itself.
export function contactAction(state){
 const {view,contacts}=state??{};
 if(state?.busy||state?.pending||!Array.isArray(contacts)||!Number.isSafeInteger(view?.revision)||view.revision<0||!Array.isArray(view.choices))return null;
 if(contacts.length>1||contacts.some(c=>c?.status!=='permission_granted'||typeof c.id!=='string'||!c.id))return null;
 if(view.location==='In transit')return null;
 const row=contacts.length?'END_CONTACT':'ASK_CONTACT';
 if(row==='ASK_CONTACT'&&view.location!=='Building lobby')return null;
 const id=row+'-'+view.revision,matches=view.choices.filter(c=>c?.id===id);
 if(matches.length!==1||typeof matches[0].label!=='string'||!matches[0].label.trim())return null;
 const c=matches[0];
 return {id,label:c.label,consequence:typeof c.consequence==='string'?c.consequence:null};
}
export function stageContactAction(session,id){
 const action=contactAction(session.state());
 if(!action||action.id!==id)return null;
 const next=session.select(id);
 return !next.busy&&!next.pending&&next.selected===id?next:null;
}
