// Dayframe: read-only projection of the actor's public fictional date.
// The trusted session supplies display_date; no device time or appointment authority.
import {toTick,fromTick,weekday,MAX_TICK} from '../tools/world_calendar.mjs';
const DAY=86400000, names=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const pad=n=>String(n).padStart(2,'0');
const date=c=>String(c.year).padStart(4,'0')+'-'+pad(c.month)+'-'+pad(c.day);
export function projectDayframe(view){
 const m=typeof view?.date==='string'?/^(\d{1,4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(view.date):null;
 if(!m||m[0]!==view.date)return null;
 const [year,month,day,hour,minute,second]=m.slice(1).map(Number);
 let tick;try{tick=toTick({year,month,day,hour,minute,second,millisecond:0});}catch{return null;}
 const today=Math.floor(tick/DAY)*DAY,weekStart=today-(weekday(tick)-1)*DAY;
 const week=[];
 for(let i=0;i<7;i++){
  const at=weekStart+i*DAY;
  if(at<0||at>MAX_TICK)continue;
  week.push({date:date(fromTick(at)),weekday:names[weekday(at)-1],current:at===today});
 }
 return {date:date(fromTick(tick)),time:pad(hour)+':'+pad(minute)+':'+pad(second),weekday:names[weekday(tick)-1],week,appointments:'not_connected'};
}
