// Presentation-only movement validation. The story gateway remains the sole action authority.
export function currentMovementChoices(view){
 if(!view||!Number.isSafeInteger(view.revision)||view.revision<0||
    typeof view.location!=='string'||!view.location.trim()||!Array.isArray(view.choices))return null;
 const expected=new Set(['TRAVEL','RETURN','RESUME'].map(row=>row+'-'+view.revision));
 const seen=new Set(),choices=[];
 for(const c of view.choices){
   if(typeof c?.id!=='string'||!/^(TRAVEL|RETURN|RESUME)-/.test(c.id))continue;
   if(!expected.has(c.id)||seen.has(c.id)||typeof c.label!=='string'||!c.label.trim()||
      (view.location==='In transit')!==c.id.startsWith('RESUME-'))return null;
   seen.add(c.id);choices.push(Object.freeze({id:c.id,label:c.label}));
 }
 return Object.freeze(choices);
}
export function projectStreetHop(view,map){
 if(!view||!map||map.current!==view.location||!Array.isArray(map.movement)||
    !(map.remaining_mm===null||Number.isSafeInteger(map.remaining_mm)&&map.remaining_mm>0))return null;
 if((map.current==='In transit')!==(map.remaining_mm!==null))return null;
 const choices=currentMovementChoices(view);if(choices===null)return null;
 const actions=choices.map(c=>c.label);
 // The independently derived map projection must agree with the current choices.
 if(actions.length!==map.movement.length||actions.some((label,i)=>label!==map.movement[i]))return null;
 return Object.freeze({location:view.location,remaining_mm:map.remaining_mm,actions:Object.freeze(actions),choices});
}
