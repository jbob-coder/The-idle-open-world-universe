// D5 candidate only. Do not bind to the live gateway until origin and policy
// are independently reviewed, persisted, and included in atomic replay.
// Input MUST be a controller-validated frame; this is not a receipt authenticator.
import {ageAt,anniversary,toTick,MAX_TICK} from './world_calendar.mjs';
import {projectB2Exploration} from './b2_chronicle.mjs';
import {projectB2PracticeHistory} from './b2_practice_history.mjs';
import {CONTROL_PRACTICE_ROW,BALANCE_PRACTICE_MS} from './b2_training.mjs';
export const NATURAL_BALANCE_POLICY_VERSION='natural-balance-v1';
const exact=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const tick=n=>Number.isSafeInteger(n)&&n>=0&&n<=MAX_TICK;
export function projectNaturalBalance(view,segments,origin){
 if(!exact(origin,['world_id','epoch_id','actor_id','start_ms','birth_civil','balance','policy'])||
    !view||!['world_id','epoch_id','actor_id'].every(k=>origin[k]===view[k])||
    !tick(origin.start_ms)||!tick(view.now_ms)||origin.start_ms>view.now_ms||
    !Number.isSafeInteger(origin.balance)||origin.balance<0||origin.balance>20||
    !exact(origin.policy,['version','controlled_ms_per_point'])||
    origin.policy.version!==NATURAL_BALANCE_POLICY_VERSION||
    !Number.isSafeInteger(origin.policy.controlled_ms_per_point)||
    origin.policy.controlled_ms_per_point<BALANCE_PRACTICE_MS||
    origin.policy.controlled_ms_per_point>MAX_TICK)return null;
 let age,plateau;
 try{
  ageAt(origin.birth_civil,origin.start_ms);
  age=ageAt(origin.birth_civil,view.now_ms);
  plateau=origin.birth_civil.year>9959?MAX_TICK+1:toTick(anniversary(origin.birth_civil,40));
 }catch{return null;}
 const exploration=projectB2Exploration(view,segments);
 const history=projectB2PracticeHistory(view,segments,exploration);
 if(!history)return null;
 let eligible_ms=0,excluded_ms=0;
 for(let i=0;i<segments.length;i++){
  const receipt=JSON.parse(segments[i].receipt_bytes);
  if(i===0&&receipt.start_ms!==origin.start_ms)return null;
  if(receipt.source_row_id!==CONTROL_PRACTICE_ROW)continue;
  const eligible=Math.max(0,Math.min(receipt.end_ms,plateau)-receipt.start_ms);
  eligible_ms+=eligible;excluded_ms+=receipt.end_ms-receipt.start_ms-eligible;
 }
 if(!segments.length&&origin.start_ms!==view.now_ms)return null;
 if(eligible_ms+excluded_ms!==history.control_sessions*BALANCE_PRACTICE_MS)return null;
 const cost=origin.policy.controlled_ms_per_point;
 const gained=Math.min(20-origin.balance,Math.floor(eligible_ms/cost)),value=origin.balance+gained;
 return Object.freeze({policy_version:NATURAL_BALANCE_POLICY_VERSION,controlled_ms_per_point:cost,
  age,initial_balance:origin.balance,natural_balance:value,points_gained:gained,
  eligible_controlled_ms:eligible_ms,plateau_controlled_ms:excluded_ms,
  carry_ms:value===20?0:eligible_ms-gained*cost,
  growth_available:age<40&&value<20});
}
