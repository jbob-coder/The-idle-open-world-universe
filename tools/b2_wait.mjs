// Explicit stationary wait in the bounded NPC-clock B2 fixture, not a time skip.
export const MINUTE_WAIT_ROW='WAIT_MINUTE';
export const MINUTE_WAIT_MS=60000;
export const isMinuteWait=row=>row===MINUTE_WAIT_ROW;
export const canWaitMinute=(player,npcClock)=>npcClock===true&&player?.location_id==='LOC-0001'&&player.transit===null;
export function validMinuteWaitReceipt(r){
 return isMinuteWait(r?.source_row_id)&&Number.isSafeInteger(r.start_ms)&&r.start_ms>=0&&Number.isSafeInteger(r.end_ms)&&r.end_ms-r.start_ms===MINUTE_WAIT_MS&&r.outcome==='completed'&&Array.isArray(r.own_effects)&&r.own_effects.length===0&&r.visible_counterparty_response===null&&Array.isArray(r.observed_facts)&&r.observed_facts.length===0&&r.activity_view===null;
}

// Stationary home rest advances actual time only, not health or needs.
export const HOME_REST_ROW='REST_HOME';
export const HOME_REST_MS=300000;
export const isHomeRest=row=>row===HOME_REST_ROW;
export const canHomeRest=canWaitMinute;
export function validHomeRestReceipt(r){
 return isHomeRest(r?.source_row_id)&&Number.isSafeInteger(r.start_ms)&&r.start_ms>=0&&Number.isSafeInteger(r.end_ms)&&r.end_ms-r.start_ms===HOME_REST_MS&&r.outcome==='completed'&&Array.isArray(r.own_effects)&&r.own_effects.length===0&&r.visible_counterparty_response===null&&Array.isArray(r.observed_facts)&&r.observed_facts.length===0&&r.activity_view===null;
}
