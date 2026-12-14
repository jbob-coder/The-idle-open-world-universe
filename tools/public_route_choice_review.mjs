// A05 review-only: route choices at authored public junctions.
// No new route grants, clock, save writer or runtime activation.
// Caller must supply trusted visibility/access policy and a current scoped view.
import {localTravelRemainingMs,clockWalkSliceMs} from './local_travel_interval.mjs';
const MAX=315537897599999;
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const exact=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const fields=['world_id','epoch_id','actor_id','revision','now_ms','location_id','transit'];
const tokenFields=['world_id','epoch_id','actor_id','revision','now_ms','from','to','route_id','rate_mm_per_s'];
const integer=x=>Number.isSafeInteger(x)&&x>=0;
const check=(x,m)=>{if(!x)throw Error(m)};
export function createPublicRouteChoiceReview(graph,authorize){
 check(graph&&typeof graph.designLegsFrom==='function'&&typeof graph.location==='function'&&typeof authorize==='function','missing route authority');
 function choices(view,rate){
  check(exact(view,fields)&&[view.world_id,view.epoch_id,view.actor_id].every(id)&&integer(view.revision)&&integer(view.now_ms)&&view.now_ms<=MAX&&graph.location(view.location_id)&&integer(rate)&&rate<=3000,'invalid route choice scope');
  if(view.transit!==null||rate===0)return Object.freeze([]);
  const result=[];
  for(const leg of graph.designLegsFrom(view.location_id)){
   const destination=graph.location(leg.to);
   // Public anchors only; a private dwelling needs a distinct approved contract.
   if(destination?.kind!=='anchor')continue;
   const token=Object.freeze({world_id:view.world_id,epoch_id:view.epoch_id,actor_id:view.actor_id,revision:view.revision,now_ms:view.now_ms,from:view.location_id,to:leg.to,route_id:leg.route_id,rate_mm_per_s:rate});
   // A positive result explicitly means BOTH reveal permission and traversal.
   const allowed=authorize(token);
   check(allowed===true||allowed===false,'invalid route authority result');
   if(!allowed)continue;
   const transit=Object.freeze({calendar_version:'gregorian-ms-v1',route_id:leg.route_id,from:leg.from,to:leg.to,mode:'walk',started_ms:view.now_ms,last_ms:view.now_ms,progress_mm:0,carry:0,paused:false});
   // Do not offer a walk which cannot finish within the calendar boundary.
   if(Math.ceil(leg.distance_m*1000000/rate)>MAX-view.now_ms)continue;
   const duration_ms=localTravelRemainingMs(graph,transit,rate);
   const first_interval_ms=clockWalkSliceMs(leg.distance_m*1000,0,rate);
   result.push(Object.freeze({token,label:'Walk toward '+destination.name,distance_m:leg.distance_m,duration_ms,first_interval_ms,transit}));
  }
  return Object.freeze(result);
 }
 function resolve(view,rate,token){
  check(exact(token,tokenFields),'invalid route selection');
  const match=choices(view,rate).find(c=>tokenFields.every(k=>c.token[k]===token[k]));
  check(match,'stale or denied route selection');
  // Proposed transit only. Caller must stage via existing Clock/CAS and recheck authority.
  return match;
 }
 return Object.freeze({choices,resolve});
}
