// Private review candidate. Pure calculation for an already admitted route leg.
// The world coordinator supplies actual access, mobility, interval and interruption.
// Never use the design graph as authorization. No world clock or persistence here.
const VERSION="gregorian-ms-v1";
const MAX_MS=315537897599999;
const nonnegative=x=>Number.isSafeInteger(x)&&x>=0;
const fail=()=>{throw new RangeError("invalid travel interval")};
function record(o,keys){
  if(!o||![Object.prototype,null].includes(Object.getPrototypeOf(o)))fail();
  const d=Object.getOwnPropertyDescriptors(o);
  if(Reflect.ownKeys(d).length!==keys.length||!keys.every(k=>Object.hasOwn(d,k)&&d[k].enumerable&&Object.hasOwn(d[k],"value")))fail();
  return Object.fromEntries(keys.map(k=>[k,d[k].value]));
}
function validate(graph,raw){
  const t=record(raw,["calendar_version","route_id","from","to","mode","started_ms","last_ms","progress_mm","carry","paused"]);
  const r=graph.route(t.route_id);
  if(!r||!((r.from===t.from&&r.to===t.to)||(r.to===t.from&&r.from===t.to))||
    !["walk","road_vehicle"].includes(t.mode)||!r.modes.includes(t.mode)||
    t.calendar_version!==VERSION||![t.started_ms,t.last_ms,t.progress_mm,t.carry].every(nonnegative)||
    t.started_ms>t.last_ms||t.last_ms>MAX_MS||t.progress_mm>=r.distance_m*1000||t.carry>=1000||typeof t.paused!=="boolean")fail();
  return {t,length:r.distance_m*1000};
}
// A paused actor may resume after other world activities; the gap earns no distance.
// Time to the first integer millisecond at which the endpoint is reached.
// null means no positive motion rate. A paused leg requires explicit resumption.
export function localTravelRemainingMs(graph,transit,rate){
  const {t,length}=validate(graph,transit);
  if(!nonnegative(rate))fail();
  if(rate===0||t.paused)return null;
  const remaining=BigInt(length-t.progress_mm)*1000n-BigInt(t.carry);
  const ms=(remaining+BigInt(rate)-1n)/BigInt(rate);
  if(ms>BigInt(MAX_MS-t.last_ms))fail();
  return Number(ms);
}
export function stageLocalTravelInterval(graph,transit,rawInterval){
  const {t,length}=validate(graph,transit);
  const i=record(rawInterval,["calendar_version","start_ms","end_ms","rate_mm_per_s","can_traverse","resume","interrupt_at_end"]);
  if(i.calendar_version!==VERSION||i.can_traverse!==true||typeof i.resume!=="boolean"||i.resume!==t.paused||
    typeof i.interrupt_at_end!=="boolean"||![i.start_ms,i.end_ms,i.rate_mm_per_s].every(nonnegative)||
    i.rate_mm_per_s===0||(t.paused?i.start_ms<t.last_ms:i.start_ms!==t.last_ms)||i.end_ms<=i.start_ms||i.end_ms>MAX_MS)fail();
  const elapsed=i.end_ms-i.start_ms;
  const remaining=BigInt(length-t.progress_mm)*1000n-BigInt(t.carry);
  const rate=BigInt(i.rate_mm_per_s);
  const boundary=(remaining+rate-1n)/rate;
  if(BigInt(elapsed)>boundary)fail();
  const numerator=rate*BigInt(elapsed)+BigInt(t.carry);
  if(BigInt(elapsed)===boundary){
    return Object.freeze({status:"arrived",elapsed_ms:elapsed,advanced_mm:length-t.progress_mm,location_id:t.to,transit:null});
  }
  const advanced=Number(numerator/1000n);
  const next=Object.freeze({...t,last_ms:i.end_ms,progress_mm:t.progress_mm+advanced,carry:Number(numerator%1000n),paused:i.interrupt_at_end});
  return Object.freeze({status:i.interrupt_at_end?"interrupted":"in_transit",elapsed_ms:elapsed,advanced_mm:advanced,location_id:null,transit:next});
}

// Integer millisecond boundary for the Clock's interrupted walk choice.
// Remainder carry is in thousandths of a millimetre, as in the reducer.
export function clockWalkSliceMs(remaining_mm,carry,rate){
 if(!nonnegative(remaining_mm)||remaining_mm===0||remaining_mm>1000000000||!nonnegative(carry)||carry>=1000||!nonnegative(rate)||rate===0||rate>3000)fail();
 return Math.min(3000,Math.ceil((remaining_mm*1000-carry)/rate));
}
