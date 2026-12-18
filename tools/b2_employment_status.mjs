// Read-only own employment status, derived from the admitted economy agreement.
// Never infer a current job from a historical offer, wage, or creation intent.
const exact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const role='ECO-MAINTENANCE';
export function validB2EmploymentStatus(value){
 return exact(value,['status','role_id','rate_minor_per_hour'])&&(value.status==='none'?value.role_id===null&&value.rate_minor_per_hour===null:value.status==='active'&&value.role_id===role&&nat(value.rate_minor_per_hour)&&value.rate_minor_per_hour>0);
}
export function projectB2EmploymentStatus(world){
 const e=world?.economy,w=e?.worker,p=world?.player,a=w?.agreement;
 if(!e||!w||!p||world.world_id!=='M1A-FIX'||typeof world.epoch_id!=='string'||world.epoch_id==='E1'||!nat(world.now_ms)||p.actor_id!=='FIX-P'||e.world_id!==world.world_id||e.epoch_id!==world.epoch_id||w.world_id!==world.world_id||w.epoch_id!==world.epoch_id||w.actor_id!==p.actor_id||w.accounts?.worker?.owner_id!==p.actor_id)return null;
 if(a===null)return {status:'none',role_id:null,rate_minor_per_hour:null};
 if(!a||a.worker_id!==p.actor_id||a.role_id!==role||a.worker_account_id!==w.accounts.worker.id||a.employer_account_id!==w.accounts.employer?.id||a.employer_entity_id!==w.accounts.employer?.owner_id||a.currency!=='CR'||!nat(a.accepted_ms)||!nat(a.effective_from_ms)||a.accepted_ms>a.effective_from_ms||world.now_ms<a.effective_from_ms )return null;
 if(a.status==='ended')return world.employment_exit_review===true&&a.ended_reason==='voluntary_resignation'&&typeof a.ended_event_id==='string'&&/^ECO-[1-9][0-9]*-RESIGN$/.test(a.ended_event_id)&&nat(a.effective_until_ms)&&a.effective_until_ms>a.effective_from_ms&&world.now_ms>=a.effective_until_ms&&[a.earned_minor,a.paid_minor,a.payable_minor].every(nat)&&a.earned_minor===a.paid_minor+a.payable_minor?{status:'none',role_id:null,rate_minor_per_hour:null}:null;
 if(a.status!=='accepted_active'||a.effective_until_ms!==null&&(!nat(a.effective_until_ms)||world.now_ms>=a.effective_until_ms))return null;
 const result={status:'active',role_id:a.role_id,rate_minor_per_hour:a.rate_minor_per_hour};
 return validB2EmploymentStatus(result)?result:null;
}
export function b2OccupationLabel(value){
 return !validB2EmploymentStatus(value)?null:value.status==='none'?'Not employed':'Maintenance worker';
}
