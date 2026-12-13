import {isHandcartRow,handcartVersion,handcartRestorationRow,handcartRestorationVersion} from './rpg_handcart_receipt.mjs';
// Shared exact row/version dispatch for the Clock review lineage, not authorization.
import {tacticalGripBraceRow,tacticalGripBraceVersion,tacticalCounterRow,tacticalCounterVersion,encounterRows,encounterVersion,isEncounterRow,tacticalRows,tacticalVersion,isTacticalRow,allEncounterRows,validTacticalReceipt} from './m3_encounter_review.mjs';
export {tacticalGripBraceRow,tacticalGripBraceVersion,tacticalCounterRow,tacticalCounterVersion,encounterRows,encounterVersion,isEncounterRow,tacticalRows,tacticalVersion,isTacticalRow,allEncounterRows,validTacticalReceipt};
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
import {STRENGTH_PRACTICE_ROW,STRENGTH_PRACTICE_VERSION} from './b2_training.mjs';
export const clockContentVersion=row=>row===handcartRestorationRow?handcartRestorationVersion:isHandcartRow(row)?handcartVersion:row===STRENGTH_PRACTICE_ROW?STRENGTH_PRACTICE_VERSION:row===workRoleRow?workRoleVersion:row===tacticalGripBraceRow?tacticalGripBraceVersion:row===tacticalCounterRow?tacticalCounterVersion:isTacticalRow(row)?tacticalVersion:isEncounterRow(row)?encounterVersion:row===drillBlockRow?drillBlockVersion:row===drillRow?'m2-contact-drill-review-v1':techniqueRows.includes(row)?techniqueVersion:fragmentRows.includes(row)?'m2-awakening-review-v1':'m1a-demo-v1';
