// Native/terminal host boundary for the review-only B2 engine. No new authority.
import {createNarrativePlayerFlow} from './narrative_player_flow.mjs';
import {projectB2Exploration} from './b2_chronicle.mjs';
import {projectB2PracticeHistory} from './b2_practice_history.mjs';
import {projectB2DailyActivity} from './b2_daily_activity_candidate.mjs';
import {projectB2FinanceHistory} from './b2_finance_history.mjs';
import {isB2Message,projectB2Whisper} from './b2_whisper.mjs';
import {projectB2Contacts} from './b2_contacts.mjs';
import {projectB2TacticalOpportunity} from './b2_tactical_opportunity.mjs';
import {projectB2ObservationObjective} from './b2_observation_objective.mjs';
import {projectB2RelationshipFeedback} from './m1a_relationship.mjs';
export function createM1aPlayerSession({gateway,newCommandId,renderPassage=null,pendingStore=null,clockObjectives=false,expectedEpoch='E1'}){
  if(typeof expectedEpoch!=='string'||!/^[A-Za-z0-9_-]{1,40}$/.test(expectedEpoch))throw Error('invalid session epoch');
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
  let busy=false,notice=null,recoveryRequired=false;
  function state(){try{
    const s=flow.state(),v=s.view,exploration=projectB2Exploration(v,s.segments,expectedEpoch),contacts=projectB2Contacts(v,exploration,expectedEpoch);
    // A committed receipt is valid even when its subsequent view refresh fails.
    // Preserve feedback on already validated passages; do not infer any pending outcome.
    const tacticalOpportunity=projectB2TacticalOpportunity(v,s.segments,exploration,expectedEpoch);
    const last=s.segments.length?JSON.parse(s.segments.at(-1).receipt_bytes):null;
    const feedbackHead=v??(last?{world_id:last.world_id,epoch_id:last.epoch_id,actor_id:last.actor_id,now_ms:last.end_ms,actor_visible_revision:last.resulting_public_head.actor_visible_revision}:null);
    const feedback=projectB2RelationshipFeedback(feedbackHead,s.segments,expectedEpoch);
    return {busy,pending:!!s.pending||cleanupBlocked,recoveryRequired,notice,selected:s.selected?.choice_id??null,
      view:v?{date:v.display_date,location:v.location.label??'In transit',
        actor:v.actor_id,worldId:v.world_id,epochId:v.epoch_id,ownStatus:v.own_status,...(Object.hasOwn(v.own_status,'employment')?{employmentStatus:!busy&&!s.pending&&!cleanupBlocked&&!recoveryRequired?v.own_status.employment:null}:{}),...(Object.hasOwn(v.own_status,'own_injuries')?{injuryStatus:!busy&&!s.pending&&!cleanupBlocked&&!recoveryRequired?v.own_status.own_injuries:null}:{}),abilityStatus:!busy&&!s.pending&&!cleanupBlocked&&!recoveryRequired?v.own_status.ability_page??null:null,choices:v.choices.filter(c=>!isB2Message(c.row_id)).map(c=>({id:c.choice_id,label:c.row_id==='WAIT'?'Wait here':c.label,...(c.preview.warning_text?{consequence:c.preview.warning_text}:{}),...(c.preview.expected_duration_ms===undefined?{}:{expected_duration_ms:c.preview.expected_duration_ms})})),
        revision:v.actor_visible_revision,activity:exploration?.activity??null,practice:projectB2PracticeHistory(v,s.segments,exploration,expectedEpoch),dailyActivity:projectB2DailyActivity(v,s.segments,expectedEpoch),financeHistory:!busy&&!s.pending&&!cleanupBlocked&&!recoveryRequired?projectB2FinanceHistory(v,s.segments,expectedEpoch):null}:null,
      journal:exploration?{...exploration.journal,...(tacticalOpportunity?{tacticalOpportunity}:{}),...(clockObjectives?{observationObjective:projectB2ObservationObjective(v,s.segments,exploration,true)}:{})}:null,map:exploration?.map??null,contacts,whisper:projectB2Whisper(v,s.segments,contacts,expectedEpoch),
      passages:s.segments.map(x=>{const text=renderPassage?renderPassage(x):x.text,change=feedback?.get(x.key);return {key:x.key,text:change?text+'\n\n'+change:text};})};
  }catch(e){recoveryRequired=true;throw e;}}
  async function run(action,recovery=false){
    if(busy||(recoveryRequired&&!recovery))return state();
    busy=true;notice=null;let failed=false;
    try{await action();}catch{failed=true;recoveryRequired=true;notice='Unable to complete the request safely. Recover or refresh before continuing.';}
    finally{
      try{
        if(pendingStore&&journalPresent&&!flow.state().pending){
          try{pendingStore.write(null);journalPresent=false;cleanupBlocked=false;}
          catch{cleanupBlocked=true;recoveryRequired=true;notice='Unable to clear local action recovery. Recover before continuing.';}
        }
        if(recovery&&!failed&&!cleanupBlocked){const s=flow.state();if(s.view&&!s.pending)recoveryRequired=false;}
      }catch(e){recoveryRequired=true;throw e;}
      finally{busy=false;}
    }
    return state();
  }
  function select(id){
    if(!busy&&!cleanupBlocked&&!recoveryRequired&&!flow.state().pending){try{if(flow.state().view?.choices.some(c=>c.choice_id===id&&isB2Message(c.row_id)))throw Error('Use Send');flow.select(id);notice=null;}catch{flow.clearSelection();notice='Choice is no longer available. Select an available action.';}}
    return state();
  }
  function cancel(){
    if(!busy&&!cleanupBlocked&&!recoveryRequired&&!flow.state().pending){flow.clearSelection();notice=null;}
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
    const prior=flow.state();
    await flow.refresh();
    if(prior.selected&&!prior.pending&&!flow.state().selected)notice='The selected action is no longer available. Select a new action.';
  }
  return Object.freeze({state,select,cancel,refresh:()=>run(recover,true),
    send:id=>run(async()=>{
      const s=flow.state();
      if(s.pending||cleanupBlocked||!s.view?.choices.some(c=>c.choice_id===id&&isB2Message(c.row_id))){notice='Message unavailable. Recover or refresh before sending.';return;}
      flow.select(id);
      const result=await flow.continueSelection();
      if(result.status==='committed'){await flow.refresh();return;}
      if(result.status==='rejected'){await flow.refresh();notice='The message is no longer available. Select an available message.';return;}
      notice='Send unresolved. Recover the same action; do not send another.';
    }),
    move:id=>run(async()=>{
      const s=flow.state(),choice=s.view?.choices.find(c=>c.choice_id===id&&['TRAVEL','RETURN','RESUME'].includes(c.row_id));
      if(s.pending||cleanupBlocked||!choice){notice='Walking option unavailable. Recover or refresh before moving.';return;}
      flow.select(choice.choice_id);
      const r=await flow.continueSelection();
      if(r.status==='committed'){await flow.refresh();return;}
      if(r.status==='rejected'){await flow.refresh();notice='The walking option is no longer available. Select a new route action.';return;}
      notice='Movement unresolved. Recover the same action; do not submit another.';
    }),
    continue:()=>run(async()=>{
      const s=flow.state();
      if(s.pending||cleanupBlocked){notice='Recover the pending action first.';return;}
      if(!s.selected||!s.view||isB2Message(s.selected.row_id))return;
      const r=await flow.continueSelection();
      if(r.status==='committed'){await flow.refresh();return;}
      if(r.status==='rejected'){await flow.refresh();notice='The selected action is no longer available. Select a new action.';return;}
      notice='Action unresolved. Recover the same action; do not submit another.';
    })});
}
