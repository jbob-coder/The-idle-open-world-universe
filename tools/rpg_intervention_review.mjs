// Detached RPG review, not a gameplay writer. Host authenticates the hazard,
 // actor presence, response capability and action interval, and commits H1 once.
import {MAX_TICK} from './world_calendar.mjs';
import {projectQuestLifecycle} from './quest_lifecycle_reference.mjs';
import {projectNaturalBalance,validNaturalBalanceStatus} from './b2_training.mjs';
const historicalVersion='RPG-intervention-review-v1';
export const starterInterventionReview='RPG-intervention-starter-review-v2';
const loc='LOC-0003',subject='FIX-W',ms=5000;
const exact=(x,k)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Reflect.ownKeys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
const ok=(x,m='invalid intervention review')=>{if(!x)throw Error(m)};
const tick=x=>Number.isSafeInteger(x)&&x>=0&&x<=MAX_TICK;
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(x)&&x!=='E1';
const copy=x=>JSON.parse(JSON.stringify(x));
const rows=Object.freeze({INTERVENE_ACCEPT:'accept',INTERVENE_DECLINE:'decline',INTERVENE_SHIELD:'shield',INTERVENE_WARN:'warn',INTERVENE_GUARD:'guard',INTERVENE_WITHDRAW:'withdraw'});
const hazards=Object.freeze([{id:'quick',own:1,other:2,injury:null},{id:'heavy',own:3,other:3,injury:'fixture-leg-bruise'}].map(Object.freeze));
const actionKeys=['row','revision','start_ms','end_ms','own_loss','subject_loss','subject_incapacitated'];
export function createRpgInterventionReview({review,expectedEpoch,health}){
 const version=review,starter=review===starterInterventionReview;
 ok((review===historicalVersion||starter)&&id(expectedEpoch)&&typeof health?.advance==='function'&&typeof health?.ownHealth==='function','explicit intervention review required');
 const scope=w=>{
  ok(w?.world_id==='M1A-FIX'&&w.epoch_id===expectedEpoch&&w.player?.actor_id==='FIX-P'&&Number.isSafeInteger(w.revision)&&w.revision>=0&&w.revision<Number.MAX_SAFE_INTEGER&&tick(w.now_ms),'invalid intervention world');
  return {world_id:w.world_id,epoch_id:w.epoch_id,actor_id:'FIX-P',instance_id:'FIX-INTERVENTION-01'};
 };
 const local=w=>w.player.location_id===loc&&w.player.transit===null;
 function proof(w,p){
  scope(w);ok(exact(p,['world_id','epoch_id','revision','actor_id','subject_id','location_id','hazard_observed','subject_present','assistance_allowed','warning_reachable'])&&p.world_id===w.world_id&&p.epoch_id===w.epoch_id&&p.revision===w.revision&&p.actor_id==='FIX-P'&&p.subject_id===subject&&p.location_id===loc&&['hazard_observed','subject_present','assistance_allowed','warning_reachable'].every(k=>typeof p[k]==='boolean'),'foreign intervention evidence');
  return local(w)&&p.hazard_observed&&p.subject_present;
 }
 function currentHealth(w){
  const own=health.ownHealth(w,w.health),other=w.health.actors.find(a=>a.actor_id===subject);ok(other,'missing initialized subject');return {own,other};
 }
 function stats(w){
  const n=w.natural_balance;ok(n?.policy.version===8&&n.through_ms===w.now_ms,'current V8 required');
  const p=projectNaturalBalance(n);ok(validNaturalBalanceStatus(p,{...scope(w),actor_visible_revision:w.revision}),'stale intervention attributes');return p.values;
 }
 function open(w,p){
  const sc=scope(w),h=currentHealth(w);ok(proof(w,p)&&h.own.health.current>0&&h.other.current_hp>0&&w.now_ms<=MAX_TICK-30000,'local hazard not admitted');stats(w);
  return {version,offer:{...sc,definition_id:'FIX-INTERVENTION',offer_event_id:'INTERVENTION-OFFER-'+w.revision,offered_ms:w.now_ms,accept_by_ms:w.now_ms+30000,prior_instance_id:null},opening_revision:w.revision,history:[]};
 }
 // Derive lifecycle from ordered stage evidence; never infer future harm from expiry.
 // Semantic historical replay against the real Clock remains an adoption gate.
 function state(w,s){
  const sc=scope(w);ok(exact(s,['version','offer','opening_revision','history'])&&s.version===version&&Object.keys(sc).every(k=>s.offer?.[k]===sc[k])&&Number.isSafeInteger(s.opening_revision)&&s.opening_revision>=0&&s.opening_revision<=w.revision&&s.offer.definition_id==='FIX-INTERVENTION'&&s.offer.offer_event_id==='INTERVENTION-OFFER-'+s.opening_revision&&s.offer.accept_by_ms===s.offer.offered_ms+30000&&s.offer.prior_instance_id===null&&Array.isArray(s.history)&&s.history.length<=3,'invalid intervention history');
  let last=s.offer.offered_ms,rev=s.opening_revision,windows=0,ownLoss=0,otherLoss=0,terminal=false,accepted=false,deadline=null;const facts=[];
  for(const e of s.history){
   ok(exact(e,actionKeys)&&Object.hasOwn(rows,e.row)&&Number.isSafeInteger(e.revision)&&e.revision>rev&&e.revision<=w.revision&&tick(e.start_ms)&&tick(e.end_ms)&&e.start_ms>=last&&e.end_ms-e.start_ms===ms&&e.end_ms<=w.now_ms&&!terminal&&Number.isSafeInteger(e.own_loss)&&e.own_loss>=0&&Number.isSafeInteger(e.subject_loss)&&e.subject_loss>=0&&typeof e.subject_incapacitated==='boolean','invalid intervention action evidence');
   const k=rows[e.row],fact={...sc,at_ms:e.end_ms,evidence_id:'INTERVENTION-'+e.revision};
   const emit=(kind,extra)=>facts.push({...fact,event_id:'INTERVENTION-'+kind.toUpperCase()+'-'+e.revision,kind,...extra});
   if(!accepted){
    ok(windows===0&&e.own_loss===0&&e.subject_loss===0&&!e.subject_incapacitated&&['accept','decline'].includes(k)&&e.end_ms<s.offer.accept_by_ms);
    if(k==='decline'){emit('close',{reason:'cancelled'});terminal=true;}
    else{accepted=true;deadline=e.end_ms+15000;ok(tick(deadline));emit('accept',{complete_by_ms:deadline});}
   }else{
    ok(e.end_ms<deadline&&windows<2&&['shield','warn','guard','withdraw'].includes(k));
    if(k==='withdraw'){ok(e.own_loss===0&&e.subject_loss===0&&!e.subject_incapacitated);emit('close',{reason:'cancelled'});terminal=true;}
    else{
     const h=hazards[windows++],limit=k==='guard'?h.other:k==='warn'?h.other-1:0;
     ok(e.own_loss===(k==='shield'?h.own:0)&&e.subject_loss<=limit&&(limit===0?e.subject_loss===0:e.subject_loss>0)&&(!e.subject_incapacitated||e.subject_loss>0));
     ownLoss+=e.own_loss;otherLoss+=e.subject_loss;
     if(windows===2||e.subject_incapacitated){emit('resolve',{outcome:otherLoss===0?'completed':'failed_actual'});terminal=true;}
    }
   }
   last=e.end_ms;rev=e.revision;
  }
  const quest=projectQuestLifecycle(s.offer,facts,w.now_ms);
  return {quest,windows,ownLoss,otherLoss,next:quest.status==='accepted'?hazards[windows]:null};
 }
 function choices(w,s,p){
  const a=state(w,s),present=proof(w,p),h=currentHealth(w),v=stats(w),list=[];
  const add=(row,label)=>list.push({row_id:row,choice_id:row+'-'+w.revision,label,duration_ms:ms});
  const deadline=a.quest.active_deadline_ms;
  if(deadline===null||w.now_ms>MAX_TICK-ms||w.now_ms+ms>=deadline)return list;
  if(a.quest.status==='available'){
   if(present&&h.own.health.current>0&&h.other.current_hp>0&&w.now_ms<=MAX_TICK-20000){add('INTERVENE_ACCEPT','Stay and help the worker');add('INTERVENE_DECLINE','Leave the situation alone');}
  }else if(a.quest.status==='accepted'){
   add('INTERVENE_WITHDRAW','Stop helping and withdraw');
   if(present&&h.own.health.current>0&&h.other.current_hp>0){
    add('INTERVENE_GUARD','Protect yourself from the impact');
    if(p.warning_reachable&&(starter||v.perception>=8))add('INTERVENE_WARN','Warn the worker and take cover');
    // Explicit review fixture only. A visible hazard and reachable warning need no trained perception.
    // Starter quick intervention is feasible at one; demanding second protection needs growth.
    const quick=a.next.id==='quick',fit=quick?v.agility>=(starter?1:8)&&!h.own.limits.includes('sprint'):v.strength>=(starter?2:8)&&v.balance>=(starter?2:8)&&!h.own.limits.includes('grip');
    if(p.assistance_allowed&&fit&&h.own.health.current>a.next.own)add('INTERVENE_SHIELD',quick?'Interpose yourself against the first impact':'Brace yourself and shield the worker');
   }
  }
  return list;
 }
 function advance(w,s,input){
  ok(exact(input,['row_id','end_ms','evidence','eligible']),'invalid intervention action envelope');
  const {row_id,end_ms,evidence,eligible}=input;
  ok(Array.isArray(eligible)&&eligible.every(x=>exact(x,['actor_id','allowed'])&&typeof x.allowed==='boolean'),'invalid health eligibility evidence');
  ok(choices(w,s,evidence).some(c=>c.row_id===row_id)&&end_ms===w.now_ms+ms&&Array.isArray(eligible),'intervention action unavailable');
  const a=state(w,s),k=rows[row_id],n=copy(s),damage=[];
  const hit=(actor_id,hp_loss,injury_kind=null)=>{if(hp_loss>0)damage.push({event_id:'H1-'+(w.revision+1)+'-'+damage.length,actor_id,at_ms:end_ms,hp_loss,injury_kind});};
  if(k==='shield')hit('FIX-P',a.next.own,a.next.injury);
  if(k==='warn'||k==='guard')hit(subject,a.next.other-(k==='warn'?1:0));
  // Only actual staged H1 damage is recorded. No second health writer, no HP
  // gain during intervention, no invisible NPC movement or award.
  const result=health.advance(w,w.health,{end_ms,eligible:eligible.map(x=>['FIX-P',subject].includes(x.actor_id)?{...x,allowed:false}:x),damage});
  const loss=actor=>result.effects.filter(x=>x.actor_id===actor&&x.kind==='hp_damaged').reduce((sum,x)=>sum+x.amount,0);
  const e={row:row_id,revision:w.revision+1,start_ms:w.now_ms,end_ms,own_loss:loss('FIX-P'),subject_loss:loss(subject),subject_incapacitated:loss(subject)>0&&result.state.actors.find(x=>x.actor_id===subject).current_hp===0};
  n.history.push(e);const next={...w,revision:e.revision,now_ms:end_ms},resolved=state(next,n);
  return {state:n,health:result.state,end_ms,revision:e.revision,ownEffects:result.effects.filter(x=>x.actor_id==='FIX-P'),outcome:{action:row_id,status:resolved.quest.status,windows:resolved.windows,own_hp_lost:e.own_loss,subject_harmed:e.subject_loss>0,subject_incapacitated:e.subject_incapacitated}};
 }
 function project(w,s){
  const a=state(w,s);
  return local(w)?Object.freeze({status:a.quest.status,windows:a.windows,next_hazard:a.next?.id??null,deadline_ms:a.quest.active_deadline_ms,own_hp_lost:a.ownLoss,subject_harmed:a.otherLoss>0}):null;
 }
 return Object.freeze({open,choices,advance,project});
}
