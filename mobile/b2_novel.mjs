// Bundled B2 prose v1. Presentation only, after scoped receipt validation.
// Descriptions from docs/WORLD.md, no invented NPC observations or runtime AI.
export const PROSE_VERSION='b2-novel-v1';
export const OPENING='You are in Apartment B2. The apartment has a bedroom, a bathroom, a kitchen and a living area. Beyond the apartment is the shared upper-floor landing.';
const arrivals=Object.freeze({
 'Apartment B2':'You reach Apartment B2.',
 'Upper-floor landing':'You reach the upper-floor landing, a shared corridor with access to the stairs.',
 'Building lobby':'You reach the building lobby, the shared entrance hall on the ground floor.'
});
const progress=[
 'You make your way a little farther along the route. You have not reached your destination yet.',
 'You move farther along the way, but there is still some distance left to cover.',
 'You continue along the route. Your destination is still ahead.'
];
const waits=[
 'You remain where you are for a moment.',
 'You let a little time pass without moving from your present location.',
 'You wait a little longer, staying where you are.'
];
// Segment bytes are validated by narrative_player_flow before reaching this adapter.
// Unsupported schemas/effects keep the original validated passage rather than hide consequences.
export function novelPassage(segment){
 const fallback=segment.text;
 let r;try{r=JSON.parse(segment.receipt_bytes);}catch{return fallback;}
 if(!r||r.content_version!=='m1a-demo-v1'||r.world_id!=='M1A-FIX'||r.actor_id!=='FIX-P'||r.visible_counterparty_response!==null||!Array.isArray(r.observed_facts)||r.observed_facts.length!==0||!Array.isArray(r.own_effects))return fallback;
 const rev=r.resulting_public_head?.actor_visible_revision;
 if(!Number.isSafeInteger(rev)||rev<1)return fallback;
 if(r.source_row_id==='WAIT'&&r.outcome==='completed'&&r.own_effects.length===0)return waits[(rev-1)%waits.length];
 if(!['TRAVEL','RESUME'].includes(r.source_row_id)||r.own_effects.length!==1)return fallback;
 const e=r.own_effects[0];
 if(e.kind==='arrival'&&r.outcome==='completed'&&typeof e.location_label==='string')return Object.hasOwn(arrivals,e.location_label)?arrivals[e.location_label]:'You arrive at '+e.location_label+'.';
 if(e.kind==='travel_progress'&&r.outcome==='interrupted'&&Number.isSafeInteger(e.traversed_mm)&&e.traversed_mm>0&&Number.isSafeInteger(e.remaining_mm)&&e.remaining_mm>0)return progress[(rev-1)%progress.length];
 return fallback;
}
