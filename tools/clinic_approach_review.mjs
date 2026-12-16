// Review-only public approach; no clinical service or private interior authority.
const legs=Object.freeze([
 Object.freeze(['RTE-0004','LOC-0004','LOC-0005',100,'Building entrance','Residential street junction']),
 Object.freeze(['RTE-0005','LOC-0005','LOC-0006',200,'Residential street junction','Town services junction']),
 Object.freeze(['RTE-0008','LOC-0006','LOC-0009',80,'Town services junction','Community clinic'])
]);
export const isClinicApproachRoute=id=>legs.some(l=>l[0]===id);
// Structural projection only. Chronicle exposes these destinations solely after actual arrival.
export const clinicApproachProjectionPath=Object.freeze(legs.map(([route_id,,location_id,distance_m,,label])=>Object.freeze({route_id,location_id,distance_m,label})));
export function verifyClinicApproachGraph(graph){
 for(const [id,from,to,distance,fromName,toName] of legs){
  const r=graph.route(id);
  if(!r||r.from!==from||r.to!==to||r.distance_m!==distance||!r.modes.includes('walk')||r.direction!=='both'||graph.location(from)?.name!==fromName||graph.location(to)?.name!==toName||graph.location(to)?.kind!=='anchor')throw Error('clinic approach geography mismatch');
 }
}
export function clinicApproachLeg(location,row){
 const leg=legs.find(l=>row==='TRAVEL'?l[1]===location:row==='RETURN'?l[2]===location:false);
 return leg?[leg[0],row==='TRAVEL'?leg[2]:leg[1]]:null;
}
// Existing short interior intervals stay 3s; public approaches use a provisional
// 30s upper interval without passing the exact arrival boundary.
export function clinicApproachSliceMs(remaining,carry,rate,naturalPolicyVersion=0,batched=false){
 if(!Number.isSafeInteger(remaining)||remaining<=0||remaining>1000000000||!Number.isSafeInteger(carry)||carry<0||carry>=1000||!Number.isSafeInteger(rate)||rate<=0||rate>3000)throw RangeError('invalid clinic approach interval');
 // V7's receipt reducer authenticates at most 3s. Preserve that boundary
 // until a separately reviewed route-aware conditioning contract exists.
 // V10 has no natural conditioning growth; explicit batching uses the same route time.
 if(typeof batched!=='boolean'||!Number.isSafeInteger(naturalPolicyVersion)||naturalPolicyVersion<0||(batched&&![7,8,9,10].includes(naturalPolicyVersion)))throw RangeError('invalid natural policy version');
 return Math.min(naturalPolicyVersion>=7&&!batched?3000:30000,Math.ceil((remaining*1000-carry)/rate));
}
