import {empathyResponseRow} from './natural15_empathy_response_receipt.mjs';
import {clinicTreatmentRow} from './b2_m2_receipt_contract.mjs';
import {isHandcartRow} from './rpg_handcart_receipt.mjs';
import {isCraftRow} from './natural15_craft_fixture.mjs';
// Review-only daily accounting for an already validated M1-A controller frame.
// No simulation, inferred needs, rewards, schedule, save changes or wall-clock time.
import {projectB2Exploration} from './b2_chronicle.mjs';
import {projectB2PracticeHistory} from './b2_practice_history.mjs';
import {isTrainingPractice,STRENGTH_PRACTICE_ROW,AGILITY_PRACTICE_ROW} from './b2_training.mjs';
import {isMinuteWait,isHomeRest} from './b2_wait.mjs';
import {isB2Message} from './b2_whisper.mjs';
import {fromTick} from './world_calendar.mjs';
import {isDrillRow,isEncounterRow} from './b2_m2_receipt_contract.mjs';
const DAY=86400000;
const fields=['movement_ms','wait_ms','rest_ms','practice_ms','social_ms','observation_ms','employment_ms','work_ms','purchase_ms','awakening_ms','ability_practice_ms','encounter_ms'];
const empty=()=>Object.fromEntries(fields.map(k=>[k,0]));
const sum=row=>fields.reduce((n,k)=>n+row[k],0)+(row.medical_ms??0)+(row.crafting_ms??0);
const date=t=>{const d=fromTick(t);return [String(d.year).padStart(4,'0'),String(d.month).padStart(2,'0'),String(d.day).padStart(2,'0')].join('-');};
function category(row){
 if(isCraftRow(row))return 'crafting_ms';
 if(row===clinicTreatmentRow)return 'medical_ms';
 if(['TRAVEL','RETURN','RESUME'].includes(row))return 'movement_ms';
 if(isHomeRest(row))return 'rest_ms';
 if(row==='WAIT'||isMinuteWait(row))return 'wait_ms';
 if(isTrainingPractice(row)||[STRENGTH_PRACTICE_ROW,AGILITY_PRACTICE_ROW].includes(row))return 'practice_ms';
 if(row==='LOOK')return 'observation_ms';
 if(row==='APPLY_JOB'||row==='ACCEPT_JOB'||row==='RESIGN_JOB')return 'employment_ms';
 if(row==='WORK_SHIFT')return 'work_ms';
 if(row==='BUY_SUPPLY')return 'purchase_ms';
 if(isEncounterRow(row)||isHandcartRow(row))return 'encounter_ms';
 if(isDrillRow(row))return 'ability_practice_ms';
 if(['M2_INSPECT','M2_CLAIM','M2_ACTIVATE'].includes(row))return 'awakening_ms';
 if(['GREET','GREET_AGAIN','TALK','ASK_NAME','ASK_CONTACT','ASK_WORK_ROLE',empathyResponseRow,'END_CONTACT'].includes(row)||isB2Message(row))return 'social_ms';
 return null;
}
// Called only with the controller's validated scoped receipt history. The
// Chronicle and practice projections are consistency checks, not authorization.
export function projectB2DailyActivity(view,segments,expectedEpoch='E1'){
 const exploration=projectB2Exploration(view,segments,expectedEpoch);
 if(!exploration)return null;
 const practice=projectB2PracticeHistory(view,segments,exploration,expectedEpoch);
 if(!practice)return null;
 const today=Math.floor(view.now_ms/DAY),first=Math.max(0,today-6);
 const daily=Array.from({length:today-first+1},()=>empty()),all=empty(),independentDaily=daily.map(()=>0);let independentTotal=0;
 for(const segment of segments){
  const r=JSON.parse(segment.receipt_bytes),key=category(r.source_row_id);
  if(key===null)return null;
  all[key]=(all[key]??0)+r.end_ms-r.start_ms;
  const independent=[STRENGTH_PRACTICE_ROW,AGILITY_PRACTICE_ROW].includes(r.source_row_id);if(independent)independentTotal+=r.end_ms-r.start_ms;
  // Half-open intervals; never count time before the recorded history.
  for(let t=Math.max(r.start_ms,first*DAY);t<r.end_ms;){
   const day=Math.floor(t/DAY),end=Math.min((day+1)*DAY,r.end_ms);
   daily[day-first][key]=(daily[day-first][key]??0)+end-t;if(independent)independentDaily[day-first]+=end-t;t=end;
  }
 }
 const a=exploration.activity;
 if(sum(all)!==a.elapsed_ms||all.movement_ms!==a.movement_ms||all.wait_ms+all.rest_ms!==a.wait_ms||
    all.practice_ms!==practice.total_ms+independentTotal||all.practice_ms+all.social_ms+all.observation_ms+all.employment_ms+all.work_ms+all.purchase_ms+all.awakening_ms+all.ability_practice_ms+all.encounter_ms+(all.medical_ms??0)+(all.crafting_ms??0)!==a.other_ms)return null;
 const rows=daily.map((d,i)=>Object.freeze({date:date((first+i)*DAY),...d,recorded_ms:sum(d)}));
 if(rows.some((d,i)=>d.practice_ms!==practice.recent_days[i]?.practice_ms+independentDaily[i]))return null;
 return Object.freeze({version:'b2-daily-activity-review-v1',total:Object.freeze({...all,recorded_ms:sum(all)}),today:rows.at(-1),recent_days:Object.freeze(rows)});
}
