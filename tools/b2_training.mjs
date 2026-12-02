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

// Shared public receipt shape; admission and chronological replay remain separate.
export function validTrainingReceipt(r){
 return isTrainingPractice(r?.source_row_id)&&Number.isSafeInteger(r.start_ms)&&r.start_ms>=0&&Number.isSafeInteger(r.end_ms)&&r.end_ms-r.start_ms===BALANCE_PRACTICE_MS&&r.outcome==='completed'&&Array.isArray(r.own_effects)&&r.own_effects.length===0&&r.visible_counterparty_response===null&&Array.isArray(r.observed_facts)&&r.observed_facts.length===0&&r.activity_view===null;
}
