// Independent exact-head review of #79: no production module is changed.
// Run from this QA checkout: node docs/qa/check_m1a_causal_identity.mjs /path/to/79-checkout
// The target checkout must contain the exact pinned reviewed module and fixture.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { canonicalWorldJson } from '../../tools/world_persistence_reference.mjs';
const old="    fact.actor_id === state.actor_id && id(fact.causal_event_id) &&\n    fact.causal_event_id !== state.opening_event_id &&";
const replacement="    fact.actor_id === state.actor_id && id(fact.causal_event_id) &&\n    !['__proto__', 'constructor', 'prototype'].includes(fact.causal_event_id) &&\n    fact.causal_event_id !== state.opening_event_id &&";
const ok=(v,m="assertion")=>{if(!v)throw Error(m)};
const copy=x=>JSON.parse(JSON.stringify(x));
const throws=(fn)=>{try{fn();return false}catch{return true}};
function runReview(original,candidate,fixture,canonical){
 const admission={world_id:"M1A-FIX",epoch_id:"E1",region_id:"FIX-REGION",reservation_id:"FIX-RESERVATION",generation_version:"g1",opening_key:"FIX-W-OPEN-1",opening_ms:63924365100000,opening_event_id:"FIX-OPEN-ENDOW"};
 const initial=m=>m.openM1aNpc(copy(fixture),admission);
 const common=(s,event)=>({world_id:s.world_id,epoch_id:s.epoch_id,causal_event_id:event,actor_id:s.actor_id,expected_subject_revision:s.revision});
 const refusal=(s,event)=>({...common(s,event),at_ms:s.opening_ms,opportunity_id:"OP-WORK",decision_id:"DEC-REST"});
 const work=(s,event)=>({...common(s,event),activity_id:"ACT-WORK-1",agreement_id:s.agreement.id,agreement_version:s.agreement.version,employer_entity_id:s.agreement.employer_entity_id,employer_account_id:s.agreement.employer_account_id,worksite_id:s.agreement.worksite_id,start_ms:s.opening_ms,end_ms:s.opening_ms+60000,eligible_elapsed_ms:60000,authorization_evidence_id:"FIX-H-AGREE",task_evidence_id:"FIX-TASK-MAINTENANCE"});
 const payment=(s,event)=>({...common(s,event),agreement_id:s.agreement.id,employer_account_id:s.accounts.employer.id,worker_account_id:s.accounts.worker.id,source_lot_id:"FIX-LOT-ORG-OPEN",transfer_lot_id:"LOT-PAY1",amount_minor:20});
 const earned=m=>{const s=initial(m);return m.stageM1aWork(s,work(s,"WORK-OK")).state};
 let n=0;
 const test=(label,fn)=>{fn();n++;console.log("PASS "+label)};
 const rejectUnchanged=(state,fn)=>{const b=JSON.stringify(state);ok(throws(fn)&&JSON.stringify(state)===b,"expected atomic rejection")};
 test("baseline reserved prototype event absent from processed registry",()=>{const s=initial(original),z=original.stageM1aRefusal(s,refusal(s,"__proto__"));ok(z.state.decisions.length===1&&!Object.hasOwn(z.state.processed,"__proto__"))});
 test("baseline exact refusal retry fails instead of replaying",()=>{const s=initial(original),f=refusal(s,"__proto__"),z=original.stageM1aRefusal(s,f);ok(throws(()=>original.stageM1aRefusal(z.state,f)))});
 test("baseline refreshed revision duplicates same causal refusal",()=>{const s=initial(original),z=original.stageM1aRefusal(s,refusal(s,"__proto__")).state;ok(original.stageM1aRefusal(z,refusal(z,"__proto__")).state.decisions.length===2)});
 test("baseline reuses same causal work event for settlement",()=>{const s=initial(original),z=original.stageM1aWork(s,work(s,"__proto__")).state;ok(original.stageM1aPayment(z,payment(z,"__proto__")).state.agreement.paid_minor===20)});
 for(const key of ["constructor","prototype"])test("baseline "+key+" accepted locally but not canonical",()=>{const s=initial(original),z=original.stageM1aRefusal(s,refusal(s,key)).state;ok(Object.hasOwn(z.processed,key)&&throws(()=>canonical(z)))});
 for(const key of ["__proto__","constructor","prototype"]){
  test("candidate rejects reserved work ID "+key,()=>{const s=initial(candidate);rejectUnchanged(s,()=>candidate.stageM1aWork(s,work(s,key)))});
  test("candidate rejects reserved refusal ID "+key,()=>{const s=initial(candidate);rejectUnchanged(s,()=>candidate.stageM1aRefusal(s,refusal(s,key)))});
  test("candidate rejects reserved payment ID "+key,()=>{const s=earned(candidate);rejectUnchanged(s,()=>candidate.stageM1aPayment(s,payment(s,key)))});
 }
 test("candidate ordinary work exact retry survives serialization",()=>{const s=initial(candidate),f=work(s,"WORK-OK"),z=candidate.stageM1aWork(s,f).state;const rr=candidate.stageM1aWork(JSON.parse(canonical(z)),f);ok(rr.replayed&&rr.earned_minor===0&&rr.state.agreement.payable_minor===30)});
 test("candidate cross-operation causal reuse rejects",()=>{const s=earned(candidate);rejectUnchanged(s,()=>candidate.stageM1aPayment(s,payment(s,"WORK-OK")))});
 test("candidate ordinary settlement exact retry and conservation",()=>{const s=earned(candidate),f=payment(s,"PAY-OK"),z=candidate.stageM1aPayment(s,f).state;ok(z.agreement.payable_minor===10&&z.accounts.employer.lots[0].amount_minor===80&&z.accounts.worker.lots[0].amount_minor===20);ok(candidate.stageM1aPayment(JSON.parse(canonical(z)),f).replayed)});
 test("candidate ordinary refusal exact retry",()=>{const s=initial(candidate),f=refusal(s,"REF-OK"),z=candidate.stageM1aRefusal(s,f).state;ok(candidate.stageM1aRefusal(JSON.parse(canonical(z)),f).replayed)});
 test("candidate ordinary divergent retry rejects",()=>{const s=initial(candidate),f=refusal(s,"REF-OK"),z=candidate.stageM1aRefusal(s,f).state;rejectUnchanged(z,()=>candidate.stageM1aRefusal(z,{...f,decision_id:"DEC-OTHER"}))});
 test("candidate foreign epoch rejects before replay",()=>{const s=initial(candidate),f=work(s,"WORK-OK"),z=candidate.stageM1aWork(s,f).state;rejectUnchanged(z,()=>candidate.stageM1aWork(z,{...f,epoch_id:"E0"}))});
 console.log(n+"/"+n+" PASS (baseline counterexamples + candidate controls)");
 return n;
}
// NODE_ENTRY
const root=process.argv[2];
ok(root,"supply exact #79 checkout path");
const read=(name,expected)=>{const b=readFileSync(resolve(root,name));const hash=createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");ok(hash===expected,"pinned Git blob mismatch: "+name);return b.toString("utf8")};
const source=read("tools/npc_life_m1a.mjs","3c80f17a521cc2a76b3c04b413ff86bae7087b45");
const fixture=JSON.parse(read("data/npcs/m1a_synthetic.json","b26c80dc296bbb6821b511a49d97a2e076ad08e5"));
ok(source.split(old).length===2,"exact patch anchor missing");
const load=async code=>import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"));
await runReview(await load(source),await load(source.replace(old,replacement)),fixture,canonicalWorldJson);
