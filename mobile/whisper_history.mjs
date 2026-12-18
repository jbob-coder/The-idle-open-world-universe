// Read-only formatting of committed outgoing history; no message or clock authority.
import {fromTick} from '../tools/world_calendar.mjs';
const pad=(n,width=2)=>String(n).padStart(width,'0');
const label=s=>typeof s==='string'&&s.trim().length>0;
export function projectWhisperHistory(history){
 if(!Array.isArray(history))return null;
 const rows=[],seen=new Set();let previous=-1;
 for(const m of history){
  if(!m||!label(m.id)||seen.has(m.id)||!label(m.to)||!label(m.text)||
    m.status!=='sent_no_delivery_record'||!Number.isSafeInteger(m.at_ms)||m.at_ms<=previous)return null;
  let c;try{c=fromTick(m.at_ms);}catch{return null;}
  const timestamp=pad(c.year,4)+'-'+pad(c.month)+'-'+pad(c.day)+' '+pad(c.hour)+':'+pad(c.minute)+':'+pad(c.second)+(c.millisecond?'.'+pad(c.millisecond,3):'');
  rows.push(Object.freeze({id:m.id,to:m.to,text:m.text,timestamp,status:m.status}));
  seen.add(m.id);previous=m.at_ms;
 }
 return Object.freeze(rows);
}
