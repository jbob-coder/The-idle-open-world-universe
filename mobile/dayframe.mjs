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

// A month selection is presentation state only. The committed date always controls Today.
const monthStart=(year,month)=>toTick({year,month,day:1,hour:0,minute:0,second:0,millisecond:0});
const monthIndex=(year,month)=>(year-1)*12+month-1;
const lastMonth=monthIndex(9999,12);
export function projectDayframeMonth(view,selection=null){
 const current=projectDayframe(view);if(!current)return null;
 const [year,month]=current.date.split('-').map(Number),today=monthIndex(year,month);
 const index=selection===null?today:selection;
 if(!Number.isSafeInteger(index)||index<0||index>lastMonth)return null;
 const y=Math.floor(index/12)+1,m=index%12+1,start=monthStart(y,m);
 const end=index===lastMonth?MAX_TICK+1:monthStart(Math.floor((index+1)/12)+1,(index+1)%12+1);
 const cells=Array.from({length:weekday(start)-1},()=>null);
 for(let at=start;at<end;at+=DAY){
  const civil=fromTick(at),label=date(civil);
  cells.push(Object.freeze({day:civil.day,date:label,current:label===current.date}));
 }
 while(cells.length%7)cells.push(null);
 return Object.freeze({index,today,year:y,month:m,cells:Object.freeze(cells),
  previous:index===0?null:index-1,next:index===lastMonth?null:index+1});
}
