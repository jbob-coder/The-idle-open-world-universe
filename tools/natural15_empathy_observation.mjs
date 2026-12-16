// Explicit authored review scene, not a general sensory or movement simulator.
// Clock commits this public behavior with LOOK; historical mode is unchanged.
import {MAX_TICK} from './world_calendar.mjs';
export const empathyObservationVersion='natural15-empathy-observation-v1';
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(x);
const tick=x=>Number.isSafeInteger(x)&&x>=0&&x<=MAX_TICK;
const exact=(x,k)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
function facts(end,revision,cue){
 const fact={fact_id:'FIX-LOOK-'+revision,source_id:'FIX-PLAYER-'+revision,as_of_ms:end,text:'Someone else is present in the shared lobby.',certainty:'observed'};
 return cue?[fact,{...fact,fact_id:fact.fact_id+'-CUE',text:'They step back and pause.'}]:[fact];
}
export function stageEmpathyObservation(player,npc,prior,start,end,revision){
 if(player?.actor_id!=='FIX-P'||player.transit!==null||player.location_id!=='LOC-0003'||npc?.world_id!=='M1A-FIX'||!id(npc.epoch_id)||npc.epoch_id==='E1'||npc.actor_id!=='FIX-W'||npc.location_id!==player.location_id||npc.condition?.life_status!=='living'||!tick(npc.opening_ms)||!tick(start)||!tick(end)||start<npc.opening_ms||end-start!==5000||!Number.isSafeInteger(revision)||revision<1)throw Error('invalid empathy observation scope');
 // A single authored gesture immediately following a successful greeting,
 // during a completed personal-time window. This is a scene rule, not
 // an inference that privacy or a work refusal necessarily implies a gesture.
 const boundary=npc.opening_ms+Math.floor((end-npc.opening_ms)/5000)*5000;
 const greeting=prior?.world_id===npc.world_id&&prior.epoch_id===npc.epoch_id&&prior.recipient_id===npc.actor_id&&prior.visitor==='LOBBY-VISITOR'&&prior.heard_action==='greeting'&&prior.outcome==='completed'&&tick(prior.acquired_ms)&&prior.acquired_ms>=npc.opening_ms&&prior.acquired_ms<=start&&start-prior.acquired_ms<5000;
 const personal=npc.decisions.some(d=>d.at_ms===boundary&&d.causal_event_id==='FIX-CLOCK-'+((boundary-npc.opening_ms)/5000)&&d.opportunity_id==='FIX-WORK-OP'&&d.decision_id==='FIX-REST'&&d.outcome==='refused');
 const free=!npc.allocations.some(a=>a.start_ms<end&&start<a.end_ms);
 return facts(end,revision,greeting&&personal&&free);
}
export function validEmpathyObservationReceipt(r,epoch){
 const rev=r?.resulting_public_head?.actor_visible_revision;
 if(!r||r.world_id!=='M1A-FIX'||r.actor_id!=='FIX-P'||!id(r.epoch_id)||r.epoch_id==='E1'||(epoch!==undefined&&r.epoch_id!==epoch)||r.source_row_id!=='LOOK'||r.content_version!==empathyObservationVersion||r.outcome!=='completed'||!tick(r.start_ms)||!tick(r.end_ms)||r.end_ms-r.start_ms!==5000||!Number.isSafeInteger(rev)||rev<1||r.source_choice_id!=='LOOK-'+(rev-1)||!Array.isArray(r.visible_event_ids)||r.visible_event_ids.length!==1||r.visible_event_ids[0]!=='FIX-PLAYER-'+rev||!Array.isArray(r.own_effects)||r.own_effects.length||r.activity_view!==null||r.visible_counterparty_response!==null||!Array.isArray(r.observed_facts)||![1,2].includes(r.observed_facts.length))return false;
 const expected=facts(r.end_ms,rev,r.observed_facts.length===2);
 return expected.every((f,i)=>exact(r.observed_facts[i],Object.keys(f))&&Object.keys(f).every(k=>r.observed_facts[i][k]===f[k]));
}
