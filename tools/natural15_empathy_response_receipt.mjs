// Typed receipt for contextual Empathy response. Shape is not authority:
// the Clock must causally validate the preceding observed cue and NPC reply.
import {MAX_TICK} from './world_calendar.mjs';
import {validEmpathyObservationReceipt} from './natural15_empathy_observation.mjs';
export const empathyResponseRow='ASK_IF_NEEDS_SPACE';
export const empathyResponseVersion='natural15-empathy-response-v1';
const tick=x=>Number.isSafeInteger(x)&&x>=0&&x<=MAX_TICK;
const exact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
export function validEmpathyResponseReceipt(r,epoch){
 const rev=r?.resulting_public_head?.actor_visible_revision,reply=r?.visible_counterparty_response;
 return !!r&&r.world_id==='M1A-FIX'&&r.actor_id==='FIX-P'&&typeof r.epoch_id==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(r.epoch_id)&&r.epoch_id!=='E1'&&(epoch===undefined||r.epoch_id===epoch)&&r.source_row_id===empathyResponseRow&&r.content_version===empathyResponseVersion&&Number.isSafeInteger(rev)&&rev>=2&&r.source_choice_id===empathyResponseRow+'-'+(rev-1)&&tick(r.start_ms)&&tick(r.end_ms)&&r.end_ms-r.start_ms>=5000&&r.end_ms-r.start_ms<=9999&&Array.isArray(r.visible_event_ids)&&r.visible_event_ids.length===1&&r.visible_event_ids[0]==='FIX-PLAYER-'+rev&&Array.isArray(r.own_effects)&&r.own_effects.length===0&&Array.isArray(r.observed_facts)&&r.observed_facts.length===0&&r.activity_view===null&&(r.outcome==='failed_actual'&&reply===null||exact(reply,['source_id','text'])&&reply.source_id==='LOBBY-PERSON'&&(r.outcome==='completed'&&['A moment, please.','No, we can talk.'].includes(reply.text)||r.outcome==='refused'&&reply.text==='I cannot talk right now.'));
}
export function followsEmpathyCue(r,prior,epoch){
 return validEmpathyResponseReceipt(r,epoch)&&validEmpathyObservationReceipt(prior,r.epoch_id)&&prior.observed_facts.length===2&&prior.resulting_public_head.actor_visible_revision+1===r.resulting_public_head.actor_visible_revision&&prior.end_ms===r.start_ms;
}
