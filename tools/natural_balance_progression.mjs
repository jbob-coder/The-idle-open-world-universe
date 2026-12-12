// D5 candidate only. Do not bind to the live gateway until origin and policy
// are independently reviewed, persisted, and included in atomic replay.
// Input MUST be a controller-validated frame; this is not a receipt authenticator.
import {MAX_TICK} from './world_calendar.mjs';
import {projectB2Exploration} from './b2_chronicle.mjs';
import {projectB2PracticeHistory} from './b2_practice_history.mjs';
import {BALANCE_PRACTICE_MS} from './b2_training.mjs';
export const NATURAL_BALANCE_POLICY_VERSION='natural-balance-v2';
const exact=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const tick=n=>Number.isSafeInteger(n)&&n>=0&&n<=MAX_TICK;
// Explicit expectedEpoch is supplied by the trusted controller/host, never inferred from the frame.
// E1 default preserves the historical API. This remains a read-only candidate.
export function projectNaturalBalance(view,segments,origin,expectedEpoch='E1'){
 if(!exact(origin,['world_id','epoch_id','actor_id','start_ms','balance','policy'])||
    !view||origin.epoch_id!==expectedEpoch||!['world_id','epoch_id','actor_id'].every(k=>origin[k]===view[k])||
    !tick(origin.start_ms)||!tick(view.now_ms)||origin.start_ms>view.now_ms||
    !Number.isSafeInteger(origin.balance)||origin.balance<0||origin.balance>20||
    !exact(origin.policy,['version','controlled_ms_per_point'])||
    origin.policy.version!==NATURAL_BALANCE_POLICY_VERSION||
    !Number.isSafeInteger(origin.policy.controlled_ms_per_point)||
    origin.policy.controlled_ms_per_point<BALANCE_PRACTICE_MS||
    origin.policy.controlled_ms_per_point>MAX_TICK)return null;
 const exploration=projectB2Exploration(view,segments,expectedEpoch);
 const history=projectB2PracticeHistory(view,segments,exploration,expectedEpoch);
 if(!history)return null;
 if(segments.length?JSON.parse(segments[0].receipt_bytes).start_ms!==origin.start_ms:origin.start_ms!==view.now_ms)return null;
 const eligible_ms=history.control_sessions*BALANCE_PRACTICE_MS;
 if(!Number.isSafeInteger(eligible_ms)||eligible_ms>history.total_ms||eligible_ms>view.now_ms-origin.start_ms)return null;
 const cost=origin.policy.controlled_ms_per_point;
 const gained=Math.min(20-origin.balance,Math.floor(eligible_ms/cost)),value=origin.balance+gained;
 return Object.freeze({policy_version:NATURAL_BALANCE_POLICY_VERSION,controlled_ms_per_point:cost,
  initial_balance:origin.balance,natural_balance:value,points_gained:gained,
  eligible_controlled_ms:eligible_ms,
  carry_ms:value===20?0:eligible_ms-gained*cost,
  growth_available:value<20});
}
