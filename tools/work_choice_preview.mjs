// Review-only local UI state for the existing historical V1 work exercise.
// Not a production gateway: the trusted fixture owns choice eligibility, command identity,
// actual admission and recovery. No clock, simulation effects, network or runtime AI here.
const choices=Object.freeze({
  ready:Object.freeze({id:"start_work",label:"Start the work exercise"}),
  paused:Object.freeze({id:"resume_work",label:"Resume the work exercise"})
});
const messages=Object.freeze({
  ready:"The work exercise is available.",
  paused:"The activity is still pending. You can resume it.",
  complete:"You finish the work exercise."
});
export function createWorkChoicePreview(readPhase,submitChoice){
  if(typeof readPhase!=="function"||typeof submitChoice!=="function")throw TypeError("invalid fixture host");
  let selected=null,pending=null;
  const phase=()=>{
    const v=readPhase();
    if(typeof v!=="string"||!Object.hasOwn(messages,v))throw Error("unavailable fixture view");
    return v;
  };
  const view=()=>{
    if(pending!==null)return Object.freeze({phase:"reconcile",text:"The result is not confirmed. Retry the same action.",choices:Object.freeze([]),selected:pending});
    const p=phase(),c=choices[p]??null;
    if(selected!==null&&selected!==c?.id)selected=null;
    return Object.freeze({phase:p,text:messages[p],choices:Object.freeze(c?[c]:[]),selected});
  };
  function select(id){
    if(pending!==null)throw Error("reconcile the pending action first");
    const v=view();
    if(id!==null&&!v.choices.some(c=>c.id===id))throw Error("choice unavailable");
    selected=id;
    return view();
  }
  function confirm(){
    if(pending===null){
      const v=view();
      if(v.selected===null)return "no_selection";
      pending=v.selected;
    }
    // Do not refresh eligibility or change the selected ID after unknown acknowledgement.
    // The host must replay the exact original command(s), not allocate a new attempt.
    try{
      if(submitChoice(pending)!==true)return "unknown";
    }catch{return "unknown";}
    pending=null;selected=null;
    return "acknowledged";
  }
  return Object.freeze({view,select,confirm});
}
