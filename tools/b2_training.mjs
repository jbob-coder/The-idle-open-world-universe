import {isClinicApproachRoute} from './clinic_approach_review.mjs';
import {validNaturalValues as validNatural15Values,evaluateNaturalRequirement} from './natural_attributes_v10.mjs';
// Review-only local training action. A completed practice interval is
// evidence of practice, not proof of improved attributes, earned credits or XP.
export const BALANCE_PRACTICE_ROW='TRAIN_BALANCE';
export const BALANCE_PRACTICE_MS=60000;
// Independent home exercise, not a Balance course session.
export const STRENGTH_PRACTICE_ROW='TRAIN_STRENGTH';
export const STRENGTH_PRACTICE_VERSION='m1a-strength-practice-review-v1';
export const AGILITY_PRACTICE_ROW='TRAIN_AGILITY';
export const AGILITY_PRACTICE_VERSION='m1a-agility-practice-review-v1';
export const canPracticeBalance=(player,npcClock)=>npcClock===true&&player?.location_id==='LOC-0001'&&player.transit===null;
export const isBalancePractice=row=>row===BALANCE_PRACTICE_ROW;

// Version 1 provisional training-course milestone, separate from natural Balance.
// Repeated basic drills beyond the foundation milestone give no extra unlock credit.
export const CONTROL_PRACTICE_ROW='TRAIN_CONTROL';
export const FOUNDATION_REQUIRED=3;
export const trainingRows=Object.freeze([BALANCE_PRACTICE_ROW,CONTROL_PRACTICE_ROW]);
export const isTrainingPractice=row=>trainingRows.includes(row);
export function advanceFoundation(count,row){
 if(!Number.isSafeInteger(count)||count<0||count>FOUNDATION_REQUIRED)throw Error('invalid foundation progress');
 return isBalancePractice(row)?Math.min(FOUNDATION_REQUIRED,count+1):count;
}
export function canPracticeTraining(player,npcClock,row,foundation){
 return canPracticeBalance(player,npcClock)&&(isBalancePractice(row)||(row===CONTROL_PRACTICE_ROW&&foundation===FOUNDATION_REQUIRED));
}

// Shared public receipt shape; admission and chronological replay remain separate.
export function validTrainingReceipt(r){
 return isTrainingPractice(r?.source_row_id)&&Number.isSafeInteger(r.start_ms)&&r.start_ms>=0&&Number.isSafeInteger(r.end_ms)&&r.end_ms-r.start_ms===BALANCE_PRACTICE_MS&&r.outcome==='completed'&&Array.isArray(r.own_effects)&&r.own_effects.length===0&&r.visible_counterparty_response===null&&Array.isArray(r.observed_facts)&&r.observed_facts.length===0&&r.activity_view===null;
}

export function validStrengthPracticeReceipt(r){
 return r?.source_row_id===STRENGTH_PRACTICE_ROW&&r.content_version===STRENGTH_PRACTICE_VERSION&&Number.isSafeInteger(r.start_ms)&&r.start_ms>=0&&Number.isSafeInteger(r.end_ms)&&r.end_ms-r.start_ms===BALANCE_PRACTICE_MS&&r.outcome==='completed'&&Array.isArray(r.own_effects)&&r.own_effects.length===0&&r.visible_counterparty_response===null&&Array.isArray(r.observed_facts)&&r.observed_facts.length===0&&r.activity_view===null;
}
export function validAgilityPracticeReceipt(r){
 return r?.source_row_id===AGILITY_PRACTICE_ROW&&r.content_version===AGILITY_PRACTICE_VERSION&&Number.isSafeInteger(r.start_ms)&&r.start_ms>=0&&Number.isSafeInteger(r.end_ms)&&r.end_ms-r.start_ms===BALANCE_PRACTICE_MS&&r.outcome==='completed'&&Array.isArray(r.own_effects)&&r.own_effects.length===0&&r.visible_counterparty_response===null&&Array.isArray(r.observed_facts)&&r.observed_facts.length===0&&r.activity_view===null;
}

// Prospective admission rule, not a retroactive constraint on valid old receipts.
// World time only. Basic drills remain available; this is a course spacing rule,
// not simulated physiology or proof of adequate rest.
export const CONTROL_SPACING_MS=60000;
export function controlSpacingRemaining(lastControlEnd,now){
 if(!Number.isSafeInteger(now)||now<0)throw Error('invalid training clock');
 if(lastControlEnd===null)return 0;
 if(!Number.isSafeInteger(lastControlEnd)||lastControlEnd<0||lastControlEnd>now)throw Error('invalid control practice end');
 return Math.max(0,CONTROL_SPACING_MS-(now-lastControlEnd));
}

// Explicit provisional natural Balance review. The existing Clock transaction
// owns the state; this reducer never writes, grants XP or changes other stats.
const balanceExact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const balanceInt=n=>Number.isSafeInteger(n)&&n>=0;
const balanceId=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(s);
const balanceCheck=(ok,msg='invalid natural Balance review')=>{if(!ok)throw Error(msg);};
export const NATURAL_BALANCE_CAP=20;
// V2 extends the SAME persisted natural attribute authority, not a second writer.
export const NATURAL_ATTRIBUTE_IDS=Object.freeze(["strength","agility","endurance","movement_speed","durability","dexterity","flexibility","coordination","balance","recovery","intelligence","perception","willpower","awareness","composure","memory","concentration","reasoning","creativity","adaptability","charisma","persuasion","empathy","leadership","deception","intimidation","negotiation","social_awareness"]);
function validNaturalValues(v){
 return balanceExact(v,NATURAL_ATTRIBUTE_IDS)&&NATURAL_ATTRIBUTE_IDS.every(id=>balanceInt(v[id])&&v[id]<=NATURAL_BALANCE_CAP);
}
// V3 is a separate opt-in calibration; old V1/V2 worlds retain fixed travel.
const validWalkingRates=r=>Array.isArray(r)&&r.length===21&&Object.keys(r).length===21&&Array.from({length:21},(_,i)=>i).every(i=>Object.hasOwn(r,i)&&balanceInt(r[i])&&r[i]<=3000&&(i===0?r[i]===0:r[i]>0&&r[i]>=r[i-1]));
// V5 recovery periods are explicit provisional calibration, never generated from a UI value.
const validRecoveryPeriods=r=>Array.isArray(r)&&r.length===21&&Object.keys(r).length===21&&Array.from({length:21},(_,i)=>i).every(i=>Object.hasOwn(r,i)&&balanceInt(r[i])&&r[i]<=86400000&&(i===0?r[i]===0:r[i]>0&&(i===1||r[i]<=r[i-1])));
const copyNaturalPolicy=p=>p.version===10?{...p,initial_values:{...p.initial_values},npc_values:{...p.npc_values},controlled_strike_min:{...p.controlled_strike_min},hp_recovery_periods_ms:[...p.hp_recovery_periods_ms]}:p.version===1?{...p}:{...p,initial_values:{...p.initial_values},...(p.version>=3?{walking_rates_mm_per_s:[...p.walking_rates_mm_per_s]}:{}),...(p.version>=4?{controlled_strike_min:{...p.controlled_strike_min}}:{}),...(p.version>=5?{hp_recovery_periods_ms:[...p.hp_recovery_periods_ms]}:{})};
const validConditioningThreshold=n=>balanceInt(n)&&n>=60000&&n<=86400000&&n%60000===0;
const conditioningThreshold=p=>p.version>=7?p.endurance_conditioning_ms_per_point:p.endurance_work_ms_per_point;
export function validNaturalBalancePolicy(p){
 if(p?.version===10)return balanceExact(p,['version','policy_id','initial_values','npc_values','controlled_strike_min','hp_recovery_periods_ms'])&&p.policy_id==='NATURAL-15-REVIEW'&&validNatural15Values(p.initial_values)&&validNatural15Values(p.npc_values)&&balanceExact(p.controlled_strike_min,['quick_agility','heavy_balance'])&&Object.values(p.controlled_strike_min).every(x=>Number.isInteger(x)&&x>=1&&x<=20)&&validRecoveryPeriods(p.hp_recovery_periods_ms);
 const common=balanceInt(p?.initial_value)&&p.initial_value<=NATURAL_BALANCE_CAP&&p.sessions_per_point===2;
 if(!common)return false;
 if(p.version===1)return balanceExact(p,['version','policy_id','initial_value','sessions_per_point'])&&p.policy_id==='BALANCE-VERTICAL-REVIEW';
 const full=validNaturalValues(p.initial_values)&&p.initial_values.balance===p.initial_value;
 if(p.version===2)return balanceExact(p,['version','policy_id','initial_value','sessions_per_point','initial_values'])&&p.policy_id==='NATURAL-SHEET-REVIEW'&&full;
 const movementKeys=['version','policy_id','initial_value','sessions_per_point','initial_values','walking_rates_mm_per_s'];
 if(p.version===3)return balanceExact(p,movementKeys)&&p.policy_id==='NATURAL-MOVEMENT-REVIEW'&&full&&validWalkingRates(p.walking_rates_mm_per_s);
 const limits=p.controlled_strike_min;
 const tacticalKeys=[...movementKeys,'controlled_strike_min'];
 const tactical=full&&validWalkingRates(p.walking_rates_mm_per_s)&&balanceExact(limits,['quick_agility','heavy_balance'])&&Object.values(limits).every(x=>balanceInt(x)&&x<=NATURAL_BALANCE_CAP);
 if(p.version===4)return balanceExact(p,tacticalKeys)&&p.policy_id==='NATURAL-TACTICAL-REVIEW'&&tactical;
 const recoveryKeys=[...tacticalKeys,'hp_recovery_periods_ms'];
 const recovery=tactical&&validRecoveryPeriods(p.hp_recovery_periods_ms);
 if(p.version===5)return balanceExact(p,recoveryKeys)&&p.policy_id==='NATURAL-RECOVERY-REVIEW'&&recovery;
 if(p.version===6)return balanceExact(p,[...recoveryKeys,'endurance_work_ms_per_point'])&&p.policy_id==='NATURAL-WORK-CONDITIONING-REVIEW'&&recovery&&validConditioningThreshold(p.endurance_work_ms_per_point);
 const walkKeys=[...recoveryKeys,'endurance_conditioning_ms_per_point'];
 const walk=recovery&&validConditioningThreshold(p.endurance_conditioning_ms_per_point);
 if(p.version===7)return balanceExact(p,walkKeys)&&p.policy_id==='NATURAL-WALK-CONDITIONING-REVIEW'&&walk;
 const sessions=n=>Number.isSafeInteger(n)&&n>=2&&n<=120;
 const strength=walk&&sessions(p.strength_sessions_per_point),strengthKeys=[...walkKeys,'strength_sessions_per_point'];
 if(p.version===8)return balanceExact(p,strengthKeys)&&p.policy_id==='NATURAL-STRENGTH-PRACTICE-REVIEW'&&strength;
 return p.version===9&&balanceExact(p,[...strengthKeys,'agility_sessions_per_point'])&&p.policy_id==='NATURAL-AGILITY-PRACTICE-REVIEW'&&strength&&sessions(p.agility_sessions_per_point);
}
export function openNaturalBalance(w,p){
 balanceCheck(validNaturalBalancePolicy(p)&&w?.world_id==='M1A-FIX'&&balanceId(w.epoch_id)&&w.epoch_id!=='E1'&&w.player?.actor_id==='FIX-P'&&w.revision===0&&balanceInt(w.now_ms),'natural Balance requires explicit fresh review');
 if(p.version===10){balanceCheck(w.npc?.actor_id==='FIX-W','natural 15 NPC scope mismatch');return {version:2,world_id:w.world_id,epoch_id:w.epoch_id,actor_id:w.player.actor_id,revision:0,through_ms:w.now_ms,policy:copyNaturalPolicy(p)};}
 return {version:1,world_id:w.world_id,epoch_id:w.epoch_id,actor_id:w.player.actor_id,revision:0,through_ms:w.now_ms,policy:copyNaturalPolicy(p),value:p.initial_value,toward_next:0,last_control_end_ms:null,...(p.version>=6?{endurance_value:p.initial_values.endurance,endurance_toward_next_ms:0}:{}),...(p.version>=8?{strength_value:p.initial_values.strength,strength_toward_next:0,last_strength_end_ms:null}:{}),...(p.version===9?{agility_value:p.initial_values.agility,agility_toward_next:0,last_agility_end_ms:null}:{})};
}
function validNaturalBalanceState(s){
 if(s?.policy?.version===10)return balanceExact(s,['version','world_id','epoch_id','actor_id','revision','through_ms','policy'])&&s.version===2&&s.world_id==='M1A-FIX'&&balanceId(s.epoch_id)&&s.epoch_id!=='E1'&&s.actor_id==='FIX-P'&&balanceInt(s.revision)&&balanceInt(s.through_ms)&&validNaturalBalancePolicy(s.policy);
 const work=[6,7,8,9].includes(s?.policy?.version),strength=[8,9].includes(s?.policy?.version),agility=s?.policy?.version===9;
 return balanceExact(s,['version','world_id','epoch_id','actor_id','revision','through_ms','policy','value','toward_next','last_control_end_ms',...(work?['endurance_value','endurance_toward_next_ms']:[]),...(strength?['strength_value','strength_toward_next','last_strength_end_ms']:[]),...(agility?['agility_value','agility_toward_next','last_agility_end_ms']:[])])&&s.version===1&&s.world_id==='M1A-FIX'&&balanceId(s.epoch_id)&&s.epoch_id!=='E1'&&s.actor_id==='FIX-P'&&balanceInt(s.revision)&&balanceInt(s.through_ms)&&validNaturalBalancePolicy(s.policy)&&balanceInt(s.value)&&s.value>=s.policy.initial_value&&s.value<=NATURAL_BALANCE_CAP&&balanceInt(s.toward_next)&&s.toward_next<s.policy.sessions_per_point&&(s.value!==NATURAL_BALANCE_CAP||s.toward_next===0)&&(s.last_control_end_ms===null||(balanceInt(s.last_control_end_ms)&&s.last_control_end_ms<=s.through_ms))&&(!work||(balanceInt(s.endurance_value)&&s.endurance_value>=s.policy.initial_values.endurance&&s.endurance_value<=NATURAL_BALANCE_CAP&&balanceInt(s.endurance_toward_next_ms)&&(s.policy.version>=7||s.endurance_toward_next_ms%60000===0)&&s.endurance_toward_next_ms<conditioningThreshold(s.policy)&&(s.endurance_value!==NATURAL_BALANCE_CAP||s.endurance_toward_next_ms===0)))&&(!strength||(balanceInt(s.strength_value)&&s.strength_value>=s.policy.initial_values.strength&&s.strength_value<=NATURAL_BALANCE_CAP&&balanceInt(s.strength_toward_next)&&s.strength_toward_next<s.policy.strength_sessions_per_point&&(s.strength_value!==NATURAL_BALANCE_CAP||s.strength_toward_next===0)&&(s.last_strength_end_ms===null||(balanceInt(s.last_strength_end_ms)&&s.last_strength_end_ms<=s.through_ms))))&&(!agility||(balanceInt(s.agility_value)&&s.agility_value>=s.policy.initial_values.agility&&s.agility_value<=NATURAL_BALANCE_CAP&&balanceInt(s.agility_toward_next)&&s.agility_toward_next<s.policy.agility_sessions_per_point&&(s.agility_value!==NATURAL_BALANCE_CAP||s.agility_toward_next===0)&&(s.last_agility_end_ms===null||(balanceInt(s.last_agility_end_ms)&&s.last_agility_end_ms<=s.through_ms))));
}
// Only current, replay-validated V8 player state may offer independent practice.
export function canPracticeStrength(player,npcClock,s,now){
 if(![8,9].includes(s?.policy?.version))return false;
 balanceCheck(validNaturalBalanceState(s)&&s.actor_id===player?.actor_id&&s.through_ms===now,'strength practice state scope mismatch');
 return canPracticeBalance(player,npcClock)&&s.strength_value<NATURAL_BALANCE_CAP&&controlSpacingRemaining(s.last_strength_end_ms,now)===0;
}
export function canPracticeAgility(player,npcClock,s,now){
 if(s?.policy?.version!==9)return false;
 balanceCheck(validNaturalBalanceState(s)&&s.actor_id===player?.actor_id&&s.through_ms===now,'agility practice state scope mismatch');
 return canPracticeBalance(player,npcClock)&&s.agility_value<NATURAL_BALANCE_CAP&&controlSpacingRemaining(s.last_agility_end_ms,now)===0;
}
// Called only after authoritative receipt admission; reconstruct from genesis
// in the same causal replay as economy/health. No new receipt version.
function addConditioningTime(s,elapsed){
 if(s.endurance_value===NATURAL_BALANCE_CAP)return;
 const required=conditioningThreshold(s.policy),total=s.endurance_toward_next_ms+elapsed;
 s.endurance_value=Math.min(NATURAL_BALANCE_CAP,s.endurance_value+Math.floor(total/required));
 s.endurance_toward_next_ms=s.endurance_value===NATURAL_BALANCE_CAP?0:total%required;
}
export function advanceNaturalBalance(s,r,walkContext=null){
 balanceCheck(validNaturalBalanceState(s)&&r?.world_id===s.world_id&&r.epoch_id===s.epoch_id&&r.actor_id===s.actor_id&&r.resulting_public_head?.actor_visible_revision===s.revision+1&&r.source_choice_id===r.source_row_id+'-'+s.revision&&r.start_ms===s.through_ms&&balanceInt(r.end_ms)&&r.end_ms>r.start_ms,'natural Balance receipt scope mismatch');
 if(s.policy.version===10){
  balanceCheck(walkContext===null,'legacy conditioning context not allowed in natural 15');
  balanceCheck(![STRENGTH_PRACTICE_ROW,AGILITY_PRACTICE_ROW].includes(r.source_row_id),'legacy stat-growth practice not allowed in natural 15');
  if(r.source_row_id===CONTROL_PRACTICE_ROW)balanceCheck(validTrainingReceipt(r),'invalid controlled practice receipt');
  return {...s,policy:copyNaturalPolicy(s.policy),revision:s.revision+1,through_ms:r.end_ms};
 }
 // This optional context is supplied only by the trusted Clock, from its
 // pre-action route and exact duration after causal admission/replay. It is
 // not a receipt field or a player-supplied authorization.
 if(walkContext!==null)balanceCheck([7,8,9].includes(s.policy.version)&&['TRAVEL','RETURN','RESUME'].includes(r.source_row_id)&&balanceExact(walkContext,['route_id','duration_ms'])&&isClinicApproachRoute(walkContext.route_id)&&balanceInt(walkContext.duration_ms)&&walkContext.duration_ms>0&&walkContext.duration_ms<=30000&&walkContext.duration_ms===r.end_ms-r.start_ms,'invalid batched conditioning context');
 const next={...s,policy:copyNaturalPolicy(s.policy),revision:s.revision+1,through_ms:r.end_ms};
 if(r.source_row_id===STRENGTH_PRACTICE_ROW){
  balanceCheck([8,9].includes(s.policy.version)&&validStrengthPracticeReceipt(r)&&s.strength_value<NATURAL_BALANCE_CAP&&controlSpacingRemaining(s.last_strength_end_ms,r.start_ms)===0,'strength practice not qualified');
  next.last_strength_end_ms=r.end_ms;
  next.strength_toward_next++;
  if(next.strength_toward_next===s.policy.strength_sessions_per_point){next.strength_value++;next.strength_toward_next=0;}
  return next;
 }
 if(r.source_row_id===AGILITY_PRACTICE_ROW){
  balanceCheck(s.policy.version===9&&validAgilityPracticeReceipt(r)&&s.agility_value<NATURAL_BALANCE_CAP&&controlSpacingRemaining(s.last_agility_end_ms,r.start_ms)===0,'agility practice not qualified');
  next.last_agility_end_ms=r.end_ms;
  next.agility_toward_next++;
  if(next.agility_toward_next===s.policy.agility_sessions_per_point){next.agility_value++;next.agility_toward_next=0;}
  return next;
 }
 // Clock authenticates admission and effects before this reducer. Completed
 // conditioning work is independent of whether its wage has been paid.
 if(s.policy.version>=6&&r.source_row_id==='WORK_SHIFT'){
  const e=r.own_effects?.[0];
  balanceCheck(r.outcome==='completed'&&r.end_ms-r.start_ms===60000&&Array.isArray(r.own_effects)&&r.own_effects.length===1&&balanceExact(e,['kind','earned_minor','paid_minor','payable_minor'])&&e.kind==='work_wage'&&[e.earned_minor,e.paid_minor,e.payable_minor].every(balanceInt)&&r.visible_counterparty_response===null&&Array.isArray(r.observed_facts)&&r.observed_facts.length===0&&r.activity_view===null,'invalid conditioning work receipt');
  addConditioningTime(next,60000);
  return next;
 }
 // Clock authenticates the actual walking route, interval and outcome first.
 // Arrival has no distance field; never invent a distance here.
 if(s.policy.version>=7&&['TRAVEL','RETURN','RESUME'].includes(r.source_row_id)){
  const e=r.own_effects?.[0],duration=r.end_ms-r.start_ms;
  balanceCheck(Array.isArray(r.own_effects)&&r.own_effects.length===1&&r.visible_counterparty_response===null&&Array.isArray(r.observed_facts)&&r.observed_facts.length===0&&duration<=(walkContext===null?3000:walkContext.duration_ms)&&naturalWalkingRate(s)>0,'invalid conditioning walk receipt');
  if(r.outcome==='completed')balanceCheck(balanceExact(e,['kind','location_label'])&&e.kind==='arrival'&&typeof e.location_label==='string'&&e.location_label.trim().length>0&&r.activity_view===null,'invalid conditioning arrival');
  else {
   balanceCheck(r.outcome==='interrupted'&&balanceExact(e,['kind','traversed_mm','remaining_mm'])&&e.kind==='travel_progress'&&balanceInt(e.traversed_mm)&&balanceInt(e.remaining_mm)&&e.remaining_mm>0&&balanceExact(r.activity_view,['remaining_mm'])&&r.activity_view.remaining_mm===e.remaining_mm,'invalid conditioning travel progress');
   if(e.traversed_mm===0)return next;
  }
  addConditioningTime(next,duration);
  return next;
 }
 if(r.source_row_id!==CONTROL_PRACTICE_ROW)return next;
 balanceCheck(validTrainingReceipt(r)&&controlSpacingRemaining(s.last_control_end_ms,r.start_ms)===0,'natural Balance practice not qualified');
 next.last_control_end_ms=r.end_ms;
 if(next.value<NATURAL_BALANCE_CAP){
  next.toward_next++;
  if(next.toward_next===s.policy.sessions_per_point){next.value++;next.toward_next=0;}
 }
 return next;
}
export function projectNaturalBalance(s){
 balanceCheck(validNaturalBalanceState(s));
 if(s.policy.version===10)return {version:3,world_id:s.world_id,epoch_id:s.epoch_id,actor_id:s.actor_id,revision:s.revision,values:{...s.policy.initial_values}};
 return {version:s.policy.version===1?1:2,world_id:s.world_id,epoch_id:s.epoch_id,actor_id:s.actor_id,revision:s.revision,value:s.value,toward_next:s.value===NATURAL_BALANCE_CAP?null:s.toward_next,required:s.value===NATURAL_BALANCE_CAP?null:s.policy.sessions_per_point,...(s.policy.version!==1?{values:{...s.policy.initial_values,balance:s.value,...(s.policy.version>=6?{endurance:s.endurance_value}:{}),...(s.policy.version>=8?{strength:s.strength_value}:{}),...(s.policy.version===9?{agility:s.agility_value}:{})}}:{})};
}
export function validNaturalBalanceStatus(s,v){
 if(s?.version===3)return balanceExact(s,['version','world_id','epoch_id','actor_id','revision','values'])&&validNatural15Values(s.values)&&s.world_id==='M1A-FIX'&&s.world_id===v?.world_id&&balanceId(s.epoch_id)&&s.epoch_id!=='E1'&&s.epoch_id===v.epoch_id&&s.actor_id==='FIX-P'&&s.actor_id===v.actor_id&&balanceInt(s.revision)&&s.revision===v.actor_visible_revision;
 return (s?.version===1||s?.version===2)&&balanceExact(s,['version','world_id','epoch_id','actor_id','revision','value','toward_next','required',...(s.version===2?['values']:[])])&&(s.version===1||(validNaturalValues(s.values)&&s.values.balance===s.value))&&s.world_id==='M1A-FIX'&&s.world_id===v?.world_id&&balanceId(s.epoch_id)&&s.epoch_id!=='E1'&&s.epoch_id===v.epoch_id&&s.actor_id==='FIX-P'&&s.actor_id===v.actor_id&&balanceInt(s.revision)&&s.revision===v.actor_visible_revision&&balanceInt(s.value)&&s.value<=NATURAL_BALANCE_CAP&&(s.value===NATURAL_BALANCE_CAP?s.toward_next===null&&s.required===null:s.required===2&&balanceInt(s.toward_next)&&s.toward_next<s.required);
}

// Read only from the existing replay-validated attribute state. For this
// version Movement speed is fixed at genesis; a future growth policy must
// consume the historical value at each receipt, not today's value.
export function naturalWalkingRate(s){
 if(s===undefined||s===null)return 1000;
 balanceCheck(validNaturalBalanceState(s));
 return s.policy.version>=3&&s.policy.version!==10?s.policy.walking_rates_mm_per_s[s.policy.initial_values.movement_speed]:1000;
}

// Controlled practice qualification only; not a damage or hit probability formula.
export function controlledStrikeRequirement(w,threat){
 if(!['light','heavy','opening'].includes(threat))throw Error('invalid tactical threat');
 const s=w?.natural_balance;
 if(![4,5,6,7,8,9,10].includes(s?.policy?.version))return null;
 balanceCheck(validNaturalBalanceState(s)&&s.world_id===w.world_id&&s.epoch_id===w.epoch_id&&s.actor_id===w.player?.actor_id&&s.revision===w.revision&&s.through_ms===w.now_ms,'natural tactical state scope mismatch');
 if(threat==='opening')return null;
 if(s.policy.version===10){const quick=threat==='light',attribute=quick?'Agility':'Balance',attribute_id=quick?'agility':'balance',minimum=s.policy.controlled_strike_min[quick?'quick_agility':'heavy_balance'];return evaluateNaturalRequirement(s.policy.initial_values,{kind:'minimum',attribute_id,minimum})?null:{attribute,minimum};}
 const quick=threat==='light',attribute=quick?'Agility':'Balance',value=quick?(s.policy.version===9?s.agility_value:s.policy.initial_values.agility):s.value,minimum=quick?s.policy.controlled_strike_min.quick_agility:s.policy.controlled_strike_min.heavy_balance;
 return value<minimum?{attribute,minimum}:null;
}

// Recovery is fixed at genesis in V5. H1 post-stage projection may use the
// pre-action natural snapshot; advance itself must authenticate its revision.
// V10 review is scoped to the existing two-human fixture. No values are generated from an actor ID.
export function natural15ActorValues(w,actorId,strict=false){
 const s=w?.natural_balance;
 if(s?.policy?.version!==10)return null;
 balanceCheck(validNaturalBalanceState(s)&&s.world_id===w.world_id&&s.epoch_id===w.epoch_id&&s.actor_id===w.player?.actor_id&&w.npc?.actor_id==='FIX-W','natural 15 actor scope mismatch');
 if(strict)balanceCheck(s.revision===w.revision&&s.through_ms===w.now_ms,'natural 15 actor revision mismatch');
 balanceCheck(actorId===s.actor_id||actorId===w.npc.actor_id,'unknown natural 15 actor');
 return {...(actorId===s.actor_id?s.policy.initial_values:s.policy.npc_values)};
}
export function naturalRecoveryPeriod(w,fallback,strict=false,actorId=w?.player?.actor_id){
 const v10=natural15ActorValues(w,actorId,strict);
 if(v10)return w.natural_balance.policy.hp_recovery_periods_ms[v10.recovery];
 if(actorId!==w?.player?.actor_id)return fallback;
 const s=w?.natural_balance;
 if(s===undefined||s===null)return fallback;
 balanceCheck(validNaturalBalanceState(s)&&s.world_id===w.world_id&&s.epoch_id===w.epoch_id&&s.actor_id===w.player?.actor_id,'natural recovery state scope mismatch');
 if(strict)balanceCheck(s.revision===w.revision&&s.through_ms===w.now_ms,'natural recovery state revision mismatch');
 return s.policy.version>=5?s.policy.hp_recovery_periods_ms[s.policy.initial_values.recovery]:fallback;
}
