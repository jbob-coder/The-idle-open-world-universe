// Review-only authored choice projection. The host authenticates every fact.
// No event creation, inspection mutation, acquisition, time advance or receipt.
import {MAX_REVIEW_TICK} from './pilot_mastery_review.mjs';
const exact=(o,k)=>{
  if(!o||![Object.prototype,null].includes(Object.getPrototypeOf(o)))return false;
  const d=Object.getOwnPropertyDescriptors(o);
  return Reflect.ownKeys(d).length===k.length&&k.every(x=>Object.hasOwn(d,x)&&d[x].enumerable&&Object.hasOwn(d[x],'value'));
};
const id=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(s);
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const check=v=>{if(!v)throw Error('invalid meteorite encounter review input');};
const scope=['worldId','epochId','actorId','revision'];
const empty=()=>({choices:[],knownFragment:null});
export function createMeteoriteEncounterReview(definition,catalog,policy){
  check(definition?.version==='meteorite-encounter-v0.1-review'&&definition.status==='inactive_review_only'&&definition.runtimeAdmission===false);
  check(catalog?.status==='inactive_review_only'&&catalog.policy?.runtimeAdmission===false&&policy?.status==='inactive_review_only'&&policy.runtimeAdmission===false);
  const scene=JSON.parse(JSON.stringify(definition)), allocation=scene.initialAllocation;
  check(scene.locationId==='LOC-0002'&&scene.approachRouteId==='RTE-0001');
  check(id(scene.sceneId)&&id(allocation.eventId)&&id(allocation.fragmentId)&&policy.ranks.includes(allocation.potentialRank));
  const cores=catalog.abilities.filter(a=>a.id===allocation.coreId);
  check(cores.length===1&&policy.abilities.filter(a=>a.coreId===allocation.coreId).length===1);
  const name=cores[0].name;
  check(typeof name==='string'&&name.length>0);
  const rows={inspect:'M2_INSPECT',claim:'M2_CLAIM',activate:'M2_ACTIVATE'};
  for(const [kind,row] of Object.entries(rows))check(exact(scene.choices[kind],['rowId','label','durationMs'])&&scene.choices[kind].rowId===row&&typeof scene.choices[kind].label==='string'&&scene.choices[kind].label.length>0&&scene.choices[kind].durationMs===5000);
  function project(frame,fragment){
    check(exact(frame,[...scope,'locationId','inTransit','clock','access','visible','knownFragmentId','awakened']));
    check(scope.slice(0,3).every(k=>id(frame[k]))&&nat(frame.revision));
    check(['inTransit','clock','access','visible','awakened'].every(k=>typeof frame[k]==='boolean'));
    // The gateway uses a null location until a route leg has actually arrived.
    check(frame.inTransit?frame.locationId===null:id(frame.locationId));
    check(frame.knownFragmentId===null||frame.knownFragmentId===allocation.fragmentId);
    // A graph anchor is not evidence of actual access, visibility or possession.
    if(!frame.clock||frame.inTransit||frame.locationId!==scene.locationId||!frame.access||!frame.visible||fragment===null)return empty();
    check(exact(fragment,['worldId','epochId','eventId','fragmentId','locationId','coreId','potentialRank','custodianId','inert']));
    check(fragment.worldId===frame.worldId&&fragment.epochId===frame.epochId&&fragment.eventId===allocation.eventId&&fragment.fragmentId===allocation.fragmentId);
    check(fragment.coreId===allocation.coreId&&fragment.potentialRank===allocation.potentialRank&&id(fragment.locationId)&&typeof fragment.inert==='boolean'&&(fragment.custodianId===null||id(fragment.custodianId)));
    if(fragment.inert||fragment.locationId!==scene.locationId||(fragment.custodianId!==null&&fragment.custodianId!==frame.actorId))return empty();
    const known=frame.knownFragmentId===fragment.fragmentId;
    const choices=[];
    const add=kind=>{const r=scene.choices[kind];choices.push({choiceId:r.rowId+'-'+frame.revision,rowId:r.rowId,label:r.label,durationMs:r.durationMs});};
    if(!known)add('inspect');
    if(fragment.custodianId===null)add('claim');
    else if(!frame.awakened&&known)add('activate');
    // Returning choices does not execute them; existing travel/leave remains separate.
    return {choices,knownFragment:known?{name,potentialRank:allocation.potentialRank}:null};
  }
  // Existing #291 prepared binding shape. This is a staged private intent,
  // not proof of eligibility or authorization to mutate the world. Host must
  // look up exact committed/terminal retries FIRST, then authenticate fresh facts.
  function bindPrepared(frame,fragment,nowMs,binding){
    const view=project(frame,fragment);
    check(exact(binding,['command_id','choice_id','row_id','prepared_ms','world_id','epoch_id','actor_id','actor_visible_revision']));
    check(id(binding.command_id)&&!['__proto__','prototype','constructor'].includes(binding.command_id));
    check(binding.world_id===frame.worldId&&binding.epoch_id===frame.epochId&&binding.actor_id===frame.actorId&&binding.actor_visible_revision===frame.revision);
    check(frame.revision<Number.MAX_SAFE_INTEGER&&nat(nowMs)&&binding.prepared_ms===nowMs);
    const choice=view.choices.find(x=>x.choiceId===binding.choice_id&&x.rowId===binding.row_id);
    check(choice&&nowMs<=MAX_REVIEW_TICK-choice.durationMs);
    const kind=Object.keys(rows).find(k=>rows[k]===choice.rowId);
    check(kind);
    return {binding:{...binding},sceneId:scene.sceneId,eventId:allocation.eventId,fragmentId:allocation.fragmentId,kind,locationId:scene.locationId,startMs:nowMs,endMs:nowMs+choice.durationMs};
  }
  return Object.freeze({project,bindPrepared});
}
