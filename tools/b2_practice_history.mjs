// Read-only daily practice evidence, called only after scoped exploration replay.
// Intervals are half-open [start,end), including when a practice crosses midnight.
// No progression rewards, personal dates of birth, save fields or wall clock.
import {fromTick,MAX_TICK} from './world_calendar.mjs';
import {BALANCE_PRACTICE_MS,isTrainingPractice,isBalancePractice,advanceFoundation,FOUNDATION_REQUIRED} from './b2_training.mjs';
const DAY=86400000;
const scope=r=>r?.world_id==='M1A-FIX'&&r.epoch_id==='E1'&&r.actor_id==='FIX-P';
const tick=v=>Number.isSafeInteger(v)&&v>=0&&v<=MAX_TICK;
const date=v=>{const c=fromTick(v);return String(c.year).padStart(4,'0')+'-'+String(c.month).padStart(2,'0')+'-'+String(c.day).padStart(2,'0');};
export function projectB2PracticeHistory(view,segments,exploration){
 if(!scope(view)||!tick(view.now_ms)||!Array.isArray(segments)||view.actor_visible_revision!==segments.length||!exploration?.activity)return null;
 const today=Math.floor(view.now_ms/DAY),first=Math.max(0,today-6);
 let total=0,sessions=0,foundation=0,control=0,last=null,priorEnd=null;const daily=new Map(),seen=new Set();
 for(let i=0;i<segments.length;i++){
  let r;try{r=JSON.parse(segments[i].receipt_bytes);}catch{return null;}
  if(!scope(r)||!['m1a-demo-v1','m1a-demo-v2'].includes(r.content_version)||r.resulting_public_head?.actor_visible_revision!==i+1||
   typeof r.receipt_id!=='string'||!r.receipt_id||seen.has(r.receipt_id)||!tick(r.start_ms)||!tick(r.end_ms)||r.start_ms>=r.end_ms||
   r.end_ms>view.now_ms||(priorEnd!==null&&priorEnd!==r.start_ms)||r.source_choice_id!==r.source_row_id+'-'+i)return null;
  seen.add(r.receipt_id);priorEnd=r.end_ms;
  if(!isTrainingPractice(r.source_row_id))continue;
  if(r.outcome!=='completed'||r.end_ms-r.start_ms!==BALANCE_PRACTICE_MS||!Array.isArray(r.own_effects)||r.own_effects.length!==0||
    r.visible_counterparty_response!==null||!Array.isArray(r.observed_facts)||r.observed_facts.length!==0)return null;
  if(!isBalancePractice(r.source_row_id)&&foundation!==FOUNDATION_REQUIRED)return null;
  foundation=advanceFoundation(foundation,r.source_row_id);
  if(!isBalancePractice(r.source_row_id))control++;
  sessions++;total+=r.end_ms-r.start_ms;last=r.end_ms-1;
  for(let start=r.start_ms;start<r.end_ms;){
   const day=Math.floor(start/DAY),end=Math.min((day+1)*DAY,r.end_ms);
   daily.set(day,(daily.get(day)??0)+end-start);start=end;
  }
 }
 if((priorEnd!==null&&priorEnd!==view.now_ms)||total!==exploration.activity.balance_practice_ms||sessions!==exploration.activity.balance_sessions||foundation!==exploration.activity.balance_foundation_sessions||control!==exploration.activity.balance_control_sessions)return null;
 const recent=[];for(let day=first;day<=today;day++)recent.push(Object.freeze({date:date(day*DAY),practice_ms:daily.get(day)??0}));
 return Object.freeze({total_ms:total,sessions,foundation_sessions:foundation,control_sessions:control,distinct_days:daily.size,today_ms:daily.get(today)??0,
  last_seven_days_ms:recent.reduce((sum,d)=>sum+d.practice_ms,0),last_practice_date:last===null?null:date(last),recent_days:Object.freeze(recent)});
}
