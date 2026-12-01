// Native/terminal host boundary for the review-only B2 engine. No new authority.
import {createNarrativePlayerFlow} from './narrative_player_flow.mjs';
import {projectB2Exploration} from './b2_chronicle.mjs';
import {projectB2ObservationObjective} from './b2_observation_objective.mjs';
export function createM1aPlayerSession({gateway,newCommandId,renderPassage=null,pendingStore=null,clockObjectives=false}){
  if(pendingStore!==null&&(typeof pendingStore.read!=='function'||typeof pendingStore.write!=='function'))throw Error('invalid pending store');
  const saved=pendingStore?.read()??null;
  if(saved!==null&&!saved.pending)throw Error('invalid pending journal');
  let journalPresent=saved!==null,cleanupBlocked=false,restoring=saved!==null;
  const boundGateway=pendingStore?{...gateway,submit:async command=>{
    journalPresent=true; // Write failure must never allow the world submission.
    pendingStore.write(flow.snapshot());
    return gateway.submit(command);
  }}:gateway;
  const flow=createNarrativePlayerFlow({gateway:boundGateway,newCommandId,saved});
  let busy=false,notice=null;
  function state(){
    const s=flow.state(),v=s.view,exploration=projectB2Exploration(v,s.segments);
    const selectedChoice=!busy&&!s.pending&&!cleanupBlocked&&s.selected?v?.choices.find(c=>c.choice_id===s.selected.choice_id):null;
    const selectedWarnings=selectedChoice?[...new Set([...selectedChoice.warnings,...(selectedChoice.preview.warning_text?[selectedChoice.preview.warning_text]:[])])]:[];
    return {busy,pending:!!s.pending||cleanupBlocked,notice,selected:s.selected?.choice_id??null,selectedWarnings,
      view:v?{date:v.display_date,location:v.location.label??'In transit',
        actor:v.actor_id,ownStatus:v.own_status,choices:v.choices.map(c=>({id:c.choice_id,label:c.row_id==='WAIT'?'Wait here':c.label,...(c.preview.warning_text?{consequence:c.preview.warning_text}:{})})),
        revision:v.actor_visible_revision}:null,
      journal:exploration?{...exploration.journal,...(clockObjectives?{observationObjective:projectB2ObservationObjective(v,s.segments,exploration,true)}:{})}:null,map:exploration?.map??null,
      passages:s.segments.map(x=>({key:x.key,text:renderPassage?renderPassage(x):x.text}))};
  }
  async function run(action){
    if(busy)return state();
    busy=true;notice=null;
    try{await action();}catch{notice='Unable to complete the request safely. Recover or refresh before continuing.';}
    finally{
      if(pendingStore&&journalPresent&&!flow.state().pending){
        try{pendingStore.write(null);journalPresent=false;cleanupBlocked=false;}
        catch{cleanupBlocked=true;notice='Unable to clear local action recovery. Recover before continuing.';}
      }
      busy=false;
    }
    return state();
  }
  function select(id){
    if(!busy&&!cleanupBlocked&&!flow.state().pending){try{flow.select(id);notice=null;}catch{notice='Choice is no longer available.';}}
    return state();
  }
  function cancel(){
    if(!busy&&!cleanupBlocked&&!flow.state().pending){flow.clearSelection();notice=null;}
    return state();
  }
  async function recover(){
    // Opening a saved game validates committed history, but never resubmits automatically.
    if(restoring){await flow.refresh();restoring=false;return;}
    if(flow.state().pending){
      let r=await flow.reconcile();
      if(r.status==='pending')r=await flow.retryPending();
      if(r.status!=='committed'&&r.status!=='rejected'&&r.status!=='resolved'){notice='Action unresolved. Recover the same action; do not submit another.';return;}
    }
    await flow.refresh();
  }
  return Object.freeze({state,select,cancel,refresh:()=>run(recover),
    continue:()=>run(async()=>{
      const s=flow.state();
      if(s.pending||cleanupBlocked){notice='Recover the pending action first.';return;}
      if(!s.selected||!s.view)return;
      const r=await flow.continueSelection();
      if(r.status==='committed'||r.status==='rejected'){await flow.refresh();return;}
      notice='Action unresolved. Recover the same action; do not submit another.';
    })});
}
