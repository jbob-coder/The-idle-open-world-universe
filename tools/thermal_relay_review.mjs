// Review-only AB-00003. Host must authenticate contact, solid state, time,
// ownership, pinned definitions and commit both energy changes and mastery atomically.
import {createPilotMasteryReview,MAX_REVIEW_TICK} from './pilot_mastery_review.mjs';
const CORE='AB-00003';
export const THERMAL_ROWS=Object.freeze({TRAIN_THERMAL_EQUALIZE:CORE+'-N01',TRAIN_THERMAL_METERED:CORE+'-N02',TRAIN_THERMAL_EQUALIZE_2:CORE+'-N03'});
const check=x=>{if(!x)throw Error('invalid Thermal Relay review input');};
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const exact=(o,ks)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const B=BigInt,min=(...xs)=>xs.reduce((a,b)=>a<b?a:b);
const scope=['worldId','epochId','actorId','revision'];
function solid(s){check(exact(s,['id','kind','capacityMilliJPerK','energyMicroJ','contact','insulated'])&&id(s.id)&&s.kind==='nonliving_solid'&&nat(s.capacityMilliJPerK)&&s.capacityMilliJPerK>0&&nat(s.energyMicroJ)&&typeof s.contact==='boolean'&&typeof s.insulated==='boolean');return s;}
export function createThermalRelayReview(catalog,policy,daySlice){
 check(catalog?.version==='0.3.0-review'&&catalog.status==='inactive_review_only'&&catalog.policy?.runtimeAdmission===false&&typeof daySlice==='function');
 const matches=catalog.abilities.filter(a=>a.id===CORE);check(matches.length===1);
 const core=JSON.parse(JSON.stringify(matches[0])),mastery=createPilotMasteryReview(policy),ranks=[...policy.ranks];
 function reference(actor,techniqueId,sample,history){
  check(exact(actor,['actorId','coreId','rank','awakenedAtMs'])&&id(actor.actorId)&&actor.coreId===CORE&&ranks.includes(actor.rank));
  check(exact(sample,['actorId','startMs','endMs','first','second'])&&sample.actorId===actor.actorId&&nat(sample.startMs)&&nat(sample.endMs)&&sample.endMs<=MAX_REVIEW_TICK&&sample.endMs>sample.startMs&&sample.endMs-sample.startMs<=5000);
  const prior=mastery.replay(CORE,actor.rank,history,{awakenedAtMs:actor.awakenedAtMs,asOfMs:sample.startMs});check(prior.available.includes(techniqueId));
  const p=core.nodes.find(n=>n.id===techniqueId)?.parameters;
  check(p?.kind==='heat_relay'&&['maxRateMilliJPerSecond','maxTransferMilliJ','maxDeltaMilliK'].every(k=>nat(p[k])&&p[k]>0)&&(p.stopAtMilliK===null||nat(p.stopAtMilliK)));
  const a=solid(sample.first),b=solid(sample.second);check(a.id!==b.id);
  const elapsed=sample.endMs-sample.startMs;
  const gradient=B(a.energyMicroJ)*B(b.capacityMilliJPerK)-B(b.energyMicroJ)*B(a.capacityMilliJPerK);
  const hot=gradient>=0n?a:b,cold=gradient>=0n?b:a;
  const h=B(hot.capacityMilliJPerK),c=B(cold.capacityMilliJPerK),eh=B(hot.energyMicroJ),ec=B(cold.energyMicroJ),diff=eh*c-ec*h;
  let q=0n;
  // E in microjoules / C in mJ/K = temperature in mK. Exact rational equilibrium.
  if(hot.contact&&cold.contact&&!hot.insulated&&!cold.insulated&&diff>0n&&diff<=B(p.maxDeltaMilliK)*h*c){
   q=min(diff/(h+c),B(p.maxRateMilliJPerSecond)*B(elapsed),B(p.maxTransferMilliJ)*1000n,eh);
   if(p.stopAtMilliK!==null){const remaining=B(p.stopAtMilliK)*c-ec;q=remaining<=0n?0n:min(q,remaining);}
  }
  const nextHot=eh-q,nextCold=ec+q;check(nextHot>=0n&&nextCold<=B(Number.MAX_SAFE_INTEGER));
  const energyAfter=s=>Number(s.id===hot.id?nextHot:nextCold);
  return {kind:'heat_relay_review',transferredMicroJ:Number(q),from:hot.id,to:cold.id,firstEnergyMicroJ:energyAfter(a),secondEnergyMicroJ:energyAfter(b),activeMs:Number(q/B(p.maxRateMilliJPerSecond))};
 }
 function stage(frame,action,sample,history){
  check(exact(frame,[...scope,'nowMs','locationId','clock','inTransit','access','actor'])&&scope.slice(0,3).every(k=>id(frame[k]))&&nat(frame.revision)&&nat(frame.nowMs)&&frame.clock===true&&frame.inTransit===false&&frame.access===true&&frame.locationId==='LOC-0001'&&frame.actor?.actorId===frame.actorId);
  check(exact(action,[...scope,'commandId','rowId','startMs','endMs','techniqueId'])&&scope.every(k=>action[k]===frame[k])&&id(action.commandId)&&Object.hasOwn(THERMAL_ROWS,action.rowId)&&THERMAL_ROWS[action.rowId]===action.techniqueId&&action.startMs===frame.nowMs&&nat(action.endMs)&&action.endMs<=MAX_REVIEW_TICK&&action.endMs>action.startMs&&action.endMs-action.startMs<=60000);
  check(sample?.startMs===action.startMs&&sample.endMs<=action.endMs);
  const bounds={awakenedAtMs:frame.actor.awakenedAtMs,asOfMs:action.startMs};
  const before=mastery.replay(CORE,frame.actor.rank,history,bounds),effect=reference(frame.actor,action.techniqueId,sample,history),added=[];
  const end=sample.startMs+effect.activeMs;let cursor=sample.startMs,part=0;
  while(cursor<end){
   check(part<2);
   const d=daySlice(cursor,end);check(d&&d.start_ms===cursor&&nat(d.day_start_ms)&&nat(d.end_ms)&&d.end_ms>cursor&&d.end_ms<=end&&d.next_start_ms===(d.end_ms===end?null:d.end_ms));
   added.push({id:action.commandId+':'+part++,technique:action.techniqueId,dayStart:d.day_start_ms,start:cursor,end:d.end_ms});cursor=d.end_ms;
  }
  const after=mastery.replay(CORE,frame.actor.rank,[...history,...added],{...bounds,asOfMs:action.endMs});
  return {commandId:action.commandId,elapsedMs:action.endMs-action.startMs,effect,addedSlices:added,masteryDelta:after.core-before.core,mastery:after,newlyAvailable:after.available.filter(x=>!before.available.includes(x))};
 }
 return Object.freeze({reference,stage});
}
