// Presentation only, after scoped receipt validation. No simulation authority.
import {B2_NOVEL_V1} from './narrative_content/b2_novel_v1.mjs';

export const PROSE_VERSION=B2_NOVEL_V1.version;
export const OPENING=B2_NOVEL_V1.opening;
// This binding is permanent. Never redirect existing receipt versions to new
// prose; retaining the catalog makes provenance reconstructible without changing
// receipt/store bytes or trusting mutable segment cache metadata.
export const RECEIPT_CATALOGS=Object.freeze({'m1a-demo-v1':B2_NOVEL_V1});

function sourceReceipt(r){
 if(!r||typeof r!=='object'||Array.isArray(r))return null;
 const string=key=>typeof r[key]==='string'?r[key]:null;
 const revision=r.resulting_public_head?.actor_visible_revision;
 return Object.freeze({
  content_version:string('content_version'),world_id:string('world_id'),
  epoch_id:string('epoch_id'),actor_id:string('actor_id'),receipt_id:string('receipt_id'),
  actor_visible_revision:Number.isSafeInteger(revision)&&revision>=1?revision:null
 });
}

function eligible(entry,r){
 const e=entry.eligibility;
 if(!e.source_rows.includes(r.source_row_id)||r.outcome!==e.outcome||r.own_effects.length!==e.effect_count)return false;
 if(e.kind==='wait')return true;
 const effect=r.own_effects[0];
 if(!effect||effect.kind!==e.kind)return false;
 if(e.kind==='arrival')return typeof effect.location_label==='string';
 return e.kind==='travel_progress'&&Number.isSafeInteger(effect.traversed_mm)&&effect.traversed_mm>0&&
  Number.isSafeInteger(effect.remaining_mm)&&effect.remaining_mm>0;
}

// Segment bytes have already passed narrative_player_flow's scope/schema checks.
// Unknown versions/effects retain the canonical validated text, with explicit
// unsupported metadata rather than a fabricated v1 catalog/variant identity.
export function novelPresentation(segment){
 let r;try{r=JSON.parse(segment.receipt_bytes);}catch{/* Preserve canonical fallback. */}
 const source_receipt=sourceReceipt(r);
 const fallback=()=>Object.freeze({text:segment.text,supported:false,catalog_version:null,variant_id:null,source_receipt});
 if(!r||typeof r.content_version!=='string'||!Object.hasOwn(RECEIPT_CATALOGS,r.content_version))return fallback();
 const catalog=RECEIPT_CATALOGS[r.content_version],scope=catalog.scope;
 if(r.world_id!==scope.world_id||r.actor_id!==scope.actor_id||
  r.visible_counterparty_response!==scope.visible_counterparty_response||
  !Array.isArray(r.observed_facts)||r.observed_facts.length!==scope.observed_fact_count||
  !Array.isArray(r.own_effects)||source_receipt?.actor_visible_revision===null)return fallback();
 const entry=catalog.entries.find(candidate=>eligible(candidate,r));
 if(!entry)return fallback();
 let variant,text;
 if(entry.eligibility.kind==='arrival'){
  const label=r.own_effects[0].location_label;
  variant=entry.variants.find(candidate=>candidate.location_label===label)??entry.variants.find(candidate=>candidate.template);
  // Only the declared actor-visible string is substituted, once. A callback
  // preserves literal '$&' and template-looking characters in a location label.
  text=variant.text??variant.template.replace('{'+variant.substitutions[0]+'}',()=>label);
 }else{
  variant=entry.variants[(source_receipt.actor_visible_revision-1)%entry.variants.length];
  text=variant.text;
 }
 return Object.freeze({text,supported:true,catalog_version:catalog.version,variant_id:variant.id,source_receipt});
}

// Existing native and terminal consumers keep their string-renderer interface.
export function novelPassage(segment){return novelPresentation(segment).text;}
