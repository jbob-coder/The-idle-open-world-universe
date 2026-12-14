import {clinicTreatmentRow} from './b2_m2_receipt_contract.mjs';
import {clockContentVersion,drillRow} from './b2_m2_receipt_contract.mjs';
// Read-only review projection: only from the session's authenticated committed frame.
// Purchases are history, not inventory; last job event is not current employment authority.
import {validateM1aScopedReceipt} from './narrative_player_flow.mjs';
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const kinds={APPLY_JOB:'job_offer',ACCEPT_JOB:'job_accepted',RESIGN_JOB:'job_resigned',REAPPLY_AFTER_RESIGN:'job_rehire_offer',WORK_SHIFT:'work_wage',BUY_SUPPLY:'purchase',[clinicTreatmentRow]:'clinic_treatment'};
const add=(a,b)=>{const n=a+b;if(!nat(n))throw Error('finance history overflow');return n;};
export function projectB2FinanceHistory(view,segments,expectedEpoch){
 try{
  if(typeof expectedEpoch!=='string'||!expectedEpoch||view?.epoch_id!==expectedEpoch||
    view.world_id!=='M1A-FIX'||view.actor_id!=='FIX-P'||!nat(view.now_ms)||
    !Array.isArray(segments)||view.actor_visible_revision!==segments.length)return null;
  const credits=view.own_status?.credits;
  if(!nat(credits?.clean_minor)||!nat(credits?.dirty_minor))return null;
  const seen=new Set(),commands=new Set(),items=new Map();
  let end=null,lastJob=null,rate=null,earned=0,paid=0,payable=null,cleanSpent=0,dirtySpent=0,workActions=0,medicalSpent=0,archivedPayable=0,rehireSeen=false;
  for(let i=0;i<segments.length;i++){
   const raw=JSON.parse(segments[i].receipt_bytes);
   if(raw.content_version!==clockContentVersion(raw.source_row_id)||seen.has(raw.receipt_id)||commands.has(raw.command_id)||
     raw.end_ms>view.now_ms||!nat(raw.start_ms)||(end!==null&&raw.start_ms!==end))return null;
   const r=validateM1aScopedReceipt(raw,{world_id:view.world_id,epoch_id:expectedEpoch,actor_id:view.actor_id,
     command_id:raw.command_id,choice_id:raw.source_choice_id,row_id:raw.source_row_id,actor_visible_revision:i,prepared_ms:end??raw.start_ms});
   seen.add(r.receipt_id);commands.add(r.command_id);end=r.end_ms;
   const kind=Object.hasOwn(kinds,r.source_row_id)?kinds[r.source_row_id]:null;
   if(kind===null){if(r.own_effects.some(e=>Object.values(kinds).includes(e.kind)))return null;continue;}
   if(r.outcome!=='completed'||r.own_effects.length!==1||r.own_effects[0].kind!==kind)return null;
   const e=r.own_effects[0];
   if(kind==='job_rehire_offer'){if(lastJob!=='job_resigned'||e.prior_payable_minor!==add(archivedPayable,payable??0))return null;archivedPayable=e.prior_payable_minor;rehireSeen=true;payable=0;lastJob=kind;rate=e.rate_minor_per_hour;}
   else if(kind==='job_offer'||kind==='job_accepted'){lastJob=kind;rate=e.rate_minor_per_hour;}
   else if(kind==='job_resigned'){if(lastJob!=='job_accepted'||e.payable_minor!==(payable??0))return null;lastJob=kind;payable=e.payable_minor;}
   else if(kind==='work_wage'){earned=add(earned,e.earned_minor);paid=add(paid,e.paid_minor);payable=e.payable_minor;workActions++;}
   else if(kind==='clinic_treatment'){cleanSpent=add(cleanSpent,e.clean_spent_minor);dirtySpent=add(dirtySpent,e.dirty_spent_minor);medicalSpent=add(medicalSpent,e.paid_minor);}
   else{
    cleanSpent=add(cleanSpent,e.clean_spent_minor);dirtySpent=add(dirtySpent,e.dirty_spent_minor);
    const old=items.get(e.item_id)??{item_id:e.item_id,quantity:0,spent_minor:0};
    items.set(e.item_id,{item_id:e.item_id,quantity:add(old.quantity,e.quantity),spent_minor:add(old.spent_minor,add(e.clean_spent_minor,e.dirty_spent_minor))});
   }
  }
  if(end!==null&&end!==view.now_ms)return null;
  return Object.freeze({version:'B2FinanceHistory-review-v1',last_job_event:lastJob,rate_minor_per_hour:rate,work_actions:workActions,
   earned_minor:earned,paid_minor:paid,last_reported_payable_minor:rehireSeen?add(archivedPayable,payable??0):payable,clean_spent_minor:cleanSpent,dirty_spent_minor:dirtySpent,
   ...(medicalSpent?{medical_spent_minor:medicalSpent}:{}),purchases:Object.freeze([...items.values()].map(Object.freeze))});
 }catch{return null;}
}
