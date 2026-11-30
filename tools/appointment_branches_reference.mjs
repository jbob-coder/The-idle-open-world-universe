// Synthetic reference only. Offline, authored, not an authoritative scheduler.
export function createAppointmentDraftReference(graph,checkpoint=null){
  const fail=()=>{throw new TypeError("invalid appointment draft input")};
  const max=315537897599999;
  const id=v=>typeof v==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
  const tick=v=>Number.isSafeInteger(v)&&v>=0&&v<=max;
  function record(o,keys){
    if(!o||typeof o!=="object"||Array.isArray(o)||![Object.prototype,null].includes(Object.getPrototypeOf(o)))fail();
    const d=Object.getOwnPropertyDescriptors(o);
    if(Reflect.ownKeys(d).length!==keys.length||!keys.every(k=>Object.hasOwn(d,k)&&d[k].enumerable&&Object.hasOwn(d[k],"value")))fail();
    return Object.fromEntries(keys.map(k=>[k,d[k].value]));
  }
  const g=record(graph,["version","status","appointment_id","opening_ms","start_ms","end_ms","branches"]);
  if(g.version!=="appointment-branches-draft-v1"||g.status!=="draft_inactive"||!id(g.appointment_id)||![g.opening_ms,g.start_ms,g.end_ms].every(tick)||g.opening_ms>=g.start_ms||g.start_ms>=g.end_ms)fail();
  const phases=["early","scheduled","late"], outcomes=["met","unavailable","refused"];
  const keys=["life","objective",...phases.flatMap(p=>outcomes.map(o=>p+":"+o))];
  const text=record(g.branches,keys);
  if(keys.some(k=>typeof text[k]!=="string"||!text[k].trim()||text[k].length>500||/[\u0000-\u001f\u007f{}]/.test(text[k])))fail();
  // Exact normalized graph identity pins the authored text and schedule for this draft.
  // This is a trusted fixture checkpoint, not a world save or authentication token.
  const graphIdentity=JSON.stringify({...g,branches:text});
  const phase=t=>t<g.start_ms?"early":t<g.end_ms?"scheduled":"late";
  let now=g.opening_ms,completedBy=null;
  const history=[],seen=new Map();
  function consume(input){
    // Synthetic committed fact input only. The real gateway must authenticate facts and resolve time/progression.
    const e=record(input,["event_id","start_ms","end_ms","kind","contact_ms","contact_result","objective_fulfilled"]);
    if(!id(e.event_id)||!tick(e.start_ms)||!tick(e.end_ms)||e.end_ms<e.start_ms||typeof e.objective_fulfilled!=="boolean")fail();
    if(e.kind==="life"){
      if(e.contact_ms!==null||e.contact_result!==null||e.objective_fulfilled)fail();
    }else if(e.kind==="encounter"){
      if(!tick(e.contact_ms)||e.contact_ms<e.start_ms||e.contact_ms>e.end_ms||!outcomes.includes(e.contact_result)||e.objective_fulfilled&&e.contact_result!=="met")fail();
    }else fail();
    const fingerprint=JSON.stringify(e);
    if(seen.has(e.event_id)){
      const prior=seen.get(e.event_id);
      if(prior.fingerprint!==fingerprint)throw new Error("conflicting event identity");
      return Object.freeze({...prior.result,replayed:true});
    }
    if(e.start_ms!==now)throw new Error("noncontiguous resolved world time");
    const branch=e.kind==="life"?"life":phase(e.contact_ms)+":"+e.contact_result;
    const newlyCompleted=e.objective_fulfilled&&completedBy===null;
    const paragraphs=[text[branch]];
    if(newlyCompleted)paragraphs.push(text.objective);
    const result=Object.freeze({event_id:e.event_id,branch,paragraphs:Object.freeze(paragraphs),newly_completed:newlyCompleted,replayed:false});
    now=e.end_ms;
    if(newlyCompleted)completedBy=e.event_id;
    history.push(Object.freeze(e));
    seen.set(e.event_id,{fingerprint,result});
    return result;
  }
  if(checkpoint!==null){
    const saved=record(checkpoint,["version","graph_identity","events"]);
    if(saved.version!=="appointment-checkpoint-draft-v1"||saved.graph_identity!==graphIdentity||!Array.isArray(saved.events))fail();
    const descriptors=Object.getOwnPropertyDescriptors(saved.events);
    if(Reflect.ownKeys(descriptors).length!==saved.events.length+1)fail();
    for(let i=0;i<saved.events.length;i++){
      const d=descriptors[i];
      if(!d||!d.enumerable||!Object.hasOwn(d,"value")||consume(d.value).replayed)fail();
    }
  }
  return Object.freeze({
    read:()=>Object.freeze({now_ms:now,appointment_phase:phase(now),objective_completed:completedBy!==null,completed_by:completedBy}),
    // This is a reference for interpreting committed facts, not an authoritative scheduler.
    consume,
    exportCheckpoint:()=>({version:"appointment-checkpoint-draft-v1",graph_identity:graphIdentity,events:JSON.parse(JSON.stringify(history))}),
    // Diagnostic events alone are deliberately not accepted for recovery.
    exportLog:()=>JSON.parse(JSON.stringify(history))
  });
}
