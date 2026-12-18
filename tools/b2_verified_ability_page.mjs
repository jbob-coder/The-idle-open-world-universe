// Read-only adapter over the existing replay-validated acquisition/mastery state.
// Admission pins must be supplied by the trusted coordinator after exact definition-byte verification.
import {buildM2AbilityPageReview} from './m2_ability_status_presentation.mjs';
export const STATUS_PINS=Object.freeze({catalog_blob:'3b21da26985707e284441ca394f5f8b7b0904dfd',policy_blob:'ff99ff77703f577031f61bd735cb1f78329ce9e9'});
// Legacy pair stays available only to historical review callers. Native composition uses the new pair.
export const PLAYTEST_STATUS_PINS=Object.freeze({catalog_blob:'898010f6161f9919b9c2faa8324cb9b98f18fd9f',policy_blob:'5d0d6249830e9a42b9fb018e65ba6e37e94debe1'});
export function validStatusPins(p){return p!==null&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(p).length===2&&[STATUS_PINS,PLAYTEST_STATUS_PINS].some(pair=>Object.keys(pair).every(k=>p[k]===pair[k]));}
export function projectB2VerifiedAbilityPage(w,s,catalog,policy,pins){
 if(!validStatusPins(pins))throw Error('unverified review definition pins');
 const scope={world_id:w.world_id,epoch_id:w.epoch_id,actor_id:w.player.actor_id,actor_visible_revision:w.revision};
 const root=s.acquisition,a=root.actors[scope.actor_id];
 if(root.world!==scope.world_id||root.epoch!==scope.epoch_id||root.revision!==scope.actor_visible_revision||!a)throw Error('foreign ability replay');
 const awakened=a.core!==null;
 if(awakened!==!!s.progression||(!awakened&&a.potential!==null)|| (awakened&&a.basicUnderstanding!==true))throw Error('inconsistent acquisition state');
 const p=s.progression;
 const gate=awakened?policy.abilities.find(x=>x.coreId===a.core):null;
 if(awakened&&!gate)throw Error('unknown core');
 const own={...scope,catalog_version:catalog.version,acquisition_state:awakened?'awakened':'unawakened',core_id:a.core,potential_rank:a.potential,core_mastery_credit:awakened?p.core:null,techniques:awakened?gate.techniques.map(t=>({technique_id:t.id,state:p.available.includes(t.id)?'available':policy.ranks.indexOf(a.potential)<policy.ranks.indexOf(t.minimumPotentialRank)?'locked_potential':'locked_mastery',mastery_credit:p.totals[t.id]??0})):[]};
 return buildM2AbilityPageReview({version:'ActorViewM1A-v1',...scope},own,catalog,policy,{...scope,version:'M2VerifiedAbilityReplay-review-v1',...pins,acquisition_state:own.acquisition_state,core_id:a.core,potential_rank:a.potential,progression:p});
}
