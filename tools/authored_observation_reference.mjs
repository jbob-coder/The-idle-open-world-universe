// Inactive V1 observation preview for the integrated study fixture, not a player receipt gateway.
// Trusted callers bind the actor through world.bindActor before invoking this projection.
// V1 ticks are abstract, not gregorian-ms-v1. No state mutation or runtime AI.
const VERSION = "study-observation-preview-v1";
const messages = Object.freeze({
  interrupted: "You observe that the study activity is interrupted.",
  completed: "You observe that the study activity is completed."
});
const id = x => typeof x === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(x);
const tick = x => Number.isSafeInteger(x) && x >= 0;
function record(value, keys) {
  if (!value || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) throw TypeError("invalid scoped observation");
  const d = Object.getOwnPropertyDescriptors(value);
  if (Reflect.ownKeys(d).length !== keys.length || !keys.every(k => Object.hasOwn(d,k) && d[k].enumerable && Object.hasOwn(d[k],"value"))) throw TypeError("invalid scoped observation");
  return Object.fromEntries(keys.map(k => [k,d[k].value]));
}
function dense(value) {
  if (!Array.isArray(value) || value.length > 10000) throw TypeError("invalid scoped observation");
  const d = Object.getOwnPropertyDescriptors(value);
  if (Reflect.ownKeys(d).length !== value.length+1) throw TypeError("invalid scoped observation");
  return Array.from({length:value.length},(_,i)=>{
    if (!d[i]?.enumerable || !Object.hasOwn(d[i],"value")) throw TypeError("invalid scoped observation");
    return d[i].value;
  });
}
export function previewAuthoredStudyObservations(boundView) {
  const v=record(boundView,["schema_version","world_id","actor_id","as_of_tick","revision","observations","beliefs","memories"]);
  if (v.schema_version!=="0.1-proposal" || !id(v.world_id) || !id(v.actor_id) || !tick(v.as_of_tick) || !tick(v.revision)) throw TypeError("invalid scoped observation");
  const observations=dense(v.observations);
  if (observations.length!==v.revision || dense(v.beliefs).length || dense(v.memories).length) throw TypeError("unsupported V1 observation view");
  const segments=[];
  let previous=0;
  observations.forEach((raw,i)=>{
    const o=record(raw,["id","receipt_id","acquired_tick","channel","claims","confidence"]);
    const seq=i+1;
    if(o.id!=="o"+seq || o.receipt_id!=="r:"+v.world_id+":"+v.actor_id+":"+seq ||
      !tick(o.acquired_tick) || o.acquired_tick<previous || o.acquired_tick>v.as_of_tick ||
      !["direct","report","record","internal"].includes(o.channel) || o.confidence!=="medium") throw TypeError("invalid scoped observation");
    previous=o.acquired_tick;
    const keys=new Set();
    const claims=dense(o.claims);
    if(!claims.length || claims.length>100) throw TypeError("invalid scoped observation");
    for(const rawClaim of claims){
      const c=record(rawClaim,["key","value"]);
      if(typeof c.key!=="string" || !c.key.length || c.key.length>128 || typeof c.value!=="string" || !c.value.length || c.value.length>2000 || keys.has(c.key)) throw TypeError("invalid scoped observation");
      keys.add(c.key);
      if(o.channel!=="direct" || c.key!=="study_outcome" || !Object.hasOwn(messages,c.value)) continue;
      segments.push(Object.freeze({segment_id:o.receipt_id+":"+VERSION,content_version:VERSION,evidence_id:o.receipt_id,acquired_tick:o.acquired_tick,text:messages[c.value]}));
    }
  });
  // A snapshot, not an append operation: exact retries and reopens produce the same IDs.
  // Unknown claims and attributed reports are never asserted as direct observations.
  return Object.freeze(segments);
}
