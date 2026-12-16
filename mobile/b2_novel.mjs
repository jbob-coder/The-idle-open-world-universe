import {empathyResponseVersion,validEmpathyResponseReceipt} from '../tools/natural15_empathy_response_receipt.mjs';
import {empathyObservationVersion,validEmpathyObservationReceipt} from '../tools/natural15_empathy_observation.mjs';
import {EMPLOYMENT_EXIT_VERSION,validEmploymentExitReceipt} from '../tools/b2_employment_exit.mjs';
import {clinicTreatmentVersion,clinicTreatmentNarration} from '../tools/b2_m2_receipt_contract.mjs';
import {craftVersion,craftAnalysisVersion,craftSearchVersion,craftAccessibleVersion,isCraftVersion,validCraftReceipt,craftNarration} from '../tools/natural15_craft_fixture.mjs';
import {handcartVersion,handcartRestorationVersion,handcartCreativityVersion,validHandcartReceipt} from '../tools/rpg_handcart_receipt.mjs';
// Bundled B2 prose v1. Presentation only, after scoped receipt validation.
// Descriptions from docs/WORLD.md, no invented NPC observations or runtime AI.
import {AGILITY_PRACTICE_VERSION,validAgilityPracticeReceipt,validTrainingReceipt,isBalancePractice,STRENGTH_PRACTICE_VERSION,validStrengthPracticeReceipt} from '../tools/b2_training.mjs';
import {validMinuteWaitReceipt,validHomeRestReceipt} from '../tools/b2_wait.mjs';
import {isB2Message,b2MessageText} from '../tools/b2_whisper.mjs';
export const PROSE_VERSION='b2-novel-v1';
export const OPENING='You are in Apartment B2. The apartment has a bedroom, a bathroom, a kitchen and a living area. Beyond the apartment is the shared upper-floor landing.';
const arrivals=Object.freeze({
 'Apartment B2':'You reach Apartment B2.',
 'Upper-floor landing':'You reach the upper-floor landing, a shared corridor with access to the stairs.',
 'Building lobby':'You reach the building lobby, the shared entrance hall on the ground floor.'
});
const progress=Object.freeze([
 'You make your way a little farther along the route. You have not reached your destination yet.',
 'You move farther along the way, but there is still some distance left to cover.',
 'You continue along the route. Your destination is still ahead.'
]);
const waits=Object.freeze([
 'You remain where you are for a moment.',
 'You let a little time pass without moving from your present location.',
 'You wait a little longer, staying where you are.'
 ]);
// Receipt-version mapping is immutable for the existing B2 fixture.
// Only validated actor-visible facts are supplied; never consult private state.
import {charismaRoleVersion,validCharismaRoleReceipt,drillTechniques,isDrillRow,clockContentVersion,drillBlockRow,drillBlockVersion,tacticalGripBraceRow,tacticalGripBraceVersion,tacticalCounterRow,tacticalCounterVersion,tacticalVersion,validTacticalReceipt} from '../tools/b2_m2_receipt_contract.mjs';
import {tacticalCue,durabilityTacticalVersion} from '../tools/m3_encounter_review.mjs';
const versions=Object.freeze({[empathyResponseVersion]:'b2-natural15-empathy-response-prose-v1',[empathyObservationVersion]:'b2-natural15-empathy-observation-v1',[craftVersion]:'b2-natural15-craft-prose-v1',[craftAnalysisVersion]:'b2-natural15-analysis-prose-v1',[craftSearchVersion]:'b2-natural15-search-prose-v1',[craftAccessibleVersion]:'b2-natural15-accessible-craft-prose-v1',[EMPLOYMENT_EXIT_VERSION]:'b2-employment-exit-review-v1',[clinicTreatmentVersion]:'b2-clinic-treatment-prose-v1',[handcartVersion]:'b2-handcart-review-v1',[handcartRestorationVersion]:'b2-handcart-restoration-v1',[handcartCreativityVersion]:'b2-handcart-creativity-prose-v1',[AGILITY_PRACTICE_VERSION]:'b2-agility-practice-review-v1',[STRENGTH_PRACTICE_VERSION]:'b2-strength-practice-review-v1','m1a-demo-v1':PROSE_VERSION,'m2-awakening-review-v1':'b2-m2-awakening-review-v1','m2-contact-drill-review-v1':'b2-m2-contact-drill-review-v1',[drillBlockVersion]:'b2-grip-block-review-v1','m2-contact-technique-review-v1':'b2-m2-contact-technique-review-v1','m3-sparring-review-v1':'b2-m3-sparring-review-v1','m1a-work-role-review-v1':'b2-work-role-review-v1',[charismaRoleVersion]:'b2-natural15-charisma-prose-v1',[tacticalVersion]:'b2-m3-tactical-review-v1',[durabilityTacticalVersion]:'b2-m3-tactical-durability-review-v1',[tacticalCounterVersion]:'b2-m3-tactical-counter-review-v1',[tacticalGripBraceVersion]:'b2-m3-grip-brace-review-v1'});
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const safeText=(x,max=1024)=>typeof x==='string'&&x.length>0&&x.length<=max&&!/[\u0000-\u001f\u007f]/.test(x);
const positive=x=>Number.isSafeInteger(x)&&x>0;
const time=x=>Number.isSafeInteger(x)&&x>=0;
const exact=(x,required,optional=[])=>x&&typeof x==='object'&&!Array.isArray(x)&&required.every(k=>Object.hasOwn(x,k))&&Object.keys(x).every(k=>required.includes(k)||optional.includes(k));
function baseVariant(r){
 const rev=r.resulting_public_head?.actor_visible_revision;
 if(!positive(rev)||!Array.isArray(r.own_effects))return null;
 const slot=(rev-1)%3;
 const eco=r.own_effects.length===1?r.own_effects[0]:null;
 if(isCraftVersion(r.content_version))return validCraftReceipt(r)?{id:'craft.'+r.source_row_id,text:craftNarration(r)}:null;
 if(r.content_version===EMPLOYMENT_EXIT_VERSION)return validEmploymentExitReceipt(r)?{id:'employment.resign.v1',text:'You resign from the maintenance job.'+(eco.payable_minor>0?' You are still owed '+(eco.payable_minor/100).toFixed(2)+' CR.':'')}:null;
 if(r.content_version===clinicTreatmentVersion){const text=clinicTreatmentNarration(r);return text?{id:'clinic.treatment.v1',text}:null;}
 if(r.content_version===handcartCreativityVersion)return validHandcartReceipt(r)?{id:'handcart.pivot.clear.v1',text:'Instead of lifting the handcart, you turn it on its wheels and guide it alongside the wall. The passage is clear.'}:null;
 if(r.content_version===handcartRestorationVersion)return validHandcartReceipt(r)?{id:'handcart.restore.v1',text:'You release the wedge. The handcart still narrows the passage, but you can reach the clinic again.'}:null;
 if(r.content_version===handcartVersion){if(!validHandcartReceipt(r))return null;const use=eco.action.includes('_GRIP_');let text=eco.result==='declined'?'You leave the handcart where it stands.':eco.result==='failed_actual'?'You try to shift the handcart, but it stays in place.':eco.passage==='clear'?'You move the handcart aside, leaving the passage clear.':'You wedge the handcart across the passage. The way to the clinic is blocked.';if(use)text+=' You use Grip Bias during the attempt.';if(eco.unlocked.length)text+=' Your practice reveals a new technique.';return {id:'handcart.'+eco.action+'.'+eco.result,text};}
 if(r.content_version===STRENGTH_PRACTICE_VERSION)return validStrengthPracticeReceipt(r)?{id:'practice.strength.v1',text:'You spend a minute on controlled strength exercises, using your own body for resistance.'}:null;
 if(r.content_version===AGILITY_PRACTICE_VERSION)return validAgilityPracticeReceipt(r)?{id:'practice.agility.v1',text:'You practise quick steps and changes of direction for a minute.'}:null;
 if(r.content_version===charismaRoleVersion)return validCharismaRoleReceipt(r)?{id:'charisma-role.'+r.outcome,text:'You ask about the person’s work in the building.'}:null;
 if(r.content_version==='m1a-work-role-review-v1'){
  if(r.source_row_id!=='ASK_WORK_ROLE'||r.own_effects.length!==0||!['completed','refused','failed_actual'].includes(r.outcome))return null;
  return {id:'work-role.'+r.outcome,text:'You ask about the person’s work in the building.'};
 }
 if(r.content_version===tacticalVersion||r.content_version===durabilityTacticalVersion||r.content_version===tacticalCounterVersion||r.content_version===tacticalGripBraceVersion){
  if(!validTacticalReceipt(r))return null;
  const row=r.source_row_id;
  let text=row===tacticalGripBraceRow?'You plant a hand on the floor and use Grip Bias to brace against the heavy strike. You land a controlled counter.':row===tacticalCounterRow?'You evade the quick strike and land a controlled counter.':row==='M3_TACTICAL_ENTER'?'You agree to a three-exchange practice bout.':row==='M3_TACTICAL_WITHDRAW'?'You end the practice bout.':row==='M3_TACTICAL_GUARD'?'You keep your guard and do not strike.':eco.threat==='opening'?'You strike during the exposed opening.':eco.threat==='heavy'?'You exchange a strike against the stronger attack.':'You exchange a quick strike.';
  if(row===tacticalGripBraceRow&&eco.unlocked.length)text+=' The experience reveals a new technique.';
  if(eco.own_hp_lost>0)text+=' You lose '+eco.own_hp_lost+' HP.';
  if(eco.own_injury_added)text+=' The impact leaves you with a minor leg injury.';
  if(eco.ending==='completed')text+=' The bout ends.';
  if(eco.next_threat!==null)text+=' '+tacticalCue[eco.next_threat];
  return {id:'M3-TACTICAL-'+row.slice(12)+'-01',text};
 }
 if(r.content_version==='m3-sparring-review-v1'){
  if(!eco||eco.kind!=='m3_encounter'||eco.action!==r.source_row_id||r.outcome!=='completed'||r.end_ms-r.start_ms!==5000)return null;
  const entries={M3_ENTER:['entered','You agree to a short practice bout.'],M3_EXCHANGE:['exchanged','You exchange a controlled strike. The impact leaves you with a minor leg injury.'],M3_GUARD:['guarded','You defend and keep your distance.'],M3_WITHDRAW:['withdrawn','You end the practice bout.']};
  const e=entries[r.source_row_id];if(!e||e[0]!==eco.result||(r.source_row_id==='M3_EXCHANGE'?(eco.own_hp_lost!==2||eco.own_injury_added!==true):(eco.own_hp_lost!==0||eco.own_injury_added!==false)))return null;
  return {id:'M3-'+r.source_row_id.slice(3)+'-01',text:e[1]+(eco.ending==='completed'?' The bout ends.':'')};
 }
 if(r.content_version==='m2-contact-technique-review-v1'){
  const row=r.source_row_id,release=row==='TRAIN_RELEASE_BIAS',upgrade=row==='TRAIN_GRIP_BIAS_2';
  if((!release&&!upgrade)||!isDrillRow(row)||r.content_version!==clockContentVersion(row)||r.outcome!=='completed'||eco?.kind!=='contact_drill'||eco.technique_id!==drillTechniques[row]||eco.qualifying_ms!==30000||!time(eco.mastery_delta)||eco.mastery_delta>120000||eco.coefficient_permille!==(release?300:700)||eco.patch_mm2!==(release?1000:2000)||!Array.isArray(eco.unlocked)||eco.unlocked.some(x=>x!=='AB-00001-N03'))return null;
  return {id:release?'M2-RELEASE-DRILL-01':'M2-GRIP-2-DRILL-01',text:(release?'You practise Release Bias, reducing traction during six controlled holds.':'You practise Grip Bias level 2, extending the controlled contact patch during six holds.')+' Thirty seconds qualify as ability practice. '+(eco.mastery_delta>0?'Your mastery advances.':'No additional mastery is earned.')+(eco.unlocked.length?' New technique available: Grip Bias level 2.':'')};
 }
 if(r.content_version===drillBlockVersion){
  if(r.source_row_id!==drillBlockRow||r.outcome!=='completed'||r.end_ms-r.start_ms!==300000||eco?.kind!=='contact_drill'||eco.qualifying_ms!==150000||!time(eco.mastery_delta)||eco.mastery_delta>600000||eco.coefficient_permille!==700||eco.patch_mm2!==1000||!Array.isArray(eco.unlocked)||eco.unlocked.some(x=>!['AB-00001-N02','AB-00001-N03'].includes(x)))return null;
  const names={'AB-00001-N02':'Release Bias','AB-00001-N03':'Grip Bias level 2'};
  return {id:'M2-GRIP-BLOCK-01',text:'You practise Grip Bias for five minutes, alternating controlled holds with short breaks. '+(eco.mastery_delta>0?'Your mastery advances.':'You earn no additional mastery.')+(eco.unlocked.length?' New technique available: '+eco.unlocked.map(x=>names[x]).join(', ')+'.':'')};
 }
 if(r.content_version==='m2-contact-drill-review-v1'){
  if(r.source_row_id!=='TRAIN_CONTACT_BIAS'||r.outcome!=='completed'||eco?.kind!=='contact_drill'||eco.qualifying_ms!==30000||!time(eco.mastery_delta)||!Array.isArray(eco.unlocked)||eco.unlocked.some(x=>!['AB-00001-N02','AB-00001-N03'].includes(x)))return null;
  const names={'AB-00001-N02':'Release Bias','AB-00001-N03':'Grip Bias level 2'};
  return {id:'M2-CONTACT-DRILL-01',text:'You practise Grip Bias through six controlled contact holds. Thirty seconds qualify as ability practice. '+(eco.mastery_delta>0?'Your mastery advances.':'No additional mastery is earned.')+(eco.unlocked.length?' New technique available: '+eco.unlocked.map(x=>names[x]).join(', ')+'.':'')};
 }
 if(r.content_version==='m2-awakening-review-v1'){
  if(r.outcome!=='completed'||!eco||eco.fragment!=='M2-REVIEW-FRAGMENT-01')return null;
  if(r.source_row_id==='M2_INSPECT'&&eco.kind==='inspected')return {id:'M2-METEORITE-INSPECT-01',text:'You examine the dark stone. Examining it has not awakened an ability.'};
  if(r.source_row_id==='M2_CLAIM'&&eco.kind==='claim')return {id:'M2-METEORITE-CLAIM-01',text:'You pick up the dark stone. Holding it has not awakened an ability.'};
  if(r.source_row_id==='M2_ACTIVATE'&&eco.kind==='awakened'&&eco.core==='AB-00001'&&eco.potential==='E'&&eco.basicUnderstanding===true)return {id:'M2-METEORITE-ACTIVATE-01',text:'You deliberately activate the fragment. Contact Bias is now your ability, with E-rank potential and a basic understanding of altering traction along a direction while maintaining contact with a solid surface. The fragment remains in your possession, but its power is spent.'};
  return null;
 }
 if(r.outcome==='completed'&&eco){
  if(r.source_row_id==='APPLY_JOB'&&eco.kind==='job_offer'&&positive(eco.rate_minor_per_hour))return {id:'economy.offer.v1',text:'You apply for the maintenance job. The representative offers the position at '+eco.rate_minor_per_hour/100+' CR per hour.'};
  if(r.source_row_id==='ACCEPT_JOB'&&eco.kind==='job_accepted')return {id:'economy.accept.v1',text:'You accept the maintenance position.'};
  if(r.source_row_id==='WORK_SHIFT'&&eco.kind==='work_wage'&&[eco.earned_minor,eco.paid_minor,eco.payable_minor].every(time))return {id:'economy.work.v1',text:'You complete a minute of maintenance work. Paid: '+(eco.paid_minor/100).toFixed(2)+' CR. Outstanding wages: '+(eco.payable_minor/100).toFixed(2)+' CR.'};
  if(r.source_row_id==='BUY_SUPPLY'&&eco.kind==='purchase'&&positive(eco.quantity)&&time(eco.clean_spent_minor)&&time(eco.dirty_spent_minor))return {id:'economy.purchase.v1',text:'You buy a supply item for '+((eco.clean_spent_minor+eco.dirty_spent_minor)/100).toFixed(2)+' CR.'};
 }
 if(validTrainingReceipt(r))return isBalancePractice(r.source_row_id)?{id:'practice.balance.v1',text:'You spend a minute practising balance in the apartment, shifting your weight slowly and concentrating on steady movement. Your practice is recorded.'}:{id:'practice.control.v1',text:'You work through a sequence of controlled weight shifts, moving deliberately and pausing between positions. Your controlled practice is recorded.'};
 if(isB2Message(r.source_row_id)&&r.outcome==='completed'&&r.own_effects.length===0)return {id:'message.'+r.source_row_id,text:'You send Mara a message: '+b2MessageText(r.source_row_id)+' No delivery or reply has been recorded.'};
 if(r.source_row_id==='ASK_CONTACT'&&['completed','refused','failed_actual'].includes(r.outcome)&&r.own_effects.length===0)return {id:'contact.'+r.outcome,text:'You ask whether you can exchange contact information.'};
 if(r.source_row_id==='END_CONTACT'&&r.outcome==='completed'&&r.own_effects.length===0)return {id:'contact.withdraw',text:'You withdraw your contact permission. You can no longer use the contact.'};
 if(r.source_row_id==='ASK_NAME'&&['completed','refused','failed_actual'].includes(r.outcome)&&r.own_effects.length===0)return {id:'name.'+r.outcome,text:'You ask the person’s name.'};
 if(r.source_row_id==='TALK'&&['completed','refused','failed_actual'].includes(r.outcome)&&r.own_effects.length===0)return {id:'talk.'+r.outcome,text:r.outcome==='completed'?'You share a brief conversation with the person in the lobby.':'You ask whether the person has a moment to talk.'};
 if(['GREET','GREET_AGAIN'].includes(r.source_row_id)&&['completed','refused','failed_actual'].includes(r.outcome)&&r.own_effects.length===0)return {id:(r.source_row_id==='GREET_AGAIN'?'greet.again.':'greet.')+r.outcome,text:r.outcome==='failed_actual'?'You greet the person, but receive no reply.':r.source_row_id==='GREET_AGAIN'?'You greet the person again.':'You greet the person in the lobby.'};
 if(r.content_version===empathyResponseVersion)return validEmpathyResponseReceipt(r)?{id:'empathy.response.'+r.outcome,text:'You ask whether they would like a moment to themselves.'}:null;
 if(r.content_version===empathyObservationVersion)return validEmpathyObservationReceipt(r)?{id:'look.empathy.'+(r.observed_facts.length===2?'cue':'presence'),text:'You take a moment to look around the shared lobby.'}:null;
 if(r.source_row_id==='LOOK'&&r.outcome==='completed'&&r.own_effects.length===0)return {id:'look.lobby',text:'You take a moment to look around the shared lobby.'};
 if(validHomeRestReceipt(r))return {id:'rest.home.five.v1',text:'You spend five minutes resting in your apartment. You stay where you are as the time passes.'};
 if(validMinuteWaitReceipt(r))return {id:'wait.minute.v1',text:'You remain in the apartment for a full minute. The time passes while you stay where you are.'};
 if(r.source_row_id==='WAIT'&&r.outcome==='completed'&&r.own_effects.length===0)return {id:'wait.'+slot,text:waits[slot]};
 if(!['TRAVEL','RETURN','RESUME'].includes(r.source_row_id)||r.own_effects.length!==1)return null;
 const e=r.own_effects[0];
 if(exact(e,['kind','location_label'])&&e.kind==='arrival'&&r.outcome==='completed'&&safeText(e.location_label,128)){
  const labels={'Apartment B2':'b2','Upper-floor landing':'landing','Building lobby':'lobby'};
  return Object.hasOwn(arrivals,e.location_label)?{id:'arrival.'+labels[e.location_label],text:arrivals[e.location_label]}:{id:'arrival.named',text:'You arrive at '+e.location_label+'.'};
 }
 if(exact(e,['kind','traversed_mm','remaining_mm'])&&e.kind==='travel_progress'&&r.outcome==='interrupted'&&positive(e.traversed_mm)&&positive(e.remaining_mm))
  return {id:'progress.'+slot,text:progress[slot]};
 return null;
}
function scopedDetails(r){
 if(!Array.isArray(r.observed_facts)||r.observed_facts.length>256)return null;
 const lines=[],facts=[],seen=new Set();
 for(const f of r.observed_facts){
  if(!exact(f,['fact_id','source_id','as_of_ms'],['text','certainty'])||!id(f.fact_id)||!id(f.source_id)||
     !time(f.as_of_ms)||!time(r.end_ms)||f.as_of_ms>r.end_ms||seen.has(f.fact_id)||!safeText(f.text)||
     (f.certainty!==undefined&&!['observed','reported','unknown'].includes(f.certainty)))return null;
  seen.add(f.fact_id);
  const prefix=f.certainty==='observed'?'You observe: ':f.certainty==='reported'?'A report states: ':'You receive unverified information: ';
  lines.push(prefix+'“'+f.text+'”');
  facts.push(Object.freeze({fact_id:f.fact_id,source_id:f.source_id,certainty:f.certainty??'unknown'}));
 }
 const reply=r.visible_counterparty_response;
 if(reply!==null){
  if(!exact(reply,['source_id','text'])||!id(reply.source_id)||!safeText(reply.text))return null;
  lines.push('You hear the reply: “'+reply.text+'”');
 }
 return {lines,facts:Object.freeze(facts),replySource:reply?.source_id??null};
}
// Identity is rederived from committed receipt bytes, not a second save authority.
// Existing v1 movement/wait/arrival text remains byte-identical.
export function resolveNovelPassage(segment){
 const fallback=reason=>Object.freeze({text:segment.text,version:null,variant_id:null,reason});
 let r;try{r=JSON.parse(segment.receipt_bytes);}catch{return fallback('invalid_receipt');}
 if(!r||typeof r.content_version!=='string'||!Object.hasOwn(versions,r.content_version)||r.world_id!=='M1A-FIX'||r.actor_id!=='FIX-P')return fallback('unsupported_scope_or_version');
 const base=baseVariant(r);if(!base)return fallback('unsupported_effect');
 const details=scopedDetails(r);if(!details)return fallback('unsupported_observation');
 return Object.freeze({text:[base.text,...details.lines].join('\n\n'),version:versions[r.content_version],
   variant_id:base.id,facts:details.facts,reply_source_id:details.replySource,reason:null});
}
export function novelPassage(segment){return resolveNovelPassage(segment).text;}
