// Authored fictional outgoing messages. No delivery, read or reply events.
const templates=Object.freeze({
 MSG_THANKS:'Thank you for taking the time to talk.',
 MSG_HELLO:'Hello, Mara. I hope your day is going well.'
});
export const messageRows=Object.freeze(Object.keys(templates));
export const isB2Message=row=>Object.hasOwn(templates,row);
export const b2MessageText=row=>isB2Message(row)?templates[row]:null;
// Only a validated scoped frame and admitted receipts may reach this projection.
export function projectB2Whisper(view,segments,contacts,expectedEpoch='E1'){
 if(!Array.isArray(contacts)||view?.world_id!=='M1A-FIX'||(typeof expectedEpoch!=='string'||!/^[A-Za-z0-9_-]{1,40}$/.test(expectedEpoch)||view.epoch_id!==expectedEpoch)||view.actor_id!=='FIX-P'||!Array.isArray(segments)||!Array.isArray(view.choices)||segments.length!==view.actor_visible_revision)return null;
 const history=[],used=new Set();let active=false,grantId=null;
 for(const segment of segments){
  let r;try{r=JSON.parse(segment.receipt_bytes);}catch{return null;}
  if(r.world_id!==view.world_id||r.epoch_id!==view.epoch_id||r.actor_id!==view.actor_id)return null;
  if(r.source_row_id==='ASK_CONTACT'&&r.outcome==='completed'){if(active)return null;active=true;grantId=r.receipt_id;used.clear();}
  if(r.source_row_id==='END_CONTACT'){if(!active||r.outcome!=='completed')return null;active=false;grantId=null;used.clear();}
  if(!isB2Message(r.source_row_id))continue;
  if(!active||used.has(r.source_row_id)||r.outcome!=='completed'||r.visible_counterparty_response!==null||r.end_ms-r.start_ms!==5000)return null;
  used.add(r.source_row_id);
  history.push({id:r.receipt_id,to:'Mara',text:b2MessageText(r.source_row_id),at_ms:r.end_ms,status:'sent_no_delivery_record'});
 }
 if(active!==(contacts.length===1))return null;
 const choices=view.choices.filter(c=>isB2Message(c.row_id));
 if(choices.some(c=>!active||used.has(c.row_id)||c.label!==b2MessageText(c.row_id)))return null;
 return {active,history,choices:choices.map(c=>({id:c.choice_id,label:b2MessageText(c.row_id),...(Number.isSafeInteger(c.preview?.expected_duration_ms)&&c.preview.expected_duration_ms>0?{expected_duration_ms:c.preview.expected_duration_ms}:{})}))};
}
