// Review-only local training action. A completed practice interval is
// evidence of practice, not proof of improved attributes, earned credits or XP.
export const BALANCE_PRACTICE_ROW='TRAIN_BALANCE';
export const BALANCE_PRACTICE_MS=60000;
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


// Opt-in synthetic first natural attribute. Not a production balance curve.
// One existing world writer; replay derives progress from admitted receipts.
export const BALANCE_REVIEW_POLICY=Object.freeze({version:'balance-natural-review-v1',initial:7,control_min:8,steps_per_increase:4,cap:20});
const balanceExact=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const balanceNat=n=>Number.isSafeInteger(n)&&n>=0;
const balanceId=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(x);
const balanceOk=(v,m='invalid natural Balance review')=>{if(!v)throw Error(m);};
export function validOwnBalanceProgress(p,scope){
 return !!(balanceExact(p,['version','world_id','epoch_id','actor_id','revision','value','credit','required'])&&
  p.version===BALANCE_REVIEW_POLICY.version&&p.world_id==='M1A-FIX'&&p.epoch_id==='BALANCE-REVIEW-A'&&p.actor_id==='FIX-P'&&
  p.world_id===scope?.world_id&&p.epoch_id===scope?.epoch_id&&p.actor_id===scope?.actor_id&&p.revision===scope?.revision&&balanceNat(p.revision)&&
  balanceNat(p.value)&&p.value>=BALANCE_REVIEW_POLICY.initial&&p.value<=BALANCE_REVIEW_POLICY.cap&&balanceNat(p.credit)&&
  (p.value===BALANCE_REVIEW_POLICY.cap?p.credit===0&&p.required===0:p.required===BALANCE_REVIEW_POLICY.steps_per_increase&&p.credit<p.required));
}
export function createBalanceProgressReview(policy){
 balanceOk(balanceExact(policy,Object.keys(BALANCE_REVIEW_POLICY))&&Object.keys(BALANCE_REVIEW_POLICY).every(k=>policy[k]===BALANCE_REVIEW_POLICY[k]),'unreviewed Balance policy');
 policy=Object.freeze({...policy}); // Retain the exact admitted config, not a caller-owned mutable object.
 const scope=w=>({world_id:w.world_id,epoch_id:w.epoch_id,actor_id:w.player.actor_id,revision:w.revision});
 const worldOk=w=>w?.world_id==='M1A-FIX'&&w.epoch_id==='BALANCE-REVIEW-A'&&w.player?.actor_id==='FIX-P'&&balanceNat(w.revision)&&w.revision<Number.MAX_SAFE_INTEGER&&balanceNat(w.now_ms);
 function open(w){balanceOk(worldOk(w)&&w.revision===0);return {version:policy.version,...scope(w),through_ms:w.now_ms,value:policy.initial,credit:0};}
 function own(w,s){
  balanceOk(worldOk(w)&&balanceExact(s,['version','world_id','epoch_id','actor_id','revision','through_ms','value','credit'])&&s.through_ms===w.now_ms);
  const {through_ms,...rest}=s,p={...rest,required:s.value===policy.cap?0:policy.steps_per_increase};
  balanceOk(validOwnBalanceProgress(p,scope(w)));return Object.freeze(p);
 }
 function allowsControl(w,s){return own(w,s).value>=policy.control_min;}
 function advance(w,s,r,foundation,lastControlEnd){
  own(w,s);
  balanceOk(r&&r.world_id===w.world_id&&r.epoch_id===w.epoch_id&&r.actor_id===w.player.actor_id&&
    balanceId(r.source_row_id)&&r.source_choice_id===r.source_row_id+'-'+w.revision&&r.resulting_public_head?.actor_visible_revision===w.revision+1&&
    r.start_ms===w.now_ms&&balanceNat(r.end_ms)&&r.end_ms>r.start_ms,'invalid Balance receipt scope');
  const n={...s,revision:w.revision+1,through_ms:r.end_ms};
  if(isTrainingPractice(r.source_row_id)){
   balanceOk(validTrainingReceipt(r)&&canPracticeTraining(w.player,true,r.source_row_id,foundation),'invalid Balance practice evidence');
   if(r.source_row_id===CONTROL_PRACTICE_ROW)balanceOk(allowsControl(w,s)&&controlSpacingRemaining(lastControlEnd,w.now_ms)===0,'controlled practice not eligible');
   const qualifies=s.value<policy.control_min?isBalancePractice(r.source_row_id):r.source_row_id===CONTROL_PRACTICE_ROW;
   if(qualifies&&n.value<policy.cap){
    n.credit++;if(n.credit===policy.steps_per_increase){n.value++;n.credit=0;}
   }
  }
  own({...w,revision:n.revision,now_ms:n.through_ms},n);return n;
 }
 return Object.freeze({open,own,allowsControl,advance});
}
