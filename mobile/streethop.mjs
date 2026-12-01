// Presentation-only StreetHop preview. The story gateway remains the sole action authority.
export function projectStreetHop(view,map){
 if(!view||!map||!Number.isSafeInteger(view.revision)||view.revision<0||
    typeof view.location!=='string'||!view.location.trim()||map.current!==view.location||
    !Array.isArray(view.choices)||!Array.isArray(map.movement)||
    !(map.remaining_mm===null||Number.isSafeInteger(map.remaining_mm)&&map.remaining_mm>0))return null;
 if((map.current==='In transit')!==(map.remaining_mm!==null))return null;
 const expected=new Set(['TRAVEL','RETURN','RESUME'].map(row=>row+'-'+view.revision));
 const seen=new Set(),actions=[];
 for(const c of view.choices){
   if(typeof c?.id!=='string'||!/^(TRAVEL|RETURN|RESUME)-/.test(c.id))continue;
   if(!expected.has(c.id))return null;
   if(seen.has(c.id)||typeof c.label!=='string'||!c.label.trim()||
      (map.remaining_mm!==null)!==c.id.startsWith('RESUME-'))return null;
   seen.add(c.id);actions.push(c.label);
 }
 // The independently derived map projection must agree with the current choices.
 if(actions.length!==map.movement.length||actions.some((label,i)=>label!==map.movement[i]))return null;
 return Object.freeze({location:view.location,remaining_mm:map.remaining_mm,actions:Object.freeze(actions)});
}

// Bind only choices that also passed the independent map consistency check.
export function streetHopChoices(view,map){
 if(!projectStreetHop(view,map))return null;
 return Object.freeze(view.choices.filter(c=>typeof c?.id==='string'&&/^(TRAVEL|RETURN|RESUME)-/.test(c.id))
  .map(c=>Object.freeze({id:c.id,label:c.label})));
}
// Select through the existing story session, never submit or advance the clock.
export function stageStreetHopChoice(session,id){
 const current=session.state();
 if(current.busy||current.pending||!streetHopChoices(current.view,current.map)?.some(c=>c.id===id))return null;
 const next=session.select(id);
 return !next.busy&&!next.pending&&next.selected===id?next:null;
}
