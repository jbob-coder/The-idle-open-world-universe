import {empathyResponseRow,empathyResponseVersion,validEmpathyResponseReceipt} from './natural15_empathy_response_receipt.mjs';
import {empathyObservationVersion,validEmpathyObservationReceipt} from './natural15_empathy_observation.mjs';
import {RESIGN_JOB_ROW,EMPLOYMENT_EXIT_VERSION} from './b2_employment_exit.mjs';
// Clinic review uses one distinct, fixed-duration receipt contract.
export const clinicTreatmentRow='CLINIC_TREAT_HP';
export const clinicTreatmentVersion='b2-clinic-treatment-review-v1';
export const clinicTreatmentMs=30000;
const clinicNat=n=>Number.isSafeInteger(n)&&n>=0;
export function validClinicTreatmentEffect(e){
 const keys=['kind','paid_minor','clean_spent_minor','dirty_spent_minor','hp_restored'];
 return !!e&&typeof e==='object'&&!Array.isArray(e)&&Object.keys(e).length===keys.length&&keys.every(k=>Object.hasOwn(e,k))&&e.kind==='clinic_treatment'&&keys.slice(1).every(k=>clinicNat(e[k]))&&e.paid_minor>0&&e.hp_restored>0&&BigInt(e.clean_spent_minor)+BigInt(e.dirty_spent_minor)===BigInt(e.paid_minor);
}
export function validClinicTreatmentReceipt(r){
 return !!r&&r.source_row_id===clinicTreatmentRow&&r.content_version===clinicTreatmentVersion&&r.epoch_id!=='E1'&&r.outcome==='completed'&&clinicNat(r.start_ms)&&clinicNat(r.end_ms)&&r.end_ms-r.start_ms===clinicTreatmentMs&&Array.isArray(r.own_effects)&&r.own_effects.length===1&&validClinicTreatmentEffect(r.own_effects[0])&&r.activity_view===null&&r.visible_counterparty_response===null&&Array.isArray(r.observed_facts)&&r.observed_facts.length===0;
}
export function clinicTreatmentNarration(r){
 if(!validClinicTreatmentReceipt(r))return null;
 const e=r.own_effects[0];
 return 'You receive treatment at the clinic. You pay '+(e.paid_minor/100).toFixed(2)+' CR and recover '+e.hp_restored+' HP.';
}
import {isHandcartRow,handcartReceiptVersion,validHandcartReceipt,handcartCreativityVersion} from './rpg_handcart_receipt.mjs';
// Shared exact row/version dispatch for the Clock review lineage, not authorization.
import {tacticalGripBraceRow,tacticalGripBraceVersion,tacticalCounterRow,tacticalCounterVersion,encounterRows,encounterVersion,isEncounterRow,tacticalRows,tacticalVersion,durabilityTacticalVersion,isTacticalRow,allEncounterRows,validTacticalReceipt} from './m3_encounter_review.mjs';
export {tacticalGripBraceRow,tacticalGripBraceVersion,tacticalCounterRow,tacticalCounterVersion,encounterRows,encounterVersion,isEncounterRow,tacticalRows,tacticalVersion,durabilityTacticalVersion,isTacticalRow,allEncounterRows,validTacticalReceipt};
export const fragmentRows=Object.freeze(['M2_INSPECT','M2_CLAIM','M2_ACTIVATE']);
export const drillRow='TRAIN_CONTACT_BIAS';
export const techniqueRows=Object.freeze(['TRAIN_RELEASE_BIAS','TRAIN_GRIP_BIAS_2']);
export const drillBlockRow='TRAIN_GRIP_BIAS_BLOCK';
export const drillBlockVersion='m2-grip-block-review-v1';
export const drillRows=Object.freeze([drillRow,...techniqueRows,drillBlockRow]);
export const isDrillRow=row=>drillRows.includes(row);
export const drillTechniques=Object.freeze({[drillRow]:'AB-00001-N01',[drillBlockRow]:'AB-00001-N01',TRAIN_RELEASE_BIAS:'AB-00001-N02',TRAIN_GRIP_BIAS_2:'AB-00001-N03'});
export const techniqueVersion='m2-contact-technique-review-v1';
export const m2Rows=Object.freeze([...fragmentRows,...drillRows]);
export const m2Duration=row=>row===drillBlockRow?300000:isDrillRow(row)?60000:fragmentRows.includes(row)?5000:null;
export const workRoleRow='ASK_WORK_ROLE';
export const workRoleVersion='m1a-work-role-review-v1';
import {MAX_TICK} from './world_calendar.mjs';
export const charismaRoleVersion='natural15-charisma-role-v1';
export function validCharismaRoleReceipt(r,epoch){const reply=r?.visible_counterparty_response;return !!r&&r.world_id==='M1A-FIX'&&r.actor_id==='FIX-P'&&typeof r.epoch_id==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(r.epoch_id)&&r.epoch_id!=='E1'&&(epoch===undefined||r.epoch_id===epoch)&&r.source_row_id===workRoleRow&&r.content_version===charismaRoleVersion&&Number.isSafeInteger(r.start_ms)&&r.start_ms>=0&&Number.isSafeInteger(r.end_ms)&&r.end_ms<=MAX_TICK&&r.end_ms-r.start_ms>=5000&&r.end_ms-r.start_ms<=9999&&Array.isArray(r.own_effects)&&r.own_effects.length===0&&Array.isArray(r.observed_facts)&&r.observed_facts.length===0&&r.activity_view===null&&(r.outcome==='completed'&&reply?.source_id==='LOBBY-PERSON'&&reply.text==='I do maintenance work in this building.'||r.outcome==='refused'&&reply?.source_id==='LOBBY-PERSON'&&reply.text==='I would rather not discuss my work right now.'||r.outcome==='failed_actual'&&reply===null);}
import {AGILITY_PRACTICE_ROW,AGILITY_PRACTICE_VERSION,STRENGTH_PRACTICE_ROW,STRENGTH_PRACTICE_VERSION} from './b2_training.mjs';
import {isCraftRow,isCraftVersion,craftReceiptVersion,validCraftReceipt} from './natural15_craft_fixture.mjs';
export const clockContentVersion=row=>row===empathyResponseRow?empathyResponseVersion:isCraftRow(row)?craftReceiptVersion(row):row===RESIGN_JOB_ROW?EMPLOYMENT_EXIT_VERSION:row===clinicTreatmentRow?clinicTreatmentVersion:isHandcartRow(row)?handcartReceiptVersion(row):row===AGILITY_PRACTICE_ROW?AGILITY_PRACTICE_VERSION:row===STRENGTH_PRACTICE_ROW?STRENGTH_PRACTICE_VERSION:row===workRoleRow?workRoleVersion:row===tacticalGripBraceRow?tacticalGripBraceVersion:row===tacticalCounterRow?tacticalCounterVersion:isTacticalRow(row)?tacticalVersion:isEncounterRow(row)?encounterVersion:row===drillBlockRow?drillBlockVersion:row===drillRow?'m2-contact-drill-review-v1':techniqueRows.includes(row)?techniqueVersion:fragmentRows.includes(row)?'m2-awakening-review-v1':'m1a-demo-v1';

// Read-only receipt consumers accept the explicit new strike version only with its strict validated effect. Writer admission still binds the pinned configuration.
export const validClockReceiptVersion=(r,expectedEpoch)=>!!r&&(r.source_row_id===empathyResponseRow||r.content_version===empathyResponseVersion?validEmpathyResponseReceipt(r,expectedEpoch):r.content_version===empathyObservationVersion?validEmpathyObservationReceipt(r,expectedEpoch):r.content_version===charismaRoleVersion?validCharismaRoleReceipt(r,expectedEpoch):(isCraftRow(r.source_row_id)||isCraftVersion(r.content_version))?validCraftReceipt(r,expectedEpoch):(r.source_row_id==='INCIDENT_PIVOT_CLEAR'||r.content_version===handcartCreativityVersion)?validHandcartReceipt(r,expectedEpoch):r.content_version===durabilityTacticalVersion?validTacticalReceipt(r,expectedEpoch):r.content_version===clockContentVersion(r.source_row_id));
