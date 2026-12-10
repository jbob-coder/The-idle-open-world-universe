// GODSEED continuity: local schema-v1 consistency check, NOT a live or gameplay gate.
// Rationale: legacy consumers may read mirrored fields. Detect divergence before
// migrating the schema, rather than silently changing a reader's contract.
// Resume: resolve a mismatch from original logs/ref evidence; fix only affected
// pointers, preserve historical records, and run this validator again.
// Never use a passing metadata check as proof of runtime acceptance.
import {readFileSync} from 'node:fs';
function checkState(s) {
 const errors=[];
 const need=(ok,message)=>{if(!ok)errors.push(message);};
 const sha=x=>typeof x==="string"&&/^[0-9a-f]{40}$/.test(x);
 const id=x=>Number.isSafeInteger(x)&&x>0;
 const top=s?.android_gate, nested=s?.next?.android_gate;
 const refs=Array.isArray(s?.refs)?s.refs.filter(x=>x?.role==="foundation_review"):[];
 need(s?.schema_version===1,"Unsupported STATE schema; review validator before use");
 need(refs.length===1,"Expected exactly one foundation_review ref");
 need(!!top&&!!nested,"Missing Android gate record");
 if(!top||!nested||refs.length!==1)return errors;
 const ref=refs[0];
 need(sha(top.source_sha)&&top.source_sha===nested.tested_sha&&top.source_sha===ref.tested_sha,"Tested source SHA disagreement");
 need(sha(top.observed_branch_head)&&top.observed_branch_head===nested.live_sha&&top.observed_branch_head===ref.sha,"Observed branch HEAD disagreement");
 need(id(top.run_id)&&top.run_id===nested.run_id,"Run ID disagreement");
 need(id(top.job_id)&&top.job_id===nested.job_id,"Job ID disagreement");
 need(nested.run_url===`https://github.com/${s.repository}/actions/runs/${top.run_id}/job/${top.job_id}`,"Run URL disagreement");
 need(typeof s.audit==="string"&&s.audit.startsWith("audits/")&&s.audit===top.audit&&s.audit===nested.diagnostic?.audit,"Current audit pointer disagreement");
 need(top.build===nested.build,"Build outcome disagreement");
 need(top.emulator_install===nested.emulator_install,"Install outcome disagreement");
 need(s.next.ref_role===ref.role,"Next action ref role disagreement");
 return errors;
}
function selfTest(s) {
 const cases=[
  ["current snapshot",x=>{},true],
  ["stale tested SHA",x=>{x.next.android_gate.tested_sha="0".repeat(40);},false],
  ["stale live HEAD",x=>{x.android_gate.observed_branch_head="0".repeat(40);},false],
  ["stale run",x=>{x.next.android_gate.run_id++;},false],
  ["stale job",x=>{x.android_gate.job_id++;},false],
  ["wrong URL",x=>{x.next.android_gate.run_url+="0";},false],
  ["stale audit",x=>{x.audit=x.previous_audit;},false],
  ["duplicate foundation",x=>{x.refs.push(x.refs.find(v=>v.role==="foundation_review"));},false],
  ["missing gate",x=>{delete x.next.android_gate;},false],
  ["build conflict",x=>{x.next.android_gate.build="FAIL";},false],
  ["install conflict",x=>{x.android_gate.emulator_install="FAIL";},false],
  ["historical record not current",x=>{x.android_gate.prior_gate.source_sha="0".repeat(40);},true]
 ];
 return cases.map(([name,mutate,expected])=>{const x=JSON.parse(JSON.stringify(s));mutate(x);const errors=checkState(x);return {name,pass:(errors.length===0)===expected,errors};});
}
try {
 const state=JSON.parse(readFileSync(new URL('./STATE.json',import.meta.url),'utf8'));
 const errors=checkState(state);
 if(errors.length){for(const error of errors)console.error(error);process.exitCode=1;}
 else if(process.argv.includes('--self-test')){
  const results=selfTest(state);
  for(const result of results)console.log((result.pass?'PASS ':'FAIL ')+result.name);
  console.log(results.filter(x=>x.pass).length+'/'+results.length+' metadata fixtures passed');
  if(results.some(x=>!x.pass))process.exitCode=1;
 }else console.log('STATE mirrors consistent; live refs and runtime remain unverified');
}catch(error){console.error('STATE validation could not run: '+error.message);process.exitCode=1;}
