// Review-only Clock binding. No new writer, damage command or production policy.
import {createH1HealthReview} from './h1_health_review.mjs';
import {isDrillRow} from './b2_m2_receipt_contract.mjs';
const exact=(v,ks)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k));
const copy=v=>JSON.parse(JSON.stringify(v));
const ok=(v,m='invalid H1 Clock review configuration')=>{if(!v)throw Error(m);};
export function validateH1ClockReview(config){
 ok(exact(config,['policy','subjects','eligible'])&&Array.isArray(config.subjects)&&config.subjects.length===2&&Array.isArray(config.eligible)&&config.eligible.length===2);
 const {policy,subjects,eligible}=copy(config),stage=createH1HealthReview(policy);
 const ids=new Set(subjects.map(s=>s?.actor_id));
 ok(ids.size===2&&eligible.every(x=>exact(x,['actor_id','allowed'])&&ids.has(x.actor_id)&&typeof x.allowed==='boolean')&&new Set(eligible.map(x=>x.actor_id)).size===2);
 function open(w){ok(ids.has(w.player.actor_id)&&ids.has(w.npc.actor_id)&&w.player.actor_id!==w.npc.actor_id,'H1 subject admission mismatch');return stage.open(w,subjects);}
 function ownHealth(w,s){return stage.ownHealth(w,s).health;}
 function allows(w,s,row){const own=stage.ownHealth(w,s);if(isDrillRow(row)&&own.limits.includes('grip'))return false;return own.health_dependent_actions||['WAIT','WAIT_MINUTE','REST_HOME'].includes(row);}
 function advance(w,s,end){return stage.advance(w,s,{end_ms:end,eligible,damage:[]});}
 return Object.freeze({open,ownHealth,allows,advance,domainStage:stage});
}
