// Explicit opt-in review branch of the existing world design, no new clock or writer.
export const recreationRoute='RTE-0013', recreationJunction='LOC-0005', recreationLocation='LOC-0014', recreationDistance=160000;
export const recreationOut='TRAVEL_RECREATION', recreationBack='RETURN_RECREATION', recreationVersion='m1a-recreation-route-review-v1';
export const recreationRows=Object.freeze([recreationOut,recreationBack]);
export const isRecreationRow=row=>recreationRows.includes(row);
export const isMovementRow=row=>['TRAVEL','RETURN','RESUME',...recreationRows].includes(row);
export function recreationLeg(location,row){return location===recreationJunction&&row===recreationOut?[recreationRoute,recreationLocation]:location===recreationLocation&&row===recreationBack?[recreationRoute,recreationJunction]:null;}
export function verifyRecreationGraph(graph){
 const r=graph.route(recreationRoute);
 if(!r||r.from!==recreationJunction||r.to!==recreationLocation||r.distance_m!==160||r.direction!=='both'||!r.modes.includes('walk')||graph.location(recreationJunction)?.name!=='Residential street junction'||graph.location(recreationLocation)?.name!=='Community recreation area'||graph.location(recreationLocation)?.kind!=='anchor')throw Error('recreation geography mismatch');
}
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const exact=(o,keys)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
export function validRecreationReceipt(r){
 const e=r?.own_effects?.[0],duration=r?.end_ms-r?.start_ms;
 // 160m cannot be completed in the first <=30s at the admitted <=3000mm/s.
 return r?.world_id==='M1A-FIX'&&r.actor_id==='FIX-P'&&typeof r.epoch_id==='string'&&r.epoch_id!=='E1'&&isRecreationRow(r.source_row_id)&&r.content_version===recreationVersion&&nat(r.start_ms)&&nat(r.end_ms)&&duration>0&&duration<=30000&&r.outcome==='interrupted'&&Array.isArray(r.own_effects)&&r.own_effects.length===1&&exact(e,['kind','traversed_mm','remaining_mm'])&&e.kind==='travel_progress'&&nat(e.traversed_mm)&&e.traversed_mm>0&&e.traversed_mm<=Math.floor(duration*3)&&nat(e.remaining_mm)&&e.remaining_mm>0&&e.traversed_mm+e.remaining_mm===recreationDistance&&exact(r.activity_view,['remaining_mm'])&&r.activity_view.remaining_mm===e.remaining_mm&&Array.isArray(r.observed_facts)&&r.observed_facts.length===0&&r.visible_counterparty_response===null;
}
