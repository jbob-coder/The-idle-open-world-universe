// Detached authored incident: existing Clock must authenticate and commit all effects.
import {projectQuestLifecycle} from './quest_lifecycle_reference.mjs';
import {projectNaturalBalance,validNaturalBalanceStatus} from './b2_training.mjs';
import {evaluateNaturalRequirement} from './natural_attributes_v10.mjs';
import {createContactBiasReview} from './contact_bias_review.mjs';
import {createPilotMasteryReview} from './pilot_mastery_review.mjs';
import {nextMasteryDaySlice} from '../docs/qa/m2_mastery_day_slice_review.mjs';
import {CALENDAR_VERSION,fromTick,toTick,MAX_TICK} from './world_calendar.mjs';
const copy=x=>JSON.parse(JSON.stringify(x)),ok=(x,m='invalid handcart review')=>{if(!x)throw Error(m);};
const exact=(x,k)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(x),tick=x=>Number.isSafeInteger(x)&&x>=0&&x<=MAX_TICK;
const version='RPG-handcart-review-v1',location='LOC-0006',technique='AB-00001-N01';
const rows=Object.freeze({
 INCIDENT_CLEAR:['Move the handcart out of the passage','help',false],
 INCIDENT_PIVOT_CLEAR:['Turn the handcart on its wheels instead of lifting it','help',false],
 INCIDENT_GRIP_CLEAR:['Use Grip Bias to move the handcart clear','help',true],
 INCIDENT_WEDGE:['Deliberately wedge the handcart across the passage','obstruct',false],
 INCIDENT_GRIP_WEDGE:['Use Grip Bias to wedge the handcart across the passage','obstruct',true],
 INCIDENT_DECLINE:['Do not intervene','decline',false]
});
export const handcartIncidentRows=Object.freeze(Object.keys(rows));
const restorationRow='CART_RELEASE_WEDGE';
export function createRpgHandcartReview({catalog,policy,health,review}){
 ok(review===version&&typeof health?.ownHealth==='function','explicit incident review required');
 const mastery=createPilotMasteryReview(policy),modifier=createContactBiasReview(catalog,policy);
 function scope(w){
  ok(w?.world_id==='M1A-FIX'&&id(w.epoch_id)&&w.epoch_id!=='E1'&&w.player?.actor_id==='FIX-P'&&Number.isSafeInteger(w.revision)&&w.revision>=0&&w.revision<Number.MAX_SAFE_INTEGER&&tick(w.now_ms),'incident scope');
  return {world_id:w.world_id,epoch_id:w.epoch_id,actor_id:w.player.actor_id,instance_id:'FIX-HANDCART-01'};
 }
 const local=w=>w.player.location_id===location&&w.player.transit===null;
 function stats(w){
  const n=w.natural_balance;ok([8,9,10].includes(n?.policy?.version)&&n.through_ms===w.now_ms,'current strength-capable stats required');
  const p=projectNaturalBalance(n);ok(validNaturalBalanceStatus(p,{...scope(w),actor_visible_revision:w.revision}),'foreign or stale attributes');return p.values;
 }
 function ability(w){
  const a=w.awakening;if(!a)return null;
  const ac=a.acquisition,own=ac?.actors?.[w.player.actor_id];ok(ac?.world===w.world_id&&ac.epoch===w.epoch_id&&ac.revision===w.revision&&own,'stale acquisition');
  if(own.core!=='AB-00001')return null;
  ok(tick(a.awakenedAtMs)&&Array.isArray(a.masteryHistory),'missing mastery history');
  const bounds={awakenedAtMs:a.awakenedAtMs,asOfMs:w.now_ms},p=mastery.replay(own.core,own.potential,a.masteryHistory,bounds);
  ok(p.core===a.progression?.core&&JSON.stringify(p.available)===JSON.stringify(a.progression.available)&&Object.keys(p.totals).length===Object.keys(a.progression.totals??{}).length&&Object.entries(p.totals).every(([k,v])=>a.progression.totals[k]===v),'mastery mismatch');
  return p.available.includes(technique)?{actor:{actorId:w.player.actor_id,coreId:own.core,rank:own.potential,awakenedAtMs:a.awakenedAtMs},history:a.masteryHistory,progress:p,bounds}:null;
 }
 // Host initializes once upon genuine local discovery.
 function open(w){
  const sc=scope(w);ok(local(w),'not locally discovered');
  return {version,offer:{...sc,definition_id:'FIX-HANDCART',offer_event_id:'HANDCART-OFFER',offered_ms:w.now_ms,accept_by_ms:null,prior_instance_id:null},facts:[],passage:'partly_obstructed',result:null};
 }
 function validate(w,s){
  const sc=scope(w);ok(exact(s,['version','offer','facts','passage','result',...(Object.hasOwn(s??{},'restoration')?['restoration']:[])])&&s.version===version&&Object.keys(sc).every(k=>s.offer?.[k]===sc[k])&&s.offer.definition_id==='FIX-HANDCART'&&s.offer.offer_event_id==='HANDCART-OFFER'&&s.offer.accept_by_ms===null&&s.offer.prior_instance_id===null&&Array.isArray(s.facts)&&s.facts.length<=2);
  const q=projectQuestLifecycle(s.offer,s.facts,w.now_ms);
  if(s.result===null)ok(q.status==='available'&&s.facts.length===0&&s.passage==='partly_obstructed'&&!Object.hasOwn(s,'restoration'));
  else{
   const z=s.result;ok(exact(z,['row','revision','at_ms','outcome'])&&Object.hasOwn(rows,z.row)&&Number.isSafeInteger(z.revision)&&z.revision>0&&z.revision<=w.revision&&z.at_ms===q.terminal_ms&&['completed','failed_actual','declined'].includes(z.outcome));
   const intent=rows[z.row][1],decline=z.outcome==='declined',done=z.outcome==='completed',evidence='HANDCART-'+z.revision;
   ok(decline===(intent==='decline')&&s.facts.every(f=>f.evidence_id===evidence&&f.at_ms===z.at_ms)&&
     (decline?(q.status==='closed'&&q.terminal_reason==='cancelled'&&s.facts.length===1&&s.facts[0].event_id==='CART-CLOSE-'+z.revision):
       (s.facts.length===2&&q.terminal_reason===z.outcome&&q.status===(done?'completed':'closed')&&s.facts[0].event_id==='CART-ACCEPT-'+z.revision&&s.facts[1].event_id==='CART-RESOLVE-'+z.revision)),'incident outcome inconsistent');
   const original=done?(intent==='help'?'clear':'fully_obstructed'):'partly_obstructed';
   if(Object.hasOwn(s,'restoration')){
    const x=s.restoration;
    ok(original==='fully_obstructed'&&exact(x,['revision','start_ms','end_ms','evidence_id'])&&Number.isSafeInteger(x.revision)&&x.revision>z.revision&&x.revision<=w.revision&&tick(x.start_ms)&&tick(x.end_ms)&&x.start_ms>=z.at_ms&&x.end_ms-x.start_ms===5000&&x.end_ms<=w.now_ms&&x.evidence_id==='HANDCART-RESTORE-'+x.revision&&s.passage==='partly_obstructed','invalid passage restoration');
   }else ok(s.passage===original,'incident passage mismatch');
  }
  return q;
 }
 function choices(w,s){
  const q=validate(w,s);if(!local(w)||w.now_ms>MAX_TICK-5000||(q.status!=='available'&&s.passage!=='fully_obstructed'))return [];
  const h=health.ownHealth(w,w.health),usable=h.health.current>0&&!h.limits.includes('grip');
  // Releasing an existing wedge only restores the original narrow passage.
  // No physical mastery, new success award or second incident is created.
  if(s.passage==='fully_obstructed'&&!Object.hasOwn(s,'restoration'))return h.health.current>0?[{row_id:restorationRow,choice_id:restorationRow+'-'+w.revision,label:'Release the wedge to reopen the passage',duration_ms:5000}]:[];
  if(q.status!=='available')return [];
  const v=usable?stats(w):null;const a=usable?ability(w):null;
  return handcartIncidentRows.filter(row=>row==='INCIDENT_DECLINE'||(usable&&(!rows[row][2]||a!==null)&&(row!=='INCIDENT_PIVOT_CLEAR'||(w.natural_balance.policy.version===10&&evaluateNaturalRequirement(v,{kind:'minimum',attribute_id:'creativity',minimum:5}))))).map(row=>({row_id:row,choice_id:row+'-'+w.revision,label:rows[row][0],duration_ms:5000}));
 }
 function advance(w,s,input){
  const sc=scope(w);ok(exact(input,['row_id','command_id','end_ms','contact'])&&id(input.command_id)&&input.end_ms===w.now_ms+5000&&choices(w,s).some(c=>c.row_id===input.row_id),'unavailable incident action');
  const n=copy(s),revision=w.revision+1,end=input.end_ms;
  if(input.row_id===restorationRow){
   ok(input.contact===null,'restoration cannot claim contact mastery');
   n.passage='partly_obstructed';n.restoration={revision,start_ms:w.now_ms,end_ms:end,evidence_id:'HANDCART-RESTORE-'+revision};
   validate({...w,revision,now_ms:end},n);
   return {state:n,masteryPatch:null,end_ms:end,revision,outcome:{intent:'restore',outcome:'restored',passage:n.passage},private_resolution:{traction_index:null}};
  }
  const [,intent,use]=rows[input.row_id];
  let outcome='declined',traction=null,masteryPatch=null;
  if(intent!=='decline'){
   const v=stats(w);let coefficient=500;
   if(use){
    const a=ability(w),c=input.contact;
    ok(a&&c?.contactId===input.command_id+'-C'&&c.surfaceId==='FIX-CART-HANDLE'&&c.directionId==='FIX-CART-D'&&c.startMs===w.now_ms&&c.endMs===end&&c.heldMs===5000&&c.baseCoefficientPermille===500&&c.areaMm2===1000,'invalid resolved contact');
    const m=modifier.reference(a.actor,technique,c,a.history);ok(m.patchMm2===1000);coefficient=m.coefficientPermille;
    const history=copy(a.history);let cursor=c.startMs,part=0;
    while(cursor!==null){const d=nextMasteryDaySlice({CALENDAR_VERSION,fromTick,toTick},cursor,c.endMs);history.push({id:input.command_id+':incident:'+part++,technique,dayStart:d.day_start_ms,start:d.start_ms,end:d.end_ms});cursor=d.next_start_ms;}
    const progression=mastery.replay(a.actor.coreId,a.actor.rank,history,{...a.bounds,asOfMs:end});
    masteryPatch={masteryHistory:history,progression,mastery_delta:progression.core-a.progress.core,unlocked:progression.available.filter(x=>!a.progress.available.includes(x))};
   }else ok(input.contact===null,'unrequested contact');
   // Provisional abstract traction index, not physics or production balance.
   traction=v.strength*coefficient;const requiredTraction=intent==='help'?5000:4000;
   const minimumStrength=Math.ceil(requiredTraction/coefficient);
   const passed=input.row_id==='INCIDENT_PIVOT_CLEAR'?w.natural_balance.policy.version===10&&evaluateNaturalRequirement(v,{kind:'minimum',attribute_id:'creativity',minimum:5}):w.natural_balance.policy.version===10?(minimumStrength<=20&&evaluateNaturalRequirement(v,{kind:'all',conditions:[{kind:'minimum',attribute_id:'balance',minimum:7},{kind:'minimum',attribute_id:'strength',minimum:minimumStrength}]})):v.balance>=7&&traction>=requiredTraction;
   if(input.row_id==='INCIDENT_PIVOT_CLEAR')traction=null; // Authored rolling alternative, not a physical strength or balance bonus.
   outcome=passed?'completed':'failed_actual';if(passed)n.passage=intent==='help'?'clear':'fully_obstructed';
  }else ok(input.contact===null);
  const fact={...sc,at_ms:end,evidence_id:'HANDCART-'+revision};
  n.facts=intent==='decline'?[{...fact,event_id:'CART-CLOSE-'+revision,kind:'close',reason:'cancelled'}]:[
   {...fact,event_id:'CART-ACCEPT-'+revision,kind:'accept',complete_by_ms:null},{...fact,event_id:'CART-RESOLVE-'+revision,kind:'resolve',outcome}
  ];n.result={row:input.row_id,revision,at_ms:end,outcome};
  validate({...w,revision,now_ms:end},n);
  return {state:n,masteryPatch,end_ms:end,revision,outcome:{intent,outcome,passage:n.passage},private_resolution:{traction_index:traction}};
 }
 function project(w,s){const q=validate(w,s);return local(w)?{passage:s.passage,status:q.status,outcome:s.result?.outcome??null}:null;}
 return Object.freeze({open,choices,advance,project});
}
