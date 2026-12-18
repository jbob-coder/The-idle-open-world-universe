// UI07: passive record presentation. Existing session remains the only action authority.
import {chronicleAction} from './chronicle_actions.mjs';
import {contactAction} from './contact_actions.mjs';
import {catalogRows,actionTimeLabel} from './scoped_action_catalog.mjs';
export function recordGate({busy=false,pending=false,recoveryRequired=false,actionBlocked=false}={}){
 return {blocked:!!(busy||pending||recoveryRequired||actionBlocked),recover:!!(pending||recoveryRequired),recoverDisabled:!!busy};
}
export function recordActions(state){
 if(recordGate(state??{}).blocked)return {exploration:null,observation:null,contact:null};
 const rows=catalogRows(state?.view);
 const bind=action=>{
  const row=action&&rows.find(c=>c.id===action.id);
  return row?{id:row.id,label:row.label,consequence:row.consequence,timeLabel:actionTimeLabel(row)}:null;
 };
 return {exploration:bind(chronicleAction(state,'exploration')),observation:bind(chronicleAction(state,'observation')),contact:bind(contactAction(state))};
}
export function tacticalOpportunityAction(state){
 if(recordGate(state??{}).blocked)return null;
 const a=chronicleAction(state,'tactical'),row=a&&catalogRows(state?.view).find(c=>c.id===a.id);
 return row?{id:row.id,label:row.label,consequence:row.consequence,timeLabel:actionTimeLabel(row)}:null;
}
export function messageChoices(whisper){
 if(whisper?.active!==true||!Array.isArray(whisper.choices))return [];
 const counts=new Map();
 for(const c of whisper.choices)if(typeof c?.id==='string')counts.set(c.id,(counts.get(c.id)??0)+1);
 return whisper.choices.filter(c=>typeof c?.id==='string'&&c.id.trim()&&counts.get(c.id)===1&&typeof c.label==='string'&&c.label.trim()).map(c=>({id:c.id,label:c.label,...(Number.isSafeInteger(c.expected_duration_ms)&&c.expected_duration_ms>0?{expected_duration_ms:c.expected_duration_ms}:{})}));
}
export function selectedMessage(whisper,id,gate){
 return gate?.blocked?null:messageChoices(whisper).find(c=>c.id===id)??null;
}
