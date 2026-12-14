// Starter intervention receipt, structural check only. Clock must replay actual admission and H1 effects.
export const interventionVersion='rpg-intervention-starter-receipt-v1';
export const interventionRows=Object.freeze(['INTERVENE_ACCEPT','INTERVENE_DECLINE','INTERVENE_SHIELD','INTERVENE_WARN','INTERVENE_GUARD','INTERVENE_WITHDRAW']);
export const isInterventionRow=row=>interventionRows.includes(row);
const exact=(x,k)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Reflect.ownKeys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
const nat=x=>Number.isSafeInteger(x)&&x>=0;
export function validInterventionEffect(e){
 if(!exact(e,['kind','action','status','windows','own_hp_lost','subject_harmed','subject_incapacitated'])||e.kind!=='protective_intervention'||!isInterventionRow(e.action)||!nat(e.windows)||e.windows>2||!nat(e.own_hp_lost)||typeof e.subject_harmed!=='boolean'||typeof e.subject_incapacitated!=='boolean'||e.subject_incapacitated&&!e.subject_harmed)return false;
 const noHarm=e.own_hp_lost===0&&!e.subject_harmed&&!e.subject_incapacitated;
 if(e.action==='INTERVENE_ACCEPT'||e.action==='INTERVENE_DECLINE')return e.windows===0&&noHarm&&e.status===(e.action==='INTERVENE_ACCEPT'?'accepted':'closed');
 if(e.action==='INTERVENE_WITHDRAW')return e.windows<2&&noHarm&&e.status==='closed';
 if(e.windows===0)return false;
 if(e.action==='INTERVENE_SHIELD')return e.own_hp_lost===(e.windows===1?1:3)&&!e.subject_harmed&&!e.subject_incapacitated&&(e.windows===1?e.status==='accepted':['completed','closed'].includes(e.status));
 return e.own_hp_lost===0&&e.subject_harmed&&e.status===(e.windows===2||e.subject_incapacitated?'closed':'accepted');
}
export function validInterventionReceipt(r,epoch){
 const e=r?.own_effects?.[0];
 return !!r&&r.world_id==='M1A-FIX'&&r.actor_id==='FIX-P'&&typeof r.epoch_id==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(r.epoch_id)&&r.epoch_id!=='E1'&&(epoch===undefined||epoch===r.epoch_id)&&r.content_version===interventionVersion&&isInterventionRow(r.source_row_id)&&r.outcome==='completed'&&nat(r.start_ms)&&nat(r.end_ms)&&r.end_ms-r.start_ms===5000&&Array.isArray(r.own_effects)&&r.own_effects.length===1&&validInterventionEffect(e)&&e.action===r.source_row_id&&r.activity_view===null&&r.visible_counterparty_response===null&&Array.isArray(r.observed_facts)&&r.observed_facts.length===0;
}
export function interventionNarration(r){
 if(!validInterventionReceipt(r))return null;
 const e=r.own_effects[0];
 const lines={INTERVENE_ACCEPT:'You stay to help the worker.',INTERVENE_DECLINE:'You leave the situation alone.',INTERVENE_WITHDRAW:'You stop helping and withdraw.',INTERVENE_SHIELD:'You take the impact instead of the worker.',INTERVENE_WARN:'You warn the worker and take cover. The worker still takes some of the impact.',INTERVENE_GUARD:'You protect yourself. The impact reaches the worker.'};
 let text=lines[e.action];
 if(e.action==='INTERVENE_SHIELD'&&e.windows===2)text+=' The impact leaves you with a leg injury.';
 if(e.own_hp_lost)text+=' You lose '+e.own_hp_lost+' HP.';
 if(e.subject_incapacitated)text+=' The worker can no longer continue.';
 if(e.status==='completed')text+=' You have protected the worker from both impacts.';
 else if(e.status==='closed'&&e.windows===2)text+=' The danger passes, but you could not prevent all harm.';
 return text;
}
