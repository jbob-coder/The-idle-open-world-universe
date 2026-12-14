import {isInterventionRow,interventionRows,validInterventionReceipt,interventionNarration} from './rpg_intervention_receipt.mjs';
import {clinicTreatmentRow,validClinicTreatmentReceipt} from './b2_m2_receipt_contract.mjs';
import {handcartRows,isHandcartRow,handcartRestorationRow,validHandcartReceipt} from './rpg_handcart_receipt.mjs';
import {clockContentVersion,drillRows,isDrillRow,m2Duration,drillBlockRow,allEncounterRows,isEncounterRow,isTacticalRow,validTacticalReceipt} from './b2_m2_receipt_contract.mjs';
// Read-only B2 Chronicle projection from the existing validated controller frame.
// No authored quest instance, reward, deadline, mutation or private state.
import {STRENGTH_PRACTICE_ROW,validStrengthPracticeReceipt,validTrainingReceipt,isBalancePractice,FOUNDATION_REQUIRED,trainingRows,isTrainingPractice,advanceFoundation,controlSpacingRemaining} from './b2_training.mjs';
import {MINUTE_WAIT_ROW,isMinuteWait,validMinuteWaitReceipt,HOME_REST_ROW,isHomeRest,validHomeRestReceipt} from './b2_wait.mjs';
import {messageRows,isB2Message} from './b2_whisper.mjs';
import {economyRows,isEconomyRow,economyDuration} from './b2_economy_review.mjs';
import {fromTick,MAX_TICK} from './world_calendar.mjs';
import {clinicApproachProjectionPath} from './clinic_approach_review.mjs';
const validTick=x=>Number.isSafeInteger(x)&&x>=0&&x<=MAX_TICK;
const scope=(r,expectedEpoch)=>typeof expectedEpoch==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(expectedEpoch)&&r?.world_id==='M1A-FIX'&&r.epoch_id===expectedEpoch&&r.actor_id==='FIX-P';
const locations=Object.freeze(['Apartment B2','Upper-floor landing','Building lobby','Building entrance',...clinicApproachProjectionPath.map(x=>x.label)]);
const ids=Object.freeze(['LOC-0001','LOC-0002','LOC-0003','LOC-0004',...clinicApproachProjectionPath.map(x=>x.location_id)]);
const routes=Object.freeze(['RTE-0001','RTE-0002','RTE-0003',...clinicApproachProjectionPath.map(x=>x.route_id)]);
const date=t=>{
 const d=fromTick(t),pad=n=>String(n).padStart(2,'0');
 return String(d.year).padStart(4,'0')+'-'+pad(d.month)+'-'+pad(d.day)+' '+pad(d.hour)+':'+pad(d.minute)+':'+pad(d.second);
};
export function projectB2Exploration(view,segments,expectedEpoch='E1'){
 if(!scope(view,expectedEpoch)||!Array.isArray(view.choices)||!Array.isArray(segments)||
    !Number.isSafeInteger(view.actor_visible_revision)||view.actor_visible_revision!==segments.length||
    !validTick(view.now_ms))return null;
 const entries=[],seen=new Set();
 let end=null,position=0,target=null,observed=false,remaining=null,legProgress=0,lastControlEnd=null,lastStrengthEnd=null,handcart=null,handcartRecord=null,restorationRecord=null,protectiveRecord=null,protectiveOffer=null;
 const visited=new Set(), traversed=new Set();
 const activity={actions:0,elapsed_ms:0,movement_ms:0,walked_mm:0,wait_ms:0,other_ms:0,rest_ms:0,work_elapsed_ms:0,arrivals:0,observations:0,accepted_conversations:0,messages_sent:0,balance_practice_ms:0,balance_sessions:0,balance_foundation_sessions:0,balance_control_sessions:0,control_spacing_remaining_ms:0};
 for(let i=0;i<segments.length;i++){
  const segment=segments[i];
  let r;try{r=JSON.parse(segment.receipt_bytes);}catch{return null;}
  if(!scope(r,expectedEpoch)||r.content_version!==clockContentVersion(r.source_row_id)||r.resulting_public_head?.actor_visible_revision!==i+1||
     typeof r.receipt_id!=='string'||seen.has(r.receipt_id)||!validTick(r.start_ms)||!validTick(r.end_ms)||
     r.end_ms<=r.start_ms||(end!==null&&r.start_ms!==end)||r.end_ms>view.now_ms||
     !Array.isArray(r.own_effects)||!['WAIT',MINUTE_WAIT_ROW,HOME_REST_ROW,'LOOK','GREET','GREET_AGAIN','TALK','ASK_NAME','ASK_CONTACT','ASK_WORK_ROLE','END_CONTACT','TRAVEL','RETURN','RESUME',...trainingRows,STRENGTH_PRACTICE_ROW,...messageRows,...economyRows,'M2_INSPECT','M2_CLAIM','M2_ACTIVATE',...drillRows,...allEncounterRows,...handcartRows,...interventionRows,clinicTreatmentRow].includes(r.source_row_id)||
     r.source_choice_id!==r.source_row_id+'-'+i)return null;
  seen.add(r.receipt_id);end=r.end_ms;
  const duration=r.end_ms-r.start_ms;activity.actions++;activity.elapsed_ms+=duration;
  if(['TRAVEL','RETURN','RESUME'].includes(r.source_row_id))activity.movement_ms+=duration;
  else if(r.source_row_id==='WAIT'||isMinuteWait(r.source_row_id)||isHomeRest(r.source_row_id))activity.wait_ms+=duration;
  else activity.other_ms+=duration;
  // Subcategories of existing elapsed-time totals, not new simulated effects.
  if(isHomeRest(r.source_row_id))activity.rest_ms+=duration;
  if(r.source_row_id==='WORK_SHIFT')activity.work_elapsed_ms+=duration;
  if(['GREET','GREET_AGAIN','TALK','ASK_NAME','ASK_CONTACT','ASK_WORK_ROLE'].includes(r.source_row_id)){
   if(position!==2||target!==null||!observed||!['completed','refused','failed_actual'].includes(r.outcome)||r.own_effects.length!==0)return null;
   if(r.source_row_id==='TALK'&&r.outcome==='completed')activity.accepted_conversations++;
   continue;
  }
  if(r.source_row_id===STRENGTH_PRACTICE_ROW){
   if(position!==0||target!==null||!validStrengthPracticeReceipt(r)||controlSpacingRemaining(lastStrengthEnd,r.start_ms)!==0)return null;
   lastStrengthEnd=r.end_ms;continue;
  }
  if(isTrainingPractice(r.source_row_id)){
   if(position!==0||target!==null||!validTrainingReceipt(r))return null;
   if(!isBalancePractice(r.source_row_id)&&activity.balance_foundation_sessions!==FOUNDATION_REQUIRED)return null;
   activity.balance_foundation_sessions=advanceFoundation(activity.balance_foundation_sessions,r.source_row_id);
   if(!isBalancePractice(r.source_row_id)){activity.balance_control_sessions++;lastControlEnd=r.end_ms;}
   activity.balance_practice_ms+=duration;activity.balance_sessions++;continue;
  }
  if(r.source_row_id==='END_CONTACT'||isB2Message(r.source_row_id)){
   if(target!==null||r.outcome!=='completed'||r.own_effects.length!==0||r.visible_counterparty_response!==null)return null;
   if(isB2Message(r.source_row_id))activity.messages_sent++;
   continue;
  }
  if(isInterventionRow(r.source_row_id)){
   if(position!==2||target!==null||!protectiveOffer||!validInterventionReceipt(r,expectedEpoch))return null;
   const e=r.own_effects[0],before=protectiveRecord,first=e.action==='INTERVENE_ACCEPT'||e.action==='INTERVENE_DECLINE';
   if(first?(before!==null||r.end_ms>=protectiveOffer+30000):(!before||before.status!=='accepted'||r.end_ms>=before.deadline))return null;
   if(!first&&e.windows!==before.windows+(e.action==='INTERVENE_WITHDRAW'?0:1))return null;
   const harmed=(before?.harmed??false)||e.subject_harmed;
   if(e.status==='completed'&&harmed||e.action==='INTERVENE_SHIELD'&&e.windows===2&&e.status!==(harmed?'closed':'completed'))return null;
   protectiveRecord={title:'Protect the worker',status:e.status,description:interventionNarration(r),at:date(r.end_ms),windows:e.windows,harmed,deadline:first?(e.status==='accepted'?r.end_ms+15000:null):before.deadline};continue;
  }
  if(isHandcartRow(r.source_row_id)){if(position!==5||target!==null||!validHandcartReceipt(r,expectedEpoch))return null;const e=r.own_effects[0];
   if(r.source_row_id===handcartRestorationRow){if(handcart!=='fully_obstructed'||!handcartRecord||restorationRecord)return null;handcart=e.passage;restorationRecord={description:'You released the wedge, reopening the way to the clinic.',at:date(r.end_ms)};continue;}
   if(handcart!==null)return null;handcart=e.passage;
   handcartRecord={title:'Handcart obstruction',status:e.result,description:e.result==='declined'?'You left the handcart where it was.':e.result==='failed_actual'?(e.action.endsWith('WEDGE')?'You tried to block the passage, but it remained partly open.':'You tried to clear the passage, but the handcart still blocks part of it.'):e.passage==='clear'?'You cleared the passage.':'You blocked the passage completely.',at:date(r.end_ms)};continue;}
  if(isTacticalRow(r.source_row_id)){if(position!==2||target!==null||!validTacticalReceipt(r,expectedEpoch))return null;continue;}
  if(isEncounterRow(r.source_row_id)){
   if(position!==2||target!==null||r.outcome!=='completed'||duration!==5000||r.own_effects.length!==1||r.own_effects[0]?.kind!=='m3_encounter'||r.own_effects[0].action!==r.source_row_id)return null;
   continue;
  }
  if(isDrillRow(r.source_row_id)){
   if(position!==0||target!==null||r.outcome!=='completed'||duration!==m2Duration(r.source_row_id)||r.own_effects.length!==1||r.own_effects[0]?.kind!=='contact_drill'||r.own_effects[0]?.qualifying_ms!==(r.source_row_id===drillBlockRow?150000:30000))return null;
   continue;
  }
  if(['M2_INSPECT','M2_CLAIM','M2_ACTIVATE'].includes(r.source_row_id)){
   const kinds={M2_INSPECT:'inspected',M2_CLAIM:'claim',M2_ACTIVATE:'awakened'};
   if(position!==1||target!==null||r.outcome!=='completed'||duration!==5000||r.own_effects.length!==1||r.own_effects[0]?.kind!==kinds[r.source_row_id])return null;
   if(r.source_row_id==='M2_INSPECT')activity.observations++;
   continue;
  }
  if(r.source_row_id===clinicTreatmentRow){if(position!==6||target!==null||!validClinicTreatmentReceipt(r))return null;continue;}
  if(isEconomyRow(r.source_row_id)){
   const kinds={APPLY_JOB:'job_offer',ACCEPT_JOB:'job_accepted',WORK_SHIFT:'work_wage',BUY_SUPPLY:'purchase'};
   if(position!==2||target!==null||r.outcome!=='completed'||duration!==economyDuration(r.source_row_id)||r.own_effects.length!==1||r.own_effects[0]?.kind!==kinds[r.source_row_id])return null;
   continue;
  }
  if(isHomeRest(r.source_row_id)){
   if(position!==0||target!==null||!validHomeRestReceipt(r))return null;
   continue;
  }
  if(isMinuteWait(r.source_row_id)){
   if(position!==0||target!==null||!validMinuteWaitReceipt(r))return null;
   continue;
  }
  if(r.source_row_id==='WAIT'||r.source_row_id==='LOOK'){
   if(r.source_row_id==='LOOK'&&(position!==2||target!==null))return null;
   if(r.outcome!=='completed'||r.own_effects.length!==0)return null;
   if(r.source_row_id==='LOOK'){observed=true;activity.observations++;if(r.observed_facts?.some(f=>f.fact_id==='FIX-HAZARD-'+(i+1))){if(protectiveOffer!==null)return null;protectiveOffer=r.start_ms;}}
   continue;
  }
  observed=false;
  if(target===null){
   if(r.source_row_id==='RESUME')return null;
   target=position+(r.source_row_id==='RETURN'?-1:1);
    if(position===5&&target===6&&handcart==='fully_obstructed')return null;
   if(target<0||target>=locations.length)return null;
  }else if(r.source_row_id!=='RESUME')return null;
  if(r.own_effects.length!==1)return null;
  const effect=r.own_effects[0];
  // Legacy distance semantics stay unchanged. The added approach is pinned.
  // This validates projected evidence, not route access or action admission.
  const approach=clinicApproachProjectionPath[Math.min(position,target)-3];
  if(r.outcome==='interrupted'&&effect?.kind==='travel_progress'){
   const {traversed_mm:delta,remaining_mm:rest}=effect;
   if(!Number.isSafeInteger(delta)||delta<0||!Number.isSafeInteger(rest)||rest<=0||
      !Number.isSafeInteger(delta+rest)||!Number.isSafeInteger(legProgress+delta)||
      (remaining!==null&&remaining!==delta+rest)||
      (approach&&legProgress+delta+rest!==approach.distance_m*1000))return null;
   legProgress+=delta;remaining=rest;
   if(activity.walked_mm!==null){
    if(!Number.isSafeInteger(activity.walked_mm+delta))return null;
    activity.walked_mm+=delta;
   }
   continue;
  }
  if(r.outcome!=='completed'||effect?.kind!=='arrival'||effect.location_label!==locations[target])return null;
  // An arrival reports no delta. Only the previous admitted remaining distance
  // establishes that final increment. A direct arrival has unknown distance.
  if(remaining===null)activity.walked_mm=null;
  else if(activity.walked_mm!==null){
   if(!Number.isSafeInteger(activity.walked_mm+remaining))return null;
   activity.walked_mm+=remaining;
  }
  remaining=null;legProgress=0;
  traversed.add(Math.min(position,target));position=target;target=null;activity.arrivals++;
  if(position!==0&&!visited.has(position)){
   visited.add(position);const expected=locations[position];
   entries.push({id:'b2-exploration-'+entries.length,at:date(r.end_ms),
     task:'Reach the '+expected.toLowerCase(),
     decision:r.source_row_id==='RESUME'?'Resume walking':'Walk toward the next location',
     outcome:'Reached '+expected+'.'});
  }
 }
 if(end!==null&&end!==view.now_ms)return null;
 // A stale or inconsistent public location is not a completed objective.
 const anchor=view.location?.anchor_id;
 if(anchor!==undefined){
  if(anchor!==ids[position]||target!==null||view.location.label!==locations[position])return null;
 }else if(target===null||view.location?.route_id!==routes[Math.min(position,target)]||!Number.isSafeInteger(view.location.remaining_mm)||view.location.remaining_mm<=0||view.location.remaining_mm!==remaining||view.location.traversed_mm!==legProgress)return null;
 const completed=visited.has(2);
 // The optional lobby objective can only recommend a forward leg.
 // A return in progress remains available on the map, but does not advance this objective.
 const forwardRow=target===null?(position<2?'TRAVEL':null):target>position?'RESUME':null;
 const movement=forwardRow===null?null:view.choices.find(c=>c?.actor_visible_revision===view.actor_visible_revision&&
   c.row_id===forwardRow&&c.choice_id===forwardRow+'-'+view.actor_visible_revision&&typeof c.label==='string');
 const journal={objective:{title:'Explore the building lobby',status:completed?'completed':movement?'available':'unavailable',
   instruction:completed?null:movement?.label??null,deadline:null},
   entries,questAvailability:'not_connected'};
 // A live observation is grounded in the current authorized incident choices, not simply visiting a location.
 // Away from the unresolved offer, do not invent a persistent discovery record from old arrival bytes.
 const offered=view.choices.filter(c=>isHandcartRow(c?.row_id)&&c.row_id!==handcartRestorationRow);
 const offerValid=target===null&&position===5&&expectedEpoch!=='E1'&&offered.some(c=>c.row_id==='INCIDENT_DECLINE')&&new Set(offered.map(c=>c.row_id)).size===offered.length&&offered.every(c=>c.actor_visible_revision===view.actor_visible_revision&&c.choice_id===c.row_id+'-'+view.actor_visible_revision&&typeof c.label==='string'&&c.label.trim()&&view.choices.filter(x=>x?.choice_id===c.choice_id).length===1);
 if(handcartRecord)journal.handcartOpportunity=handcartRecord;
 else if(offerValid)journal.handcartOpportunity={title:'Handcart obstruction',status:'available',description:'You find a handcart partly blocking the passage.',at:null};
 if(restorationRecord)journal.handcartRestoration=restorationRecord;
 if(protectiveRecord){const expired=protectiveRecord.status==='accepted'&&view.now_ms>=protectiveRecord.deadline;journal.protectiveIntervention={title:protectiveRecord.title,status:expired?'expired':protectiveRecord.status,description:expired?'Your chance to continue helping has passed.':protectiveRecord.description,at:protectiveRecord.at,deadline:!expired&&protectiveRecord.status==='accepted'?date(protectiveRecord.deadline):null};}
 else if(protectiveOffer!==null){journal.protectiveIntervention={title:'Protect the worker',status:view.now_ms>=protectiveOffer+30000?'expired':'available',description:view.now_ms>=protectiveOffer+30000?'Your chance to intervene has passed.':'You notice a loose panel above the worker.',at:null,deadline:view.now_ms<protectiveOffer+30000?date(protectiveOffer+30000):null};}
 const map={current:target===null?locations[position]:'In transit',remaining_mm:target===null?null:view.location.remaining_mm,
   locations:[0,...Array.from(visited).sort((a,b)=>a-b)].map(i=>({id:ids[i],label:locations[i],current:target===null&&position===i})),
   routes:Array.from(traversed).sort((a,b)=>a-b).map(i=>({id:routes[i],from:ids[i],to:ids[i+1]})),
   movement:view.choices.filter(c=>['TRAVEL','RETURN','RESUME'].includes(c?.row_id)&&c.actor_visible_revision===view.actor_visible_revision&&typeof c.label==='string').map(c=>c.label)};
 activity.control_spacing_remaining_ms=controlSpacingRemaining(lastControlEnd,view.now_ms);
 return {journal,map,activity:Object.freeze(activity)};
}
export function projectB2Chronicle(view,segments,expectedEpoch='E1'){return projectB2Exploration(view,segments,expectedEpoch)?.journal??null;}

