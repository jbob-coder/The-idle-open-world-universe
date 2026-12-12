// Review-only Echo Census calculation and staged drill; no writer or observation authority.
// Trusted coordinator must authenticate acquisition, actual acoustic observations, scope,
// definition bytes and command retry/receipt before publishing. Not an Android admission.
import {createPilotMasteryReview,MAX_REVIEW_TICK} from './pilot_mastery_review.mjs';
export const ECHO_ROWS=Object.freeze({TRAIN_ECHO_NEAR:'AB-00002-N01',TRAIN_ECHO_SEPARATED:'AB-00002-N02',TRAIN_ECHO_NEAR_2:'AB-00002-N03'});
const CORE='AB-00002',WINDOW=60000,SLOT=10000,HOLD=5000;
const check=(v)=>{if(!v)throw Error('invalid Echo Census review input');};
const exact=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const nat=v=>Number.isSafeInteger(v)&&v>=0;
const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(v);
const scope=['worldId','epochId','actorId','revision'];
export function createEchoCensusReview(catalog,policy,daySlice){
 check(catalog?.version==='0.3.0-review'&&catalog.status==='inactive_review_only'&&catalog.policy?.runtimeAdmission===false&&typeof daySlice==='function');
 const matches=catalog.abilities.filter(a=>a.id===CORE);check(matches.length===1);
 const core=JSON.parse(JSON.stringify(matches[0])),mastery=createPilotMasteryReview(policy);
 const ranks=[...policy.ranks];
 function reference(actor,techniqueId,sample,history){
  check(exact(actor,['actorId','coreId','rank','awakenedAtMs'])&&id(actor.actorId)&&actor.coreId===CORE&&ranks.includes(actor.rank));
  const node=core.nodes.find(n=>n.id===techniqueId);check(node);
  const p=node.parameters;
  check(p.kind==='echo_measurement'&&nat(p.maxRangeMm)&&p.maxRangeMm>0&&nat(p.uncertaintyMm)&&p.uncertaintyMm>0&&nat(p.maxReturns)&&p.maxReturns>0&&p.maxReturns<=32);
  check(exact(sample,['actorId','emissionId','startMs','endMs','speedMmPerSecond','roundTripUs'])&&sample.actorId===actor.actorId&&id(sample.emissionId));
  check(nat(sample.startMs)&&nat(sample.endMs)&&sample.endMs<=MAX_REVIEW_TICK&&sample.endMs>sample.startMs&&sample.endMs-sample.startMs<=HOLD);
  check(nat(sample.speedMmPerSecond)&&sample.speedMmPerSecond>0&&Array.isArray(sample.roundTripUs)&&sample.roundTripUs.length<=32);
  const prior=mastery.replay(CORE,actor.rank,history,{awakenedAtMs:actor.awakenedAtMs,asOfMs:sample.startMs});
  check(prior.available.includes(techniqueId));
  let last=0,unresolved=false;const estimates=[];
  for(const us of sample.roundTripUs){
   check(nat(us)&&us>last&&us<=(sample.endMs-sample.startMs)*1000);last=us;
   const numerator=us*sample.speedMmPerSecond;check(Number.isSafeInteger(numerator));
   if(numerator>p.maxRangeMm*2000000)continue;
   const distanceMm=Math.round(numerator/2000000);
   const estimate={distanceMm,uncertaintyMm:p.uncertaintyMm};
   // Conservative separation: overlapping uncertainty bands are not counted
   // as independently resolved boundaries. No identity/material is inferred.
   if(estimates.some(e=>Math.abs(e.distanceMm-distanceMm)<=e.uncertaintyMm+estimate.uncertaintyMm)){unresolved=true;continue;}
   if(estimates.length<p.maxReturns)estimates.push(estimate);
  }
  return {kind:'echo_measurement_review',emissionId:sample.emissionId,estimates,unresolved};
 }
 function stage(frame,action,observations,history){
  check(exact(frame,[...scope,'nowMs','locationId','clock','inTransit','access','actor'])&&scope.slice(0,3).every(k=>id(frame[k]))&&nat(frame.revision)&&nat(frame.nowMs)&&frame.nowMs<=MAX_REVIEW_TICK);
  check(frame.clock===true&&frame.inTransit===false&&frame.access===true&&frame.locationId==='LOC-0001');
  check(exact(frame.actor,['actorId','coreId','rank','awakenedAtMs'])&&frame.actor.actorId===frame.actorId&&frame.actor.coreId===CORE);
  check(exact(action,[...scope,'commandId','rowId','startMs','endMs','techniqueId'])&&scope.every(k=>action[k]===frame[k])&&id(action.commandId)&&Object.hasOwn(ECHO_ROWS,action.rowId)&&ECHO_ROWS[action.rowId]===action.techniqueId);
  check(action.startMs===frame.nowMs&&nat(action.endMs)&&action.endMs<=MAX_REVIEW_TICK&&action.endMs>action.startMs&&action.endMs-action.startMs<=WINDOW);
  const bounds={awakenedAtMs:frame.actor.awakenedAtMs,asOfMs:action.startMs};
  const before=mastery.replay(CORE,frame.actor.rank,history,bounds);
  check(before.available.includes(action.techniqueId)&&Array.isArray(observations)&&observations.length<=6);
  const next=history.map(s=>({...s})),added=[],effects=[];let lastSlot=-1,qualifyingMs=0;
  for(const obs of observations){
   check(exact(obs,['slot','meaningful','sample'])&&nat(obs.slot)&&obs.slot<6&&obs.slot>lastSlot&&typeof obs.meaningful==='boolean');
   const sample=obs.sample,slotStart=action.startMs+obs.slot*SLOT;
   check(sample&&sample.emissionId===action.commandId+'-'+obs.slot&&nat(sample.startMs)&&nat(sample.endMs)&&sample.startMs>=slotStart&&sample.endMs<=slotStart+HOLD&&sample.endMs<=action.endMs);
   const measurement=reference(frame.actor,action.techniqueId,sample,next);
   effects.push({slot:obs.slot,startMs:sample.startMs,endMs:sample.endMs,measurement});
   // No return => no measurement credit in this initial review lane.
   // Meaningfulness and elapsed sampling period are authenticated host evidence.
   if(obs.meaningful&&measurement.estimates.length){
    qualifyingMs+=sample.endMs-sample.startMs;let cursor=sample.startMs,part=0;
    while(cursor!==null){
     check(part<2);
     const d=daySlice(cursor,sample.endMs);
     check(d&&d.start_ms===cursor&&nat(d.day_start_ms)&&nat(d.end_ms)&&d.end_ms>cursor&&d.end_ms<=sample.endMs&&d.next_start_ms===(d.end_ms===sample.endMs?null:d.end_ms));
     const slice={id:action.commandId+':'+obs.slot+':'+part++,technique:action.techniqueId,dayStart:d.day_start_ms,start:d.start_ms,end:d.end_ms};
     added.push(slice);next.push(slice);cursor=d.next_start_ms;
    }
   }
   lastSlot=obs.slot;
  }
  check(qualifyingMs<=30000);
  const after=mastery.replay(CORE,frame.actor.rank,next,{...bounds,asOfMs:action.endMs});
  return {commandId:action.commandId,elapsedMs:action.endMs-action.startMs,qualifyingMs,effects,addedSlices:added,masteryDelta:after.core-before.core,mastery:after,newlyAvailable:after.available.filter(x=>!before.available.includes(x))};
 }
 return Object.freeze({reference,stage});
}
