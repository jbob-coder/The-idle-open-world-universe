// Private review-only M1-A boundary composer. No clock ownership, scheduling, storage,
// player submission, access policy or public receipt. Call only on a trusted admitted
// interval and a detached coordinator snapshot. Publish nothing until the world CAS succeeds.
const VERSION="gregorian-ms-v1",MAX=315537897599999;
const id=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,40}$/.test(x)&&!["__proto__","constructor","prototype"].includes(x);
const integer=x=>Number.isSafeInteger(x)&&x>=0;
const requireThat=(v,m)=>{if(!v)throw Error(m)};
function exact(o,keys){
 requireThat(o&&[Object.prototype,null].includes(Object.getPrototypeOf(o)),"invalid boundary record");
 const d=Object.getOwnPropertyDescriptors(o);
 requireThat(Reflect.ownKeys(d).length===keys.length&&keys.every(k=>Object.hasOwn(d,k)&&d[k].enumerable&&Object.hasOwn(d[k],"value")),"invalid boundary record");
 return Object.fromEntries(keys.map(k=>[k,d[k].value]));
}
// The source is trusted JSON state, not arbitrary external JavaScript objects.
export function stageM1aTravelWorkBoundary(source,raw,deps){
 const s=exact(source,["version","calendar_version","world_id","epoch_id","revision","now_ms","player","npc"]);
 const b=exact(raw,["world_id","epoch_id","expected_revision","start_ms","end_ms","travel","work"]);
 requireThat(s.version==="m1a-boundary-review-v1"&&s.calendar_version===VERSION&&id(s.world_id)&&id(s.epoch_id)&&integer(s.revision)&&s.revision<Number.MAX_SAFE_INTEGER&&integer(s.now_ms)&&s.now_ms<=MAX,"invalid world stage");
 requireThat(b.world_id===s.world_id&&b.epoch_id===s.epoch_id&&b.expected_revision===s.revision,"stale or foreign boundary");
 requireThat(b.start_ms===s.now_ms&&integer(b.end_ms)&&b.end_ms>b.start_ms&&b.end_ms<=MAX,"invalid shared interval");
 const p=exact(s.player,["actor_id","location_id","transit"]);
 requireThat(id(p.actor_id)&&id(s.npc?.actor_id)&&p.actor_id!==s.npc.actor_id&&s.npc.world_id===s.world_id&&s.npc.epoch_id===s.epoch_id,"invalid participant scope");
 requireThat((p.transit===null&&id(p.location_id))||(p.location_id===null&&p.transit&&integer(p.transit.last_ms)&&p.transit.last_ms<=s.now_ms),"invalid player position");
 requireThat(deps&&typeof deps.travel==="function"&&typeof deps.work==="function","missing domain reducer");
 requireThat(b.travel!==null||b.work!==null,"empty boundary");
 let player=p,npc=s.npc,travelResult=null,earned=0;
 if(b.travel!==null){
  const t=exact(b.travel,["calendar_version","start_ms","end_ms","rate_mm_per_s","can_traverse","resume","interrupt_at_end"]);
  requireThat(p.transit!==null&&t.calendar_version===VERSION&&t.start_ms===b.start_ms&&t.end_ms===b.end_ms,"travel interval mismatch");
  travelResult=deps.travel(p.transit,t);
  requireThat(travelResult.elapsed_ms===b.end_ms-b.start_ms,"travel reducer interval mismatch");
  player={actor_id:p.actor_id,location_id:travelResult.location_id,transit:travelResult.transit};
 }else requireThat(p.transit===null||p.transit.paused===true,"active travel cannot be skipped");
 if(b.work!==null){
  const f=exact(b.work,["world_id","epoch_id","causal_event_id","activity_id","actor_id","agreement_id","agreement_version","employer_entity_id","employer_account_id","worksite_id","start_ms","end_ms","eligible_elapsed_ms","authorization_evidence_id","task_evidence_id","expected_subject_revision"]);
  requireThat(f.world_id===s.world_id&&f.epoch_id===s.epoch_id&&f.actor_id===npc.actor_id&&f.start_ms===b.start_ms&&f.end_ms===b.end_ms&&f.eligible_elapsed_ms===b.end_ms-b.start_ms&&f.expected_subject_revision===npc.revision,"work interval or scope mismatch");
  const result=deps.work(npc,f);
  // The outer coordinator handles command replay before calling a new stage.
  requireThat(result.replayed===false&&result.state.revision===npc.revision+1,"work replay or invalid reducer result");
  npc=result.state;earned=result.earned_minor;
 }
 const next={...s,revision:s.revision+1,now_ms:b.end_ms,player,npc};
 // Private diagnostic only; wages and NPC state must not be projected as player knowledge.
 return {state:JSON.parse(JSON.stringify(next)),private_effects:{travel:travelResult===null?null:travelResult.status,earned_minor:earned}};
}
