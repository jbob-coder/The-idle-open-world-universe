// Exact structural receipt contract; gateway replays actual admission and effects.
const rows=Object.freeze(['INCIDENT_CLEAR','INCIDENT_PIVOT_CLEAR','INCIDENT_GRIP_CLEAR','INCIDENT_WEDGE','INCIDENT_GRIP_WEDGE','INCIDENT_DECLINE']);
export const handcartRestorationRow='CART_RELEASE_WEDGE';
export const handcartRestorationVersion='rpg-handcart-restoration-v1';
export const handcartRows=Object.freeze([...rows,handcartRestorationRow]);
export const handcartVersion='rpg-handcart-receipt-v1';
export const handcartCreativityVersion='rpg-handcart-creativity-v1';
export const handcartReceiptVersion=row=>row==='INCIDENT_PIVOT_CLEAR'?handcartCreativityVersion:row===handcartRestorationRow?handcartRestorationVersion:handcartVersion;
export const isHandcartRow=row=>handcartRows.includes(row);
const exact=(x,k)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
export function validHandcartEffect(e){
 if(!exact(e,['kind','action','result','passage','mastery_delta','unlocked'])||e.kind!=='handcart_incident'||!isHandcartRow(e.action)||!['completed','failed_actual','declined','restored'].includes(e.result)||!Number.isSafeInteger(e.mastery_delta)||e.mastery_delta<0||e.mastery_delta>20000||!Array.isArray(e.unlocked)||new Set(e.unlocked).size!==e.unlocked.length||!e.unlocked.every(x=>['AB-00001-N02','AB-00001-N03'].includes(x)))return false;
 if(e.action==='INCIDENT_PIVOT_CLEAR')return e.result==='completed'&&e.passage==='clear'&&e.mastery_delta===0&&e.unlocked.length===0;
 if(e.action===handcartRestorationRow)return e.result==='restored'&&e.passage==='partly_obstructed'&&e.mastery_delta===0&&e.unlocked.length===0;
 if(e.result==='restored')return false;
 const grip=e.action.includes('_GRIP_'),decline=e.action==='INCIDENT_DECLINE';
 return (decline===(e.result==='declined'))&&(grip||(e.mastery_delta===0&&e.unlocked.length===0))&&(!e.unlocked.length||e.mastery_delta>0)&&e.passage===(e.result==='completed'?(e.action.endsWith('CLEAR')?'clear':'fully_obstructed'):'partly_obstructed');
}
export function validHandcartReceipt(r,expectedEpoch){
 const e=r?.own_effects?.[0];
 return !!r&&r.world_id==='M1A-FIX'&&r.actor_id==='FIX-P'&&typeof r.epoch_id==='string'&&r.epoch_id!=='E1'&&(expectedEpoch===undefined||r.epoch_id===expectedEpoch)&&isHandcartRow(r.source_row_id)&&r.content_version===handcartReceiptVersion(r.source_row_id)&&Array.isArray(r.own_effects)&&r.own_effects.length===1&&validHandcartEffect(e)&&e.action===r.source_row_id&&r.outcome===(e.result==='failed_actual'?'failed_actual':'completed')&&Number.isSafeInteger(r.start_ms)&&Number.isSafeInteger(r.end_ms)&&r.end_ms-r.start_ms===5000&&r.activity_view===null&&r.visible_counterparty_response===null&&Array.isArray(r.observed_facts)&&r.observed_facts.length===0;
}
