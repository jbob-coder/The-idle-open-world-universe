// Row and receipt contract only. Existing Clock/economy stages authenticate actual authority.
export const RESIGN_JOB_ROW='RESIGN_JOB';
export const EMPLOYMENT_EXIT_VERSION='m1a-employment-exit-review-v1';
const nat=n=>Number.isSafeInteger(n)&&n>=0;
export function validEmploymentExitEffect(e){return e!==null&&typeof e==='object'&&!Array.isArray(e)&&Object.keys(e).length===2&&Object.hasOwn(e,'kind')&&Object.hasOwn(e,'payable_minor')&&e.kind==='job_resigned'&&nat(e.payable_minor);}
export function validEmploymentExitReceipt(r){return r?.source_row_id===RESIGN_JOB_ROW&&r.content_version===EMPLOYMENT_EXIT_VERSION&&nat(r.start_ms)&&nat(r.end_ms)&&r.end_ms-r.start_ms===5000&&r.outcome==='completed'&&Array.isArray(r.own_effects)&&r.own_effects.length===1&&validEmploymentExitEffect(r.own_effects[0])&&Array.isArray(r.observed_facts)&&r.observed_facts.length===0&&r.visible_counterparty_response===null&&r.activity_view===null;}

// Separate opt-in: a new offer after resignation, never an automatic contract.
export const REHIRE_JOB_ROW='REAPPLY_AFTER_RESIGN';
export const EMPLOYMENT_REHIRE_VERSION='m1a-employment-rehire-review-v1';
export function validEmploymentRehireEffect(e){return e!==null&&typeof e==='object'&&!Array.isArray(e)&&Object.keys(e).length===3&&['kind','rate_minor_per_hour','prior_payable_minor'].every(k=>Object.hasOwn(e,k))&&e.kind==='job_rehire_offer'&&nat(e.rate_minor_per_hour)&&e.rate_minor_per_hour>0&&nat(e.prior_payable_minor);}
export function validEmploymentRehireReceipt(r){return r?.source_row_id===REHIRE_JOB_ROW&&r.content_version===EMPLOYMENT_REHIRE_VERSION&&r.epoch_id!=='E1'&&nat(r.start_ms)&&nat(r.end_ms)&&r.end_ms-r.start_ms===5000&&r.outcome==='completed'&&Array.isArray(r.own_effects)&&r.own_effects.length===1&&validEmploymentRehireEffect(r.own_effects[0])&&Array.isArray(r.observed_facts)&&r.observed_facts.length===0&&r.visible_counterparty_response===null&&r.activity_view===null;}
