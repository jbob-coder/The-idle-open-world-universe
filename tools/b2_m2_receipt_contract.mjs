// Shared exact row/version dispatch for the Clock review lineage, not authorization.
import {encounterRows,encounterVersion,isEncounterRow} from './m3_encounter_review.mjs';
export {encounterRows,encounterVersion,isEncounterRow};
export const fragmentRows=Object.freeze(['M2_INSPECT','M2_CLAIM','M2_ACTIVATE']);
export const drillRow='TRAIN_CONTACT_BIAS';
export const techniqueRows=Object.freeze(['TRAIN_RELEASE_BIAS','TRAIN_GRIP_BIAS_2']);
export const drillRows=Object.freeze([drillRow,...techniqueRows]);
export const isDrillRow=row=>drillRows.includes(row);
export const drillTechniques=Object.freeze({[drillRow]:'AB-00001-N01',TRAIN_RELEASE_BIAS:'AB-00001-N02',TRAIN_GRIP_BIAS_2:'AB-00001-N03'});
export const techniqueVersion='m2-contact-technique-review-v1';
// Separate Echo rows preserve all historical Contact Bias row/version meanings.
import {ECHO_ROWS} from './echo_census_review.mjs';
export const echoFragmentMap=Object.freeze({M2_ECHO_INSPECT:'M2_INSPECT',M2_ECHO_CLAIM:'M2_CLAIM',M2_ECHO_ACTIVATE:'M2_ACTIVATE'});
export const echoFragmentRows=Object.freeze(Object.keys(echoFragmentMap));
export const echoPracticeRows=Object.freeze(Object.keys(ECHO_ROWS));
export const echoAwakeningVersion='m2-echo-awakening-review-v1';
export const echoPracticeVersion='m2-echo-practice-review-v1';
export const isEchoRow=row=>echoFragmentRows.includes(row)||echoPracticeRows.includes(row);
export const m2Rows=Object.freeze([...fragmentRows,...drillRows,...echoFragmentRows,...echoPracticeRows]);
export const m2Duration=row=>isDrillRow(row)||echoPracticeRows.includes(row)?60000:fragmentRows.includes(row)||echoFragmentRows.includes(row)?5000:null;
export const clockContentVersion=row=>echoFragmentRows.includes(row)?echoAwakeningVersion:echoPracticeRows.includes(row)?echoPracticeVersion:isEncounterRow(row)?encounterVersion:row===drillRow?'m2-contact-drill-review-v1':techniqueRows.includes(row)?techniqueVersion:fragmentRows.includes(row)?'m2-awakening-review-v1':'m1a-demo-v1';

// Typed actor-visible Echo receipt boundary. Historical causality remains gateway replay.
const exact=(o,ks)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const fragment='ECHO-REVIEW-FRAGMENT';
export function validEchoScopedReceipt(r){
 if(!r||r.world_id!=='M1A-FIX'||r.epoch_id!=='ECHO-REVIEW'||r.actor_id!=='FIX-P'||!isEchoRow(r.source_row_id)||r.content_version!==clockContentVersion(r.source_row_id)||r.outcome!=='completed'||!nat(r.start_ms)||!nat(r.end_ms)||r.end_ms-r.start_ms!==m2Duration(r.source_row_id)||!Array.isArray(r.own_effects)||r.own_effects.length!==1||r.activity_view!==null||r.visible_counterparty_response!==null||!Array.isArray(r.observed_facts))return false;
 const row=r.source_row_id,e=r.own_effects[0];
 if(echoFragmentRows.includes(row)){
  const kind={M2_ECHO_INSPECT:'inspected',M2_ECHO_CLAIM:'claim',M2_ECHO_ACTIVATE:'awakened'}[row];
  if(!e||e.kind!==kind||e.fragment!==fragment)return false;
  if(kind==='awakened')return r.observed_facts.length===0&&exact(e,['kind','fragment','core','potential','basicUnderstanding'])&&e.core==='AB-00002'&&e.potential==='E'&&e.basicUnderstanding===true;
  if(!exact(e,['kind','fragment']))return false;
  if(kind==='claim')return r.observed_facts.length===0;
  return r.observed_facts.length===1&&r.observed_facts[0]?.certainty==='observed'&&r.observed_facts[0]?.as_of_ms===r.end_ms&&r.observed_facts[0]?.text==='Echo Census; potential rank E.';
 }
 if(r.observed_facts.length!==0||!exact(e,['kind','technique_id','qualifying_ms','mastery_delta','unlocked','measurements'])||e.kind!=='echo_drill_review'||e.technique_id!==ECHO_ROWS[row]||!nat(e.qualifying_ms)||!nat(e.mastery_delta)||e.mastery_delta>e.qualifying_ms*4||!Array.isArray(e.unlocked)||e.unlocked.length>2||new Set(e.unlocked).size!==e.unlocked.length||!e.unlocked.every(x=>['AB-00002-N02','AB-00002-N03'].includes(x))||!Array.isArray(e.measurements)||e.measurements.length!==6)return false;
 const maxReturns=row==='TRAIN_ECHO_SEPARATED'?2:1,uncertainty=row==='TRAIN_ECHO_NEAR_2'?150:300;
 let qualifying=0;
 for(let i=0;i<6;i++){
  const m=e.measurements[i],start=r.start_ms+i*10000;
  if(!exact(m,['slot','start_ms','end_ms','estimates','unresolved'])||m.slot!==i||m.start_ms!==start||m.end_ms!==start+5000||typeof m.unresolved!=='boolean'||!Array.isArray(m.estimates)||m.estimates.length>maxReturns)return false;
  let last=null;
  for(const x of m.estimates){
   if(!exact(x,['distanceMm','uncertaintyMm'])||!nat(x.distanceMm)||x.distanceMm>3000||x.uncertaintyMm!==uncertainty||(last!==null&&x.distanceMm-last<=uncertainty*2))return false;
   last=x.distanceMm;
  }
  if(m.estimates.length)qualifying+=5000;
 }
 return e.qualifying_ms===qualifying&&(qualifying!==0||e.unlocked.length===0);
}
