import {technicalCraftMode,perceptiveCraftMode,accessibleCraftMode} from '../tools/natural15_craft_fixture.mjs';
import {validB2ClinicConfig} from '../tools/b2_economy_review.mjs';
import {clinicTreatmentMs} from '../tools/b2_m2_receipt_contract.mjs';
import {gripBraceDefinitionVersion,durabilityNativeDefinitionVersion,isDurabilityTacticalDefinition} from '../tools/m3_encounter_review.mjs';
// Review-only admission options for the EXISTING Clock gateway; no save or writer authority.
// The trusted composition supplies a reviewed adapter and policy, never the UI or a saved record.
import {validNaturalBalancePolicy} from '../tools/b2_training.mjs';
import {validMaintenanceQualificationReview} from '../tools/b2_economy_review.mjs';
const check=(v,m)=>{if(!v)throw Error(m);};
const exact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const freezeJson=v=>{if(v&&typeof v==='object'){for(const x of Object.values(v))freezeJson(x);Object.freeze(v);}return v;};
const copy=v=>freezeJson(JSON.parse(JSON.stringify(v)));
const keys=['economyReview','awakeningReview','healthReview','encounterReview'];
export function normalizeClockFeatureReview(config=null){
 if(config===null)return null;
 // Preserve the original exact four-key contract. The fifth key is an explicit
 // reviewed opt-in, not inferred from persisted state or a UI preference.
 const reapply=config!==null&&Object.hasOwn(config,'employmentReapplicationReview');
 const exit=Object.hasOwn(config,'employmentExitReview');
 const funded=config!==null&&Object.hasOwn(config,'openingFinanceReview');
 const balance=config!==null&&Object.hasOwn(config,'naturalBalanceReview');
 const maintenance=Object.hasOwn(config,'maintenanceQualificationReview');
 const clinic=Object.hasOwn(config,'clinicApproachReview');
 const batching=Object.hasOwn(config,'clinicBatchedWalkingReview');
 const handcart=Object.hasOwn(config,'handcartReview');
 const treatment=Object.hasOwn(config,'clinicTreatmentReview');
 const craft=Object.hasOwn(config,'craftReview');
 const role=Object.hasOwn(config,'workRoleReview');
 const empathy=Object.hasOwn(config,'empathyReview');
 check(exact(config,[...keys,...(reapply?['employmentReapplicationReview']:[]),...(exit?['employmentExitReview']:[]),...(funded?['openingFinanceReview']:[]),...(balance?['naturalBalanceReview']:[]),...(maintenance?['maintenanceQualificationReview']:[]),...(clinic?['clinicApproachReview']:[]),...(batching?['clinicBatchedWalkingReview']:[]),...(handcart?['handcartReview']:[]),...(treatment?['clinicTreatmentReview']:[]),...(craft?['craftReview']:[]),...(role?['workRoleReview']:[]),...(empathy?['empathyReview']:[])])&&(!clinic||config.clinicApproachReview===true)&&config.economyReview===true&&(!reapply||config.employmentReapplicationReview===true)&&(!exit||config.employmentExitReview===true),'invalid explicit feature review');
 if(balance)check(validNaturalBalancePolicy(config.naturalBalanceReview),'invalid natural Balance policy');
 if(empathy)check(balance&&config.naturalBalanceReview.version===10&&config.empathyReview==='cue-v1','invalid natural Empathy cue review');
 if(role)check(balance&&config.naturalBalanceReview.version===10&&config.workRoleReview==='charisma-v1','invalid natural Charisma role review');
 if(craft)check(balance&&config.naturalBalanceReview.version===10&&[true,technicalCraftMode,perceptiveCraftMode,accessibleCraftMode].includes(config.craftReview),'invalid explicit crafting review');
 if(batching)check(clinic&&config.clinicBatchedWalkingReview===true&&balance&&[7,8,9,10].includes(config.naturalBalanceReview.version),'invalid batched clinic walking review');
 if(maintenance)check(balance&&config.naturalBalanceReview.version>=2&&validMaintenanceQualificationReview(config.maintenanceQualificationReview),'invalid maintenance qualification review');
 if(treatment)check(clinic&&exact(config.clinicTreatmentReview,['config','roster'])&&validB2ClinicConfig(config.clinicTreatmentReview.config)&&config.clinicTreatmentReview.config.rule.duration_ms===clinicTreatmentMs&&config.healthReview?.policy?.version==='H1-synthetic-treatment-policy-v1','invalid explicit clinic treatment review');
 const opening=funded?config.openingFinanceReview:null;
 if(funded)check(exact(opening,['version','policy_id','amount_minor'])&&opening.version===1&&typeof opening.policy_id==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(opening.policy_id)&&Number.isSafeInteger(opening.amount_minor)&&opening.amount_minor>=0&&opening.amount_minor<=Number.MAX_SAFE_INTEGER-100,'invalid opening finance policy');
 const a=config.awakeningReview;
 check(a&&['open','choices','advance','capabilities','status'].every(k=>typeof a[k]==='function'),'missing reviewed awakening/status adapter');
 check(exact(config.healthReview,['policy','subjects','eligible'])&&config.encounterReview?.status==='review_only','missing reviewed health/encounter policy');
 if(handcart)check(config.handcartReview===true&&clinic&&balance&&[8,9,10].includes(config.naturalBalanceReview.version)&&typeof a.createHandcart==='function','invalid explicit handcart review');
 if(isDurabilityTacticalDefinition(config.encounterReview.version))check(config.encounterReview.version===durabilityNativeDefinitionVersion&&balance&&config.naturalBalanceReview.version===10&&config.healthReview.policy.version==='H1-natural15-physical-review-v1','invalid explicit natural Durability native review');
 const brace=config.encounterReview.version===gripBraceDefinitionVersion;
 if(brace)check(balance&&config.naturalBalanceReview.version>=4&&typeof a.createGripBrace==='function','invalid explicit combat ability review');
 const awakeningReview=Object.freeze(Object.fromEntries(['open','choices','advance','capabilities','status',...(handcart?['createHandcart']:[]),...(brace?['createGripBrace']:[])].map(k=>[k,a[k]])));
 return Object.freeze({economyReview:true,awakeningReview,healthReview:copy(config.healthReview),encounterReview:copy(config.encounterReview),...(reapply?{employmentReapplicationReview:true}:{}),...(exit?{employmentExitReview:true}:{}),...(funded?{openingFinanceReview:copy(opening)}:{}),...(balance?{naturalBalanceReview:copy(config.naturalBalanceReview)}:{}),...(maintenance?{maintenanceQualificationReview:copy(config.maintenanceQualificationReview)}:{}),...(clinic?{clinicApproachReview:true}:{}),...(batching?{clinicBatchedWalkingReview:true}:{}),...(handcart?{handcartReview:true}:{}),...(treatment?{clinicTreatmentReview:copy(config.clinicTreatmentReview)}:{}),...(craft?{craftReview:config.craftReview}:{}),...(role?{workRoleReview:'charisma-v1'}:{}),...(empathy?{empathyReview:'cue-v1'}:{})});
}
export function selectClockFeatureReview(config,worldMode,epoch){
 // Historical/legacy scope never receives new options; no configuration is inferred from save bytes.
 if(config==null||worldMode!=='clock'||epoch==='E1')return null;
 return normalizeClockFeatureReview(config);
}
export function clockFeatureOptions({worldMode,fixture,expectedEpoch,featureReview=null}){
 if(featureReview===null)return {};
 check(worldMode==='clock'&&typeof expectedEpoch==='string'&&expectedEpoch!=='E1'&&/^[A-Za-z0-9_-]{1,40}$/.test(expectedEpoch)&&fixture?.version==='npc-m1a-synthetic-v0.3'&&fixture.status==='review_only','feature review requires explicit fresh Clock scope');
 return normalizeClockFeatureReview(featureReview);
}
