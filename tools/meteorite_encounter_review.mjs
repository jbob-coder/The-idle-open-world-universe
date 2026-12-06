// Review-only authored choice projection. The host authenticates every fact.
// No event creation, inspection mutation, acquisition, time advance or receipt.
const exact=(o,k)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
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
  return Object.freeze({project(frame,fragment){
    check(exact(frame,[...scope,'locationId','inTransit','clock','access','visible','knownFragmentId','awakened']));
    check(scope.slice(0,3).every(k=>id(frame[k]))&&nat(frame.revision)&&id(frame.locationId));
    check(['inTransit','clock','access','visible','awakened'].every(k=>typeof frame[k]==='boolean'));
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
  }});
}
