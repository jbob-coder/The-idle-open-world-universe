// Review-only display adapter for the existing own-ability replay projection.
// Only the authoritative host may build this from authenticated facts and pinned definitions.
import {projectReplayBoundOwnAbilityStatusReview} from '../docs/qa/m2_ability_status_review.mjs';
const labels={available:'Available',locked_mastery:'Locked — mastery',locked_potential:'Locked — potential'};
const minutes=credit=>String(Math.floor(credit/240000))+(credit%240000?' + partial minute':'');
export function buildM2AbilityPageReview(view,own,catalog,policy,frame){
 const p=projectReplayBoundOwnAbilityStatusReview(view,own,catalog,policy,'status',frame);
 const names=new Map(p.techniques.map(t=>[t.technique_id,t.name+' (Lv '+t.level+')']));
 const rows=p.techniques.map(t=>Object.freeze({
  id:t.technique_id,title:names.get(t.technique_id),effect:t.effect,status:labels[t.state],
  mastery:minutes(t.mastery_credit),
  requirements:Object.freeze(['Potential '+t.requirements.minimum_potential_rank+' or higher',
    'Core mastery: '+t.requirements.core_full_credit_minutes+' full-credit min',
    ...t.requirements.prior_techniques.map(q=>names.get(q.technique_id)+': '+q.full_credit_minutes+' full-credit min')])
 }));
 return Object.freeze({version:'M2AbilityPage-review-v1',worldId:p.world_id,epochId:p.epoch_id,actor:p.actor_id,revision:p.actor_visible_revision,
  title:p.ability?.name??(p.acquisition_state==='unawakened'?'Not awakened':'Ability information unavailable'),
  potential:p.ability?.potential_rank??null,mastery:p.ability?minutes(p.ability.core_mastery_credit):null,
  rows:Object.freeze(rows)});
}
// Session must supply these fields from the same authenticated committed frame.
// No current session invents them; missing identity or pending recovery leaves the page unavailable.
export function selectM2AbilityPageReview(view,{busy=false,pending=false}={}){
 const p=view?.abilityStatus;
 if(busy||pending||p?.version!=='M2AbilityPage-review-v1'||typeof view.worldId!=='string'||!view.worldId||typeof view.epochId!=='string'||!view.epochId||
    p.worldId!==view.worldId||p.epochId!==view.epochId||p.actor!==view.actor||p.revision!==view.revision||!Number.isSafeInteger(view.revision)||view.revision<0)return null;
 return p;
}
