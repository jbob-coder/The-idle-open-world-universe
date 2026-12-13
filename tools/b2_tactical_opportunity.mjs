// Read-only journal of an actual consenting tactical practice offer and its committed outcomes.
// No new event instance, consent, alignment, reward, deadline or writer.
import {isTacticalRow,validTacticalReceipt,tacticalVersion} from './m3_encounter_review.mjs';
const row='M3_TACTICAL_ENTER',label='Accept a three-exchange practice bout';
export function projectB2TacticalOpportunity(view,segments,exploration,expectedEpoch){
 if(!view||!exploration||!Array.isArray(segments)||view.world_id!=='M1A-FIX'||view.epoch_id!==expectedEpoch||view.actor_id!=='FIX-P'||view.actor_visible_revision!==segments.length||!Array.isArray(view.choices))return null;
 let phase='unseen',exchanges=0,strikes=0,hpLost=0,next=null,terminal=null;
 for(const segment of segments){
  let r;try{r=JSON.parse(segment.receipt_bytes);}catch{return null;}
  if(!isTacticalRow(r?.source_row_id)&&r?.content_version!==tacticalVersion)continue;
  if(!validTacticalReceipt(r,expectedEpoch))return null;
  const e=r.own_effects[0];
  if(e.action===row){
   if(phase!=='unseen')return null;phase='active';next=e.next_threat;continue;
  }
  if(phase!=='active'||e.threat!==next)return null;
  if(e.action==='M3_TACTICAL_WITHDRAW'){
   if(e.exchange_count!==exchanges)return null;phase='withdrawn';terminal=r.receipt_id;next=null;continue;
  }
  if(e.exchange_count!==exchanges+1)return null;
  exchanges=e.exchange_count;strikes+=Number(e.landed_strike);hpLost+=e.own_hp_lost;next=e.next_threat;
  if(e.ending==='completed'){phase='completed';terminal=r.receipt_id;}
 }
 if(phase==='unseen'){
  const id=row+'-'+view.actor_visible_revision,matches=view.choices.filter(c=>c?.choice_id===id);
  if(view.location?.anchor_id!=='LOC-0003'||matches.length!==1||matches[0].row_id!==row||matches[0].actor_visible_revision!==view.actor_visible_revision||matches[0].label!==label)return null;
  return Object.freeze({id:'B2-TACTICAL-PRACTICE',title:'Practice bout',status:'available',instruction:label,choice_id:id,exchanges:0,landed_strikes:0,hp_lost:0,evidence_id:null});
 }
 return Object.freeze({id:'B2-TACTICAL-PRACTICE',title:'Practice bout',status:phase,instruction:null,choice_id:null,exchanges,landed_strikes:strikes,hp_lost:hpLost,evidence_id:terminal});
}
