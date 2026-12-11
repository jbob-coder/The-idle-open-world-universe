// Authored, disposable, text-only encounter. H1 remains the sole Health authority.
// Caller supplies authenticated current world/consent/contact and recovery eligibility.
// The existing Clock CAS must commit both returned states and receipt once.
import {MAX_TICK} from './world_calendar.mjs';
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const exact=(x,keys)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const ok=(v,msg='invalid M3 encounter review input')=>{if(!v)throw Error(msg);};
const copy=x=>JSON.parse(JSON.stringify(x));
export const encounterRows=Object.freeze(['M3_ENTER','M3_EXCHANGE','M3_GUARD','M3_WITHDRAW']);
export const encounterVersion='m3-sparring-review-v1';
export const isEncounterRow=row=>encounterRows.includes(row);
export function createM3EncounterReview(definition,health){
 ok(exact(definition,['version','status','location_id','partner_id','duration_ms','max_exchanges','player_exchange_loss','partner_exchange_loss','player_injury_kind','authority'])&&definition.version==='m3-sparring-fixture-v1'&&definition.status==='review_only'&&definition.location_id==='LOC-0003'&&definition.partner_id==='FIX-W'&&definition.duration_ms===5000&&definition.max_exchanges===2&&definition.player_exchange_loss===2&&definition.partner_exchange_loss===1&&definition.player_injury_kind==='fixture-leg-bruise'&&typeof definition.authority==='string');
 ok(health&&typeof health.advance==='function'&&typeof health.ownHealth==='function');
 const d=copy(definition);
 const worldOk=w=>w&&id(w.world_id)&&id(w.epoch_id)&&nat(w.revision)&&w.revision<Number.MAX_SAFE_INTEGER&&nat(w.now_ms)&&w.now_ms<=MAX_TICK&&id(w.player?.actor_id)&&(id(w.player?.location_id)||(w.player?.location_id===null&&w.player?.transit!==null))&&Object.hasOwn(w.player,'transit')&&w.player.actor_id!==d.partner_id;
 const open=w=>{ok(worldOk(w));return {version:encounterVersion,world_id:w.world_id,epoch_id:w.epoch_id,revision:w.revision,through_ms:w.now_ms,phase:'offered',exchanges:0,ending:null};};
 function validate(w,s,h,availability){
  ok(worldOk(w)&&exact(s,['version','world_id','epoch_id','revision','through_ms','phase','exchanges','ending'])&&s.version===encounterVersion&&s.world_id===w.world_id&&s.epoch_id===w.epoch_id&&s.revision===w.revision&&s.through_ms===w.now_ms&&nat(s.exchanges)&&s.exchanges<=d.max_exchanges);
  ok((s.phase==='offered'&&s.exchanges===0&&s.ending===null)||(s.phase==='active'&&s.exchanges<d.max_exchanges&&s.ending===null)||(s.phase==='ended'&&((s.ending==='completed'&&s.exchanges===d.max_exchanges)||(s.ending==='withdrawn'&&s.exchanges<d.max_exchanges))));
  const own=health.ownHealth(w,h),partner=h.actors.find(a=>a.actor_id===d.partner_id);ok(partner,'missing initialized review partner');
  ok(exact(availability,['world_id','epoch_id','revision','actor_id','partner_id','location_id','present','consented','contact_available'])&&availability.world_id===w.world_id&&availability.epoch_id===w.epoch_id&&availability.revision===w.revision&&availability.actor_id===w.player.actor_id&&availability.partner_id===d.partner_id&&availability.location_id===d.location_id&&['present','consented','contact_available'].every(k=>typeof availability[k]==='boolean'));
  return {own,partner,local:w.player.transit===null&&w.player.location_id===d.location_id&&availability.present&&availability.consented&&availability.contact_available};
 }
 function choices(w,s,h,availability){
  const {own,partner,local}=validate(w,s,h,availability);
  if(w.now_ms>MAX_TICK-d.duration_ms||s.phase==='ended')return [];
  const list=[],add=(row,label)=>list.push({row_id:row,choice_id:row+'-'+w.revision,duration_ms:d.duration_ms,label});
  const canExchange=local&&own.health.current>d.player_exchange_loss&&partner.current_hp>d.partner_exchange_loss&&!own.limits.includes('grip');
  if(s.phase==='offered'){if(canExchange)add('M3_ENTER','Accept a short practice bout');return list;}
  // Withdrawal never depends on another actor's consent/contact remaining available.
  add('M3_WITHDRAW','End the practice bout');
  if(canExchange)add('M3_EXCHANGE','Exchange a controlled strike');
  if(local&&own.health_dependent_actions&&partner.current_hp>0)add('M3_GUARD','Defend and keep your distance');
  return list;
 }
 function advance(w,s,h,{row_id,end_ms,availability,eligible}){
  ok(typeof row_id==='string'&&nat(end_ms)&&end_ms>w.now_ms&&end_ms<=MAX_TICK);
  validate(w,s,h,availability);
  const n=copy(s),damage=[];
  let publicOutcome=null;
  if(isEncounterRow(row_id)){
   ok(end_ms-w.now_ms===d.duration_ms&&choices(w,s,h,availability).some(c=>c.row_id===row_id),'encounter choice no longer available');
   if(row_id==='M3_ENTER'){n.phase='active';publicOutcome='entered';}
   else if(row_id==='M3_WITHDRAW'){n.phase='ended';n.ending='withdrawn';publicOutcome='withdrawn';}
   else {
    n.exchanges++;
    if(row_id==='M3_EXCHANGE'){
     // Synthetic resolved contact only; no client-selected loss or injury.
     damage.push({event_id:'H1-'+(w.revision+1)+'-0',actor_id:w.player.actor_id,at_ms:end_ms,hp_loss:d.player_exchange_loss,injury_kind:d.player_injury_kind});
     damage.push({event_id:'H1-'+(w.revision+1)+'-1',actor_id:d.partner_id,at_ms:end_ms,hp_loss:d.partner_exchange_loss,injury_kind:null});
     publicOutcome='exchanged';
    }else publicOutcome='guarded';
    if(n.exchanges===d.max_exchanges){n.phase='ended';n.ending='completed';}
   }
  }else ok(s.phase!=='active','finish or withdraw from encounter first');
  // Never double-advance H1. Combat participants do not earn natural recovery
  // during the authored encounter actions; unrelated eligibility stays intact.
  ok(Array.isArray(eligible));
  const coverage=eligible.map(x=>isEncounterRow(row_id)&&[w.player.actor_id,d.partner_id].includes(x.actor_id)?{...x,allowed:false}:x);
  const result=health.advance(w,h,{end_ms,eligible:coverage,damage});
  n.revision++;n.through_ms=end_ms;
  const next={...w,revision:n.revision,now_ms:end_ms};
  const own=health.ownHealth(next,result.state);
  const ownEffects=result.effects.filter(x=>x.actor_id===w.player.actor_id);
  const outcome=publicOutcome===null?null:{kind:'m3_encounter',action:row_id,result:publicOutcome,exchange_count:n.exchanges,ending:n.ending,own_hp_lost:ownEffects.filter(x=>x.kind==='hp_damaged').reduce((sum,x)=>sum+x.amount,0),own_injury_added:ownEffects.some(x=>x.kind==='injury_added')};
  return {encounter:n,health:result.state,ownHealth:own,ownEffects,outcome};
 }
 return Object.freeze({open,choices,advance});
}
