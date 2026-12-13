// Read-only review projection for already admitted PUBLIC reports.
// The caller must prove ledger/source authority. This module does not publish,
// authenticate, generate, schedule or persist an event, or grant actor knowledge.
import {CALENDAR_VERSION,MAX_TICK,fromTick} from '../tools/world_calendar.mjs';
const id=v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9._:-]{0,79}$/.test(v);
const text=(v,max)=>typeof v==='string'&&v===v.trim()&&v.length>0&&v.length<=max&&!/[\u0000-\u001f\u007f]/.test(v)&&[...v].every(c=>{const n=c.codePointAt(0);return n<0xd800||n>0xdfff;});
const tick=v=>Number.isSafeInteger(v)&&v>=0&&v<=MAX_TICK;
const rev=v=>Number.isSafeInteger(v)&&v>=0;
const exact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v))&&Reflect.ownKeys(v).length===keys.length&&keys.every(k=>{const d=Object.getOwnPropertyDescriptor(v,k);return d?.enumerable&&Object.hasOwn(d,'value');});
const batchKeys=['version','world_id','epoch_id','actor_id','revision','now_ms','reports'];
const rowKeys=['id','publication_revision','published_ms','source_id','source_label','headline','body','certainty','event_ms','public_event_ref'];
const pad=(v,n=2)=>String(v).padStart(n,'0');
function date(t){const c=fromTick(t);return pad(c.year,4)+'-'+pad(c.month)+'-'+pad(c.day)+' '+pad(c.hour)+':'+pad(c.minute);}
export function projectPublicNewsReview(view,batch){
 // Null is unavailable; an authenticated empty batch is a valid empty feed.
 if(!view||view.calendar_version!==CALENDAR_VERSION||!id(view.world_id)||!id(view.epoch_id)||!id(view.actor_id)||!rev(view.actor_visible_revision)||!tick(view.now_ms))return null;
 if(!exact(batch,batchKeys)||batch.version!==1||batch.world_id!==view.world_id||batch.epoch_id!==view.epoch_id||batch.actor_id!==view.actor_id||batch.revision!==view.actor_visible_revision||batch.now_ms!==view.now_ms||!Array.isArray(batch.reports))return null;
 const seen=new Set(),rows=[];
 for(const row of batch.reports){
  if(!exact(row,rowKeys)||!id(row.id)||seen.has(row.id)||!rev(row.publication_revision)||!tick(row.published_ms)||!id(row.source_id)||!text(row.source_label,120)||!text(row.headline,240)||!text(row.body,4000))return null;
  // Confirmed event reference is PUBLIC, not an internal event or NPC record.
  // Unverified claims carry no authoritative event identity or event time.
  if(row.certainty==='confirmed'){
   if(!tick(row.event_ms)||row.event_ms>row.published_ms||!id(row.public_event_ref))return null;
  }else if(row.certainty==='attributed_unverified'){
   if(row.event_ms!==null||row.public_event_ref!==null)return null;
  }else return null;
  seen.add(row.id);
  if(row.publication_revision>batch.revision||row.published_ms>batch.now_ms)continue;
  // Do not pass through the input object, internal scope, or source metadata.
  rows.push({id:row.id,published_ms:row.published_ms,published_at:date(row.published_ms),source:row.source_label,headline:row.headline,body:row.body,certainty:row.certainty});
 }
 rows.sort((a,b)=>b.published_ms-a.published_ms||(a.id<b.id?-1:a.id>b.id?1:0));
 return Object.freeze(rows.map(Object.freeze));
}
