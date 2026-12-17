// Review-only #90 component. Reserved internal claim namespace; trusted authority alone issues denial evidence.
// TTL is an engineering fixture duration, not approved balance. No durable history is erased.
const token=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const tick=x=>Number.isSafeInteger(x)&&x>=0;
export function observedDenialFrame(proposal,now,authorized){
 if(authorized!==true)return null;
 const d=proposal?.intent,o=proposal?.offer;
 if(!d||!o||o.feasible!==false||!token(d.world_id)||!token(d.actor_id)||!token(d.opportunity_id)||!token(proposal.attempt_id)||proposal.attempt_id.length>36||d.world_id!==o.world_id||d.actor_id!==o.actor_id||d.opportunity_id!==o.opportunity_id||d.decision_tick!==now||!tick(now))throw Error("invalid observed denial");
 return {world_id:d.world_id,tick:now,actors:[{actor_id:d.actor_id,world_id:d.world_id,can_acquire:true}],event:{id:"D_"+proposal.attempt_id,world_id:d.world_id,tick:now,committed:true,channel:"internal",subject_id:d.actor_id,perceived_claims:[{key:"admission_denial:"+d.opportunity_id,value:"observed_unavailable"}]}};
}
export function recentlyDenied(profile,knowledge,ttl){
 if(!tick(ttl)||ttl===0||!tick(profile.now)||knowledge.world_id!==profile.world_id||knowledge.actor_id!==profile.actor_id||!tick(knowledge.as_of_tick)||knowledge.as_of_tick>profile.now||!Array.isArray(knowledge.observations))throw Error("invalid denial scope");
 const ids=new Set();
 for(const o of knowledge.observations){
  if(!tick(o.acquired_tick)||o.acquired_tick>knowledge.as_of_tick||!Array.isArray(o.claims))throw Error("invalid denial evidence");
  if(o.channel!=="internal"||profile.now-o.acquired_tick>=ttl)continue;
  for(const c of o.claims)if(typeof c.key==="string"&&c.key.startsWith("admission_denial:")&&c.value==="observed_unavailable"){
   const id=c.key.slice("admission_denial:".length);if(!token(id))throw Error("invalid denial identity");ids.add(id);
  }
 }
 return ids;
}
