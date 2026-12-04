// Review-only D3/D5 projector adapter. No runtime import or persistence authority.
// Inputs must be controller-validated frames and host-approved origin data.
// Exact receipt prefix is held in memory as an oracle, not a save format.
// The prospective-only policy is a proposal; no production rate or baseline is set.
import {projectNaturalBalance} from '../natural_balance_progression.mjs';

const exact=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&
 Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const scopeKeys=['world_id','epoch_id','actor_id'];
const sameScope=(view,origin)=>scopeKeys.every(k=>view?.[k]===origin[k]);

export function bindProspectiveBalanceCandidate(anchorFrame,origin){
 if(!exact(origin,[...scopeKeys,'start_ms','balance','policy'])||
    !exact(origin.policy,['version','controlled_ms_per_point'])||
    !anchorFrame?.view||!sameScope(anchorFrame.view,origin)||
    origin.start_ms!==anchorFrame.view.now_ms||
    !Array.isArray(anchorFrame.segments))return null;
 const revision=anchorFrame.view.actor_visible_revision,tick=origin.start_ms;
 if(!Number.isSafeInteger(revision)||revision<0||revision!==anchorFrame.segments.length)return null;
 // Use the actual full-history projector to validate the frame, rate and baseline.
 // Its genesis start is distinct from the new origin time.
 let genesis;
 try{genesis=revision?JSON.parse(anchorFrame.segments[0].receipt_bytes).start_ms:tick;}
 catch{return null;}
 const policy=Object.freeze({...origin.policy});
 const historyOrigin=Object.freeze({...origin,start_ms:genesis,policy});
 const anchor=projectNaturalBalance(anchorFrame.view,anchorFrame.segments,historyOrigin);
 if(!anchor)return null;
 const prefix=Object.freeze(anchorFrame.segments.map(s=>s.receipt_bytes));
 const anchorEligible=anchor.eligible_controlled_ms,baseline=anchor.initial_balance;
 return Object.freeze({project(frame){
  const view=frame?.view,segments=frame?.segments;
  if(!sameScope(view,historyOrigin)||!Array.isArray(segments)||
     segments.length<revision||view.now_ms<tick||
     !prefix.every((bytes,i)=>segments[i]?.receipt_bytes===bytes))return null;
  const full=projectNaturalBalance(view,segments,historyOrigin);
  if(!full)return null;
  if(segments.length===revision&&view.now_ms!==tick)return null;
  if(segments.length>revision){
   // Full history has already been validated by the actual projector.
   if(JSON.parse(segments[revision].receipt_bytes).start_ms!==tick)return null;
  }
  const eligible=full.eligible_controlled_ms-anchorEligible;
  if(!Number.isSafeInteger(eligible)||eligible<0||eligible>view.now_ms-tick)return null;
  const cost=policy.controlled_ms_per_point;
  const gained=Math.min(20-baseline,Math.floor(eligible/cost)),value=baseline+gained;
  return Object.freeze({policy_version:policy.version,controlled_ms_per_point:cost,
    anchor_revision:revision,initial_balance:baseline,natural_balance:value,
    points_gained:gained,eligible_controlled_ms:eligible,
    carry_ms:value===20?0:eligible-gained*cost,growth_available:value<20});
 }});
}
