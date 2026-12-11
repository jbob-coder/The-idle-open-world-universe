// Read-only presentation for the existing Abilities route.
// The admitted session must supply its own explicit worldId/epochId and the
// replay-bound review projection. No fallback, unlock calculation or action.
export function abilityPageRows(view){
 const p=view?.abilityStatus;
 const unavailable={heading:'Ability information unavailable',rows:[],techniques:[]};
 if(!p||p.version!=='OwnAbilityStatusM2-review-v1'||p.review_only!==true||
    typeof view.worldId!=='string'||!view.worldId||typeof view.epochId!=='string'||!view.epochId||
    typeof view.actor!=='string'||!view.actor||!Number.isSafeInteger(view.revision)||view.revision<0||
    p.world_id!==view.worldId||p.epoch_id!==view.epochId||p.actor_id!==view.actor||p.actor_visible_revision!==view.revision||
    !Array.isArray(p.techniques))return unavailable;
 if(p.acquisition_state==='unknown')return unavailable;
 if(p.acquisition_state==='unawakened')return p.ability===null&&p.techniques.length===0?
   {heading:'Unawakened',rows:[],techniques:[]}:unavailable;
 const a=p.ability;
 if(p.acquisition_state!=='awakened'||!a||typeof a.name!=='string'||typeof a.potential_rank!=='string'||
    a.mastery_unit!=='quarter_ms_credit'||!Number.isSafeInteger(a.core_mastery_credit)||a.core_mastery_credit<0||!p.techniques.length)return unavailable;
 const states={available:'Available',locked_mastery:'Locked — mastery',locked_potential:'Locked — potential'};
 const techniques=[];
 for(const t of p.techniques){
  if(!t||!Object.hasOwn(states,t.state)||typeof t.technique_id!=='string'||typeof t.name!=='string'||typeof t.effect!=='string'||
     !Number.isSafeInteger(t.level)||t.level<1||!Number.isSafeInteger(t.mastery_credit)||t.mastery_credit<0||
     (t.state==='available'?t.learned_level!==t.level:t.learned_level!==null||t.mastery_credit!==0))return unavailable;
  const q=t.requirements;
  if(!q||typeof q.minimum_potential_rank!=='string'||!Number.isSafeInteger(q.core_full_credit_minutes)||q.core_full_credit_minutes<0||
    !Array.isArray(q.prior_techniques))return unavailable;
  const prerequisites=[];
  for(const v of q.prior_techniques){
   const prior=p.techniques.find(x=>x?.technique_id===v?.technique_id);
   if(!prior||!Number.isSafeInteger(v.full_credit_minutes)||v.full_credit_minutes<0)return unavailable;
   prerequisites.push(prior.name+' — '+v.full_credit_minutes+' full-credit min');
  }
  techniques.push({id:t.technique_id,name:t.name,effect:t.effect,state:states[t.state],
   level:t.learned_level===null?'Not learned':String(t.learned_level),mastery:String(t.mastery_credit/240000)+' full-credit min',
   requirements:['Potential '+q.minimum_potential_rank,'Core mastery '+q.core_full_credit_minutes+' full-credit min',...prerequisites]});
 }
 if(new Set(techniques.map(t=>t.id)).size!==techniques.length)return unavailable;
 return {heading:a.name,rows:[['Potential rank',a.potential_rank],['Core mastery',String(a.core_mastery_credit/240000)+' full-credit min']],techniques};
}
