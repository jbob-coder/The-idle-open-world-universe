// Read-only B2 Chronicle projection from the existing validated controller frame.
// No authored quest instance, reward, deadline, mutation or private state.
import {fromTick,MAX_TICK} from '../tools/world_calendar.mjs';
const validTick=x=>Number.isSafeInteger(x)&&x>=0&&x<=MAX_TICK;
const scope=r=>r?.world_id==='M1A-FIX'&&r.epoch_id==='E1'&&r.actor_id==='FIX-P';
const locations=Object.freeze(['Upper-floor landing','Building lobby']);
const date=t=>{
 const d=fromTick(t),pad=n=>String(n).padStart(2,'0');
 return String(d.year).padStart(4,'0')+'-'+pad(d.month)+'-'+pad(d.day)+' '+pad(d.hour)+':'+pad(d.minute)+':'+pad(d.second);
};
export function projectB2Journal(view,segments){
 if(!scope(view)||!Array.isArray(view.choices)||!Array.isArray(segments)||
    !Number.isSafeInteger(view.actor_visible_revision)||view.actor_visible_revision!==segments.length||
    !validTick(view.now_ms))return null;
 const entries=[],seen=new Set();
 let end=null;
 for(let i=0;i<segments.length;i++){
  const segment=segments[i];
  let r;try{r=JSON.parse(segment.receipt_bytes);}catch{return null;}
  if(!scope(r)||r.content_version!=='m1a-demo-v1'||r.resulting_public_head?.actor_visible_revision!==i+1||
     typeof r.receipt_id!=='string'||seen.has(r.receipt_id)||!validTick(r.start_ms)||!validTick(r.end_ms)||
     r.end_ms<=r.start_ms||(end!==null&&r.start_ms!==end)||r.end_ms>view.now_ms||
     !Array.isArray(r.own_effects)||!['WAIT','TRAVEL','RESUME'].includes(r.source_row_id)||
     r.source_choice_id!==r.source_row_id+'-'+i)return null;
  seen.add(r.receipt_id);end=r.end_ms;
  const arrivals=r.own_effects.filter(e=>e?.kind==='arrival');
  if(arrivals.length){
   const expected=locations[entries.length];
   if(r.own_effects.length!==1||arrivals.length!==1||r.outcome!=='completed'||
      r.source_row_id==='WAIT'||expected===undefined||arrivals[0].location_label!==expected)return null;
   entries.push({id:'b2-exploration-'+entries.length,at:date(r.end_ms),
     task:'Reach the '+expected.toLowerCase(),
     decision:r.source_row_id==='RESUME'?'Resume walking':'Walk toward the next location',
     outcome:'Reached '+expected+'.'});
  }
 }
 if(end!==null&&end!==view.now_ms)return null;
 // A stale or inconsistent public location is not a completed objective.
 const anchor=view.location?.anchor_id;
 if(anchor!==undefined){
  const expected=['LOC-0001','LOC-0002','LOC-0003'][entries.length];
  if(anchor!==expected)return null;
 }else if(!view.location?.route_id||entries.length>=2)return null;
 const completed=entries.length===2;
 const movement=view.choices.find(c=>c?.actor_visible_revision===view.actor_visible_revision&&
   (c.row_id==='TRAVEL'||c.row_id==='RESUME')&&typeof c.label==='string');
 return {objective:{title:'Explore the building lobby',status:completed?'completed':movement?'available':'unavailable',
   instruction:completed?null:movement?.label??null,deadline:null},
   entries,questAvailability:'not_connected'};
}
