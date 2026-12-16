// Authored, disposable, text-only encounter. H1 remains the sole Health authority.
// Caller supplies authenticated current world/consent/contact and recovery eligibility.
// The existing Clock CAS must commit both returned states and receipt once.
import {MAX_TICK} from './world_calendar.mjs';
import {controlledStrikeRequirement,projectNaturalBalance,natural15ActorValues} from './b2_training.mjs';
import {resolveNaturalPhysicalImpact} from './natural_durability_review.mjs';
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const exact=(x,keys)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const ok=(v,msg='invalid M3 encounter review input')=>{if(!v)throw Error(msg);};
const copy=x=>JSON.parse(JSON.stringify(x));
export const encounterRows=Object.freeze(['M3_ENTER','M3_EXCHANGE','M3_GUARD','M3_WITHDRAW']);
export const encounterVersion='m3-sparring-review-v1';
export const tacticalCounterRow='M3_TACTICAL_COUNTER';
export const tacticalCounterVersion='m3-tactical-counter-review-v1';
export const tacticalGripBraceRow='M3_TACTICAL_GRIP_BRACE';
export const tacticalGripBraceVersion='m3-tactical-grip-brace-review-v1';
export const gripBraceDefinitionVersion='m3-tactical-grip-brace-native-fixture-v1';
export const tacticalRows=Object.freeze(['M3_TACTICAL_ENTER','M3_TACTICAL_STRIKE','M3_TACTICAL_GUARD','M3_TACTICAL_WITHDRAW',tacticalCounterRow,tacticalGripBraceRow]);
export const tacticalVersion='m3-tactical-review-v1';
export const durabilityTacticalVersion='m3-tactical-durability-review-v1';
export const durabilityTacticalDefinitionVersion='m3-tactical-durability-fixture-v1';
export const durabilityNativeDefinitionVersion='m3-tactical-durability-native-fixture-v1';
export const isDurabilityTacticalDefinition=v=>[durabilityTacticalDefinitionVersion,durabilityNativeDefinitionVersion].includes(v);
export const isTacticalRow=row=>tacticalRows.includes(row);
export const allEncounterRows=Object.freeze([...encounterRows,...tacticalRows]);
export const isEncounterRow=row=>allEncounterRows.includes(row);
export const isEncounterWithdrawal=row=>row==='M3_WITHDRAW'||row==='M3_TACTICAL_WITHDRAW';
const historicalTacticalEpoch=e=>['M3-TACTICAL-A','M3-TACTICAL-B'].includes(e);
const reservedTacticalEpoch=e=>typeof e==='string'&&/^E-[a-f0-9]{32}$/.test(e);
export const nativeTacticalDefinitionVersion='m3-tactical-native-fixture-v1';
export const counterDefinitionVersion='m3-tactical-counter-native-fixture-v1';
// Structural receipt validation is not admission: gateway and pending binding
// authenticate the exact epoch. The old fixture retains its old epoch allowlist.
const tacticalScope=(r,expectedEpoch)=>r.world_id==='M1A-FIX'&&r.actor_id==='FIX-P'&&
 (historicalTacticalEpoch(r.epoch_id)||reservedTacticalEpoch(r.epoch_id))&&
 (expectedEpoch===undefined||r.epoch_id===expectedEpoch);
const threatLoss=Object.freeze({light:1,heavy:3,opening:0});
export const tacticalCue=Object.freeze({light:'Your partner raises a hand for a quick strike.',heavy:'Your partner sets their feet for a stronger strike.',opening:'Your partner lowers their guard during recovery.'});
const physical=t=>t==='light'||t==='heavy';
export function validTacticalEffect(e){
 if(!exact(e,['kind','action','threat','next_threat','exchange_count','ending','own_hp_lost','own_injury_added','landed_strike',...(e?.action===tacticalGripBraceRow?['mastery_delta','unlocked']:[])])||e.kind!=='m3_tactical'||!isTacticalRow(e.action)||!nat(e.exchange_count)||e.exchange_count>3||typeof e.own_injury_added!=='boolean'||typeof e.landed_strike!=='boolean')return false;
 const n=e.exchange_count;
 if(e.action==='M3_TACTICAL_ENTER')return n===0&&e.threat===null&&physical(e.next_threat)&&e.ending===null&&e.own_hp_lost===0&&!e.own_injury_added&&!e.landed_strike;
 if(e.action==='M3_TACTICAL_WITHDRAW')return n<3&&(n===2?e.threat==='opening':physical(e.threat))&&e.next_threat===null&&e.ending==='withdrawn'&&e.own_hp_lost===0&&!e.own_injury_added&&!e.landed_strike;
 if(n<1||(n===3?e.threat!=='opening'||e.next_threat!==null||e.ending!=='completed':!physical(e.threat)||e.ending!==null||(n===1?e.next_threat!==(e.threat==='light'?'heavy':'light'):e.next_threat!=='opening')))return false;
 if(e.action===tacticalGripBraceRow)return n===2&&e.threat==='heavy'&&e.landed_strike&&e.own_hp_lost===1&&!e.own_injury_added&&nat(e.mastery_delta)&&e.mastery_delta<=20000&&Array.isArray(e.unlocked)&&new Set(e.unlocked).size===e.unlocked.length&&e.unlocked.every(x=>['AB-00001-N02','AB-00001-N03'].includes(x))&&(!e.unlocked.length||e.mastery_delta>0);
 if(e.action===tacticalCounterRow)return n===1&&e.threat==='light'&&e.landed_strike&&e.own_hp_lost===0&&!e.own_injury_added;
 const strike=e.action==='M3_TACTICAL_STRIKE';
 return e.landed_strike===strike&&e.own_hp_lost===(strike?threatLoss[e.threat]:0)&&e.own_injury_added===(strike&&e.threat==='heavy');
}
// New receipt shape; historical validator remains strict and unchanged.
export function validDurabilityTacticalEffect(e){
 if(e?.action!=='M3_TACTICAL_STRIKE'||!nat(e.own_durability)||e.own_durability<1||e.own_durability>20||!Object.hasOwn(threatLoss,e.threat))return false;
 const {own_durability,...historic}=e,raw=threatLoss[e.threat];
 const actual=raw===0?0:resolveNaturalPhysicalImpact(raw,own_durability).hp_loss;
 return e.own_hp_lost===actual&&validTacticalEffect({...historic,own_hp_lost:raw});
}
export function validTacticalReceipt(r,expectedEpoch){
 if(r?.content_version===durabilityTacticalVersion){
  if(r.source_row_id!=='M3_TACTICAL_STRIKE'||!Array.isArray(r.own_effects)||r.own_effects.length!==1||!validDurabilityTacticalEffect(r.own_effects[0]))return false;
  const {own_durability,...historic}=r.own_effects[0];
  return validTacticalReceipt({...r,content_version:tacticalVersion,own_effects:[{...historic,own_hp_lost:threatLoss[historic.threat]}]},expectedEpoch);
 }
 return !!r&&tacticalScope(r,expectedEpoch)&&isTacticalRow(r.source_row_id)&&r.content_version===(r.source_row_id===tacticalGripBraceRow?tacticalGripBraceVersion:r.source_row_id===tacticalCounterRow?tacticalCounterVersion:tacticalVersion)&&(![tacticalCounterRow,tacticalGripBraceRow].includes(r.source_row_id)||reservedTacticalEpoch(r.epoch_id))&&r.outcome==='completed'&&nat(r.start_ms)&&nat(r.end_ms)&&r.end_ms-r.start_ms===5000&&Array.isArray(r.own_effects)&&r.own_effects.length===1&&validTacticalEffect(r.own_effects[0])&&r.own_effects[0].action===r.source_row_id&&r.activity_view===null&&r.visible_counterparty_response===null&&Array.isArray(r.observed_facts)&&r.observed_facts.length===0;
}
export function createM3EncounterReview(definition,health,{expectedEpoch,gripBraceReview=null}={}){
 if(definition?.version==='m3-tactical-fixture-v1'||definition?.version===nativeTacticalDefinitionVersion||definition?.version===counterDefinitionVersion||definition?.version===gripBraceDefinitionVersion||isDurabilityTacticalDefinition(definition?.version))return createTacticalEncounterReview(definition,health,expectedEpoch,gripBraceReview);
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

// Explicit alternate ordinary practice fixture. Not native feature admission or general hostile AI.
// No second writer. Every interval uses the same existing H1 advance.
function createTacticalEncounterReview(definition,health,expectedEpoch,gripBraceReview){
 const durability=isDurabilityTacticalDefinition(definition.version);
 const stateVersion=durability?durabilityTacticalVersion:tacticalVersion;
 ok(!durability||typeof health?.advancePhysical==='function','Durability requires explicit H1 physical review');
 const brace=definition.version===gripBraceDefinitionVersion;
 const counter=brace||definition.version===counterDefinitionVersion;
 ok(!brace||(typeof gripBraceReview?.available==='function'&&typeof gripBraceReview?.stage==='function'),'brace requires actual mastery adapter');
 const native=counter||definition.version===nativeTacticalDefinitionVersion||definition.version===durabilityNativeDefinitionVersion;
 ok(native?reservedTacticalEpoch(expectedEpoch):expectedEpoch===undefined||historicalTacticalEpoch(expectedEpoch),'invalid tactical epoch admission');
 ok(exact(definition,['version','status','location_id','partner_id','duration_ms','threats','authority',...(counter?['counter_min_agility']:[]),...(brace?['brace_contact']:[])])&&definition.status==='review_only'&&definition.location_id==='LOC-0003'&&definition.partner_id==='FIX-W'&&definition.duration_ms===5000&&typeof definition.authority==='string'&&Array.isArray(definition.threats)&&definition.threats.length===3&&physical(definition.threats[0])&&definition.threats[1]===(definition.threats[0]==='light'?'heavy':'light')&&definition.threats[2]==='opening','invalid tactical review definition');
 ok(health&&typeof health.advance==='function'&&typeof health.ownHealth==='function');
 const d=copy(definition);
 if(native)ok(d.authority==='synthetic consenting partner, authored native review-only sequence; no canonical balance or hostile NPC AI'&&d.threats.join(',')==='light,heavy,opening'&&(!counter||d.counter_min_agility===12)&&(!brace||d.brace_contact==='sustained conscious palm contact on solid lobby floor'),'unreviewed native tactical fixture');
 const worldOk=w=>w&&tacticalScope({...w,actor_id:w.player?.actor_id},expectedEpoch)&&(native?reservedTacticalEpoch(w.epoch_id):historicalTacticalEpoch(w.epoch_id))&&nat(w.revision)&&w.revision<Number.MAX_SAFE_INTEGER&&nat(w.now_ms)&&w.now_ms<=MAX_TICK&&Object.hasOwn(w.player,'transit')&&(id(w.player.location_id)||(w.player.location_id===null&&w.player.transit!==null));
 const open=w=>{ok(worldOk(w),'tactical review requires disposable scope');if(durability)ok(natural15ActorValues(w,'FIX-P',true),'Durability requires scoped natural 15 state');return {version:stateVersion,world_id:w.world_id,epoch_id:w.epoch_id,revision:w.revision,through_ms:w.now_ms,phase:'offered',exchanges:0,ending:null};};
 function validate(w,s,h,a){
  ok(worldOk(w)&&exact(s,['version','world_id','epoch_id','revision','through_ms','phase','exchanges','ending'])&&s.version===stateVersion&&s.world_id===w.world_id&&s.epoch_id===w.epoch_id&&s.revision===w.revision&&s.through_ms===w.now_ms&&nat(s.exchanges)&&s.exchanges<=3);
  ok((s.phase==='offered'&&s.exchanges===0&&s.ending===null)||(s.phase==='active'&&s.exchanges<3&&s.ending===null)||(s.phase==='ended'&&((s.ending==='completed'&&s.exchanges===3)||(s.ending==='withdrawn'&&s.exchanges<3))));
  const own=health.ownHealth(w,h),partner=h.actors.find(x=>x.actor_id==='FIX-W');ok(partner);
  ok(exact(a,['world_id','epoch_id','revision','actor_id','partner_id','location_id','present','consented','contact_available'])&&a.world_id===w.world_id&&a.epoch_id===w.epoch_id&&a.revision===w.revision&&a.actor_id==='FIX-P'&&a.partner_id==='FIX-W'&&a.location_id==='LOC-0003'&&['present','consented','contact_available'].every(k=>typeof a[k]==='boolean'));
  return {own,partner,local:w.player.transit===null&&w.player.location_id==='LOC-0003'&&a.present&&a.consented&&a.contact_available};
 }
 function choices(w,s,h,a){
  const {own,partner,local}=validate(w,s,h,a),list=[],add=(row,label)=>list.push({row_id:row,choice_id:row+'-'+w.revision,duration_ms:5000,label});
  if(s.phase==='ended'||w.now_ms>MAX_TICK-5000)return list;
  const t=d.threats[s.exchanges],canAct=local&&own.health_dependent_actions&&partner.current_hp>0;
  if(s.phase==='offered'){if(canAct&&partner.current_hp>1)add('M3_TACTICAL_ENTER','Accept a three-exchange practice bout');return list;}
  add('M3_TACTICAL_WITHDRAW','End the practice bout');
  if(canAct){
   const requirement=controlledStrikeRequirement(w,t);
   const guard=t==='opening'?'Keep your guard during the opening':t==='heavy'?'Guard against the stronger strike':'Guard against the quick strike';
   add('M3_TACTICAL_GUARD',guard+(requirement?' (controlled exchange requires '+requirement.attribute+' '+requirement.minimum+')':''));
   const raw=threatLoss[t],loss=durability&&raw>0?resolveNaturalPhysicalImpact(raw,natural15ActorValues(w,'FIX-P',true).durability).hp_loss:raw;
   if(!requirement&&own.health.current>loss&&partner.current_hp>1&&!own.limits.includes('grip'))add('M3_TACTICAL_STRIKE',t==='opening'?'Strike during the exposed opening':t==='heavy'?'Exchange a strike against the stronger attack':'Exchange a strike against the quick attack');
   // A distinct authored option, not a universal damage formula. The same
   // scoped natural state was authenticated by controlledStrikeRequirement.
   if(counter&&t==='light'&&s.exchanges===0&&!requirement&&w.natural_balance?.policy.version>=4&&projectNaturalBalance(w.natural_balance).values.agility>=d.counter_min_agility&&own.health.current>0&&partner.current_hp>1&&!own.limits.includes('grip'))add(tacticalCounterRow,'Evade the quick strike and counter');
   if(brace&&t==='heavy'&&s.exchanges===1&&!requirement&&own.health.current>1&&partner.current_hp>1&&!own.limits.includes('grip')&&!own.limits.includes('sprint')&&!own.limits.includes('jump')&&gripBraceReview.available(w))add(tacticalGripBraceRow,'Use Grip Bias to brace and counter the heavy strike');}
  return list;
 }
 function advance(w,s,h,{row_id,end_ms,availability,eligible,command_id=null}){
  validate(w,s,h,availability);ok(typeof row_id==='string'&&nat(end_ms)&&end_ms>w.now_ms&&end_ms<=MAX_TICK&&Array.isArray(eligible));
  const n=copy(s),damage=[],t=s.phase==='active'?d.threats[s.exchanges]:null;
  let effect=null,masteryPatch=null;
  if(isEncounterRow(row_id)){
   ok(isTacticalRow(row_id)&&end_ms-w.now_ms===5000&&choices(w,s,h,availability).some(c=>c.row_id===row_id),'tactical choice no longer available');
   if(row_id==='M3_TACTICAL_ENTER')n.phase='active';
   else if(row_id==='M3_TACTICAL_WITHDRAW'){n.phase='ended';n.ending='withdrawn';}
   else {
    n.exchanges++;
    if(row_id==='M3_TACTICAL_STRIKE'||row_id===tacticalCounterRow||row_id===tacticalGripBraceRow){
     if(row_id===tacticalGripBraceRow){masteryPatch=gripBraceReview.stage(w,command_id,end_ms);damage.push({event_id:'H1-'+(w.revision+1)+'-'+damage.length,actor_id:'FIX-P',at_ms:end_ms,hp_loss:1,injury_kind:null});}
     if(row_id==='M3_TACTICAL_STRIKE'&&threatLoss[t]>0)damage.push({event_id:'H1-'+(w.revision+1)+'-'+damage.length,actor_id:'FIX-P',at_ms:end_ms,hp_loss:threatLoss[t],injury_kind:t==='heavy'?'fixture-leg-bruise':null});
     damage.push({event_id:'H1-'+(w.revision+1)+'-'+damage.length,actor_id:'FIX-W',at_ms:end_ms,hp_loss:1,injury_kind:null});
    }
    if(n.exchanges===3){n.phase='ended';n.ending='completed';}
   }
   effect={kind:'m3_tactical',action:row_id,threat:t,next_threat:n.phase==='active'?d.threats[n.exchanges]:null,exchange_count:n.exchanges,ending:n.ending,own_hp_lost:0,own_injury_added:false,landed_strike:false,...(masteryPatch?{mastery_delta:masteryPatch.mastery_delta,unlocked:masteryPatch.unlocked}:{})};
  }else ok(s.phase!=='active','finish or withdraw from encounter first');
  const coverage=eligible.map(x=>effect&&['FIX-P','FIX-W'].includes(x.actor_id)?{...x,allowed:false}:x);
  const result=durability?health.advancePhysical(w,h,{end_ms,eligible:coverage,damage:damage.map(({hp_loss,...e})=>({...e,raw_hp_loss:hp_loss}))}):health.advance(w,h,{end_ms,eligible:coverage,damage});
  n.revision++;n.through_ms=end_ms;
  const next={...w,revision:n.revision,now_ms:end_ms},ownEffects=result.effects.filter(x=>x.actor_id==='FIX-P');
  if(effect){effect.own_hp_lost=ownEffects.filter(x=>x.kind==='hp_damaged').reduce((sum,x)=>sum+x.amount,0);effect.own_injury_added=ownEffects.some(x=>x.kind==='injury_added');effect.landed_strike=result.effects.some(x=>x.kind==='hp_damaged'&&x.actor_id==='FIX-W');if(durability&&row_id==='M3_TACTICAL_STRIKE'){effect.own_durability=natural15ActorValues(w,'FIX-P',true).durability;ok(validDurabilityTacticalEffect(effect),'resolved durability effect mismatch');}else ok(validTacticalEffect(effect),'resolved tactical effect mismatch');}
  return {encounter:n,health:result.state,ownHealth:health.ownHealth(next,result.state),ownEffects,outcome:effect,...(masteryPatch?{masteryPatch}:{})};
 }
 return Object.freeze({open,choices,advance});
}
