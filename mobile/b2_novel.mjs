// Bundled B2 prose v1. Presentation only, after scoped receipt validation.
// Descriptions from docs/WORLD.md, no invented NPC observations or runtime AI.
// Do not edit published v1 text or variant order: new catalogs require a new
// receipt-content binding and reviewed migration. The preview derives that
// binding from the committed receipt; no second authoritative history.
export const PROSE_VERSION='b2-novel-v1';
export const OPENING='You are in Apartment B2. The apartment has a bedroom, a bathroom, a kitchen and a living area. Beyond the apartment is the shared upper-floor landing.';
const variant=(id,text)=>Object.freeze({id,text});
const arrivals=Object.freeze({
 'Apartment B2':variant('arrival.b2','You reach Apartment B2.'),
 'Upper-floor landing':variant('arrival.landing','You reach the upper-floor landing, a shared corridor with access to the stairs.'),
 'Building lobby':variant('arrival.lobby','You reach the building lobby, the shared entrance hall on the ground floor.')
});
const progress=Object.freeze([
 variant('progress.1','You make your way a little farther along the route. You have not reached your destination yet.'),
 variant('progress.2','You move farther along the way, but there is still some distance left to cover.'),
 variant('progress.3','You continue along the route. Your destination is still ahead.')
]);
const waits=Object.freeze([
 variant('wait.1','You remain where you are for a moment.'),
 variant('wait.2','You let a little time pass without moving from your present location.'),
 variant('wait.3','You wait a little longer, staying where you are.')
]);
const catalogs=Object.freeze({'m1a-demo-v1':Object.freeze({version:PROSE_VERSION,arrivals,progress,waits})});
const result=(catalog,entry)=>Object.freeze({catalog_version:catalog.version,variant_id:entry.id,text:entry.text});
const fallback=segment=>Object.freeze({catalog_version:null,variant_id:null,text:segment.text});
// Only the previously supported B2 receipt subset is eligible. Unsupported
// effects and observations keep the canonical validated text, not a guessed result.
// Stable IDs are derived presentation metadata, not independently saved facts.
export function resolveNovelPassage(segment){
 const original=()=>fallback(segment);
 let r;try{r=JSON.parse(segment.receipt_bytes);}catch{return original();}
 if(!r||!Object.hasOwn(catalogs,r.content_version)||r.world_id!=='M1A-FIX'||r.actor_id!=='FIX-P'||r.visible_counterparty_response!==null||!Array.isArray(r.observed_facts)||r.observed_facts.length!==0||!Array.isArray(r.own_effects))return original();
 const catalog=catalogs[r.content_version],rev=r.resulting_public_head?.actor_visible_revision;
 if(!Number.isSafeInteger(rev)||rev<1)return original();
 if(r.source_row_id==='WAIT'&&r.outcome==='completed'&&r.own_effects.length===0)return result(catalog,catalog.waits[(rev-1)%catalog.waits.length]);
 if(!['TRAVEL','RESUME'].includes(r.source_row_id)||r.own_effects.length!==1)return original();
 const e=r.own_effects[0];
 if(e?.kind==='arrival'&&r.outcome==='completed'&&typeof e.location_label==='string')return result(catalog,Object.hasOwn(catalog.arrivals,e.location_label)?catalog.arrivals[e.location_label]:variant('arrival.label','You arrive at '+e.location_label+'.'));
 if(e?.kind==='travel_progress'&&r.outcome==='interrupted'&&Number.isSafeInteger(e.traversed_mm)&&e.traversed_mm>0&&Number.isSafeInteger(e.remaining_mm)&&e.remaining_mm>0)return result(catalog,catalog.progress[(rev-1)%catalog.progress.length]);
 return original();
}
export function novelPassage(segment){return resolveNovelPassage(segment).text;}
