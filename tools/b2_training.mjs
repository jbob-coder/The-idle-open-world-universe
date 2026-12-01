// Review-only local training action. A completed practice interval is
// evidence of practice, not proof of improved attributes, earned credits or XP.
export const BALANCE_PRACTICE_ROW='TRAIN_BALANCE';
export const BALANCE_PRACTICE_MS=60000;
export const canPracticeBalance=(player,npcClock)=>npcClock===true&&player?.location_id==='LOC-0001'&&player.transit===null;
export const isBalancePractice=row=>row===BALANCE_PRACTICE_ROW;
