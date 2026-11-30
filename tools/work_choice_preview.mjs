// Review-only local UI state for the historical V1 work exercise.
// The trusted fixture owns choice eligibility, immutable command identity and actual admission.
// Pending storage belongs to the host, survives controller recreation, and must be scoped
// to this exact fixture/world/session. It is not a production save or V2 command journal.
// Each fixture choice maps to one fixed batch of historical command IDs.
const choices=Object.freeze({
  ready:Object.freeze({id:"start_work",label:"Start the work exercise"}),
  paused:Object.freeze({id:"resume_work",label:"Resume the work exercise"})
});
const messages=Object.freeze({
  ready:"The work exercise is available.",
  paused:"The activity is still pending. You can resume it.",
  complete:"You finish the work exercise."
});
const validPending=p=>p===null||p==="start_work"||p==="resume_work";
export function createWorkChoicePreview(readPhase,submitChoice,pendingStore){
  if(typeof readPhase!=="function"||typeof submitChoice!=="function"||typeof pendingStore?.read!=="function"||typeof pendingStore?.compareAndSwap!=="function")throw TypeError("invalid fixture host");
  let selected=null,confirming=false;
  const pending=()=>{
    let p;
    try{p=pendingStore.read()}catch{throw Error("unavailable pending action")}
    if(!validPending(p))throw Error("unavailable pending action");
    return p;
  };
  const phase=()=>{
    let v;
    try{v=readPhase()}catch{throw Error("unavailable fixture view")}
    if(typeof v!=="string"||!Object.hasOwn(messages,v))throw Error("unavailable fixture view");
    return v;
  };
  const view=()=>{
    const p=pending();
    if(p!==null)return Object.freeze({phase:"reconcile",text:"The result is not confirmed. Retry the same action.",choices:Object.freeze([]),selected:p});
    const f=phase(),c=choices[f]??null;
    if(selected!==null&&selected!==c?.id)selected=null;
    return Object.freeze({phase:f,text:messages[f],choices:Object.freeze(c?[c]:[]),selected});
  };
  function select(id){
    if(confirming||pending()!==null)throw Error("reconcile the pending action first");
    const v=view();
    if(v.phase==="reconcile")throw Error("reconcile the pending action first");
    if(id!==null&&!v.choices.some(c=>c.id===id))throw Error("choice unavailable");
    selected=id;
    return view();
  }
  function confirm(){
    if(confirming)return "unknown";
    confirming=true;
    try{
      let p=pending();
      if(p===null){
        const v=view();
        if(v.phase==="reconcile")return "unknown";
        if(v.selected===null)return "no_selection";
        p=v.selected;
        // Persist the fixed choice binding BEFORE entering the host world transaction.
        if(pendingStore.compareAndSwap(null,p)!==true)return "unknown";
      }
      if(submitChoice(p)!==true)return "unknown";
      // If acknowledgement clearing fails, preserve/recover the same binding.
      if(pendingStore.compareAndSwap(p,null)!==true)return "unknown";
      selected=null;
      return "acknowledged";
    }catch{return "unknown";}
    finally{confirming=false;}
  }
  return Object.freeze({view,select,confirm});
}
