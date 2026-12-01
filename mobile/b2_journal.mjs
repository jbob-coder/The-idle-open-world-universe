// Read-only projection over the existing validated B2 actor receipt chain.
// This is an exploration suggestion, not a canonical quest instance or reward.
export function projectB2Journal(view,segments){
 if(!view||view.world_id!=='M1A-FIX'||view.actor_id!=='FIX-P'||typeof view.epoch_id!=='string'||!Number.isSafeInteger(view.actor_visible_revision)||!Array.isArray(segments)||segments.length!==view.actor_visible_revision||!Array.isArray(view.choices))return null;
 let completion=null;
 for(let i=0;i<segments.length;i++){
  let r;try{r=JSON.parse(segments[i].receipt_bytes);}catch{return null;}
  if(!r||r.world_id!==view.world_id||r.epoch_id!==view.epoch_id||r.actor_id!==view.actor_id||r.content_version!=='m1a-demo-v1'||r.resulting_public_head?.actor_visible_revision!==i+1||r.source_choice_id!==r.source_row_id+'-'+i||!Array.isArray(r.own_effects))return null;
  if(!completion&&['TRAVEL','RESUME'].includes(r.source_row_id)&&r.outcome==='completed'&&r.own_effects.length===1&&r.own_effects[0]?.kind==='arrival'&&r.own_effects[0].location_label==='Building lobby'){
   completion={decision:r.source_row_id==='RESUME'?'Resume the journey':'Walk toward the destination',outcome:'You reach the building lobby.'};
  }
 }
 const title='Explore the building lobby';
 if(completion)return {title,status:'completed',...completion};
 const move=view.choices.find(c=>['TRAVEL','RESUME'].includes(c.row_id)&&typeof c.label==='string');
 return {title,status:move?'available':'unavailable',instruction:move?.label??null};
}
