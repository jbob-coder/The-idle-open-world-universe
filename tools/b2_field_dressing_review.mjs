// Explicitly opted-in synthetic recovery item, no writer.
import {MAX_TICK} from './world_calendar.mjs';
export const FIELD_DRESSING_ID='ECO-FIELD-DRESSING';
export const FIELD_DRESSING_ROW='USE_FIELD_DRESSING';
export const FIELD_DRESSING_VERSION='b2-field-dressing-review-v1';
export const FIELD_DRESSING_MS=5000;
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const exact=(o,keys)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const ok=(x,m)=>{if(!x)throw Error(m);};
export function dressingQuantity(w){
 if(w?.field_dressing_review!==true||w.world_id!=='M1A-FIX'||typeof w.epoch_id!=='string'||w.epoch_id==='E1'||w.player?.actor_id!=='FIX-P'||w.economy?.world_id!==w.world_id||w.economy?.epoch_id!==w.epoch_id||w.economy?.worker?.actor_id!==w.player.actor_id||w.economy.worker.accounts?.worker?.owner_id!==w.player.actor_id)return 0;
 const sh=w.economy.shop;if(sh?.offer?.item_id!==FIELD_DRESSING_ID||!Array.isArray(sh.inventory))return 0;
 const rows=sh.inventory.filter(i=>i?.item_id===FIELD_DRESSING_ID);
 return rows.length===1&&exact(rows[0],['item_id','quantity'])&&nat(rows[0].quantity)?rows[0].quantity:0;
}
export function canUseFieldDressing(w){return dressingQuantity(w)>0&&w.player.transit===null&&w.encounter?.phase!=='active'&&nat(w.now_ms)&&w.now_ms<=MAX_TICK-FIELD_DRESSING_MS;}
export function stageFieldDressing(w,healthStage,eligible,end){
 ok(canUseFieldDressing(w)&&end===w.now_ms+FIELD_DRESSING_MS,'field dressing unavailable');
 const result=healthStage.advanceFieldDressing(w,w.health,{end_ms:end,eligible});
 const amount=result.effects.find(e=>e.kind==='hp_field_dressing'&&e.actor_id===w.player.actor_id)?.amount;
 ok(amount===1,'field dressing effect mismatch');
 const state=JSON.parse(JSON.stringify(w.economy)),item=state.shop.inventory.find(i=>i.item_id===FIELD_DRESSING_ID);
 item.quantity--;
 return {state,health:result.state,effects:[{kind:'field_dressing_used',item_id:FIELD_DRESSING_ID,quantity:1,hp_restored:amount}]};
}
export function validFieldDressingEffect(e){return exact(e,['kind','item_id','quantity','hp_restored'])&&e.kind==='field_dressing_used'&&e.item_id===FIELD_DRESSING_ID&&e.quantity===1&&e.hp_restored===1;}
export function validFieldDressingReceipt(r){return !!r&&r.world_id==='M1A-FIX'&&r.actor_id==='FIX-P'&&typeof r.epoch_id==='string'&&r.epoch_id!=='E1'&&r.source_row_id===FIELD_DRESSING_ROW&&r.content_version===FIELD_DRESSING_VERSION&&nat(r.start_ms)&&nat(r.end_ms)&&r.end_ms-r.start_ms===FIELD_DRESSING_MS&&r.outcome==='completed'&&Array.isArray(r.own_effects)&&r.own_effects.length===1&&validFieldDressingEffect(r.own_effects[0])&&Array.isArray(r.observed_facts)&&r.observed_facts.length===0&&r.visible_counterparty_response===null&&r.activity_view===null;}
