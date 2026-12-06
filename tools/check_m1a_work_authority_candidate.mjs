// Test-only adoption contract for D2/D4. Reuse the actual wage reducer and
// #96 guard; not a new worker admission API, scheduler or account registry.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {openM1aNpc,stageM1aWork,stageM1aPayment} from './npc_life_m1a.mjs';
import {openDurableWorldStore} from './durable_world_store.mjs';
import {stageM1aPlayerAgreementAdmissionCandidate as accept,validateM1aNewPlayerWorkIntervalCandidate as effective,deriveM1aResolvedWorkFactsCandidate as resolvedFacts} from './m1a_player_agreement_admission_candidate.mjs';
const root=new URL('../',import.meta.url);
const hash=path=>{const b=readFileSync(path);return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
for(const [p,sha] of Object.entries({'tools/m1a_player_agreement_admission_candidate.mjs':'c0c5a2f6cfc1e20aa8922f977ca69a25b2ac28b4','tools/npc_life_m1a.mjs':'e43a8b3ee18beb79639627a0e54bd164d10f8606','tools/durable_world_store.mjs':'0e1d09c8ecc9a293725544f16abeccc58c1c1389','data/npcs/m1a_synthetic.json':'b26c80dc296bbb6821b511a49d97a2e076ad08e5'}))assert.equal(hash(new URL(p,root)),sha,p);
assert.ok(process.env.GODSEED_WORK_GUARD_PATH,'provide exact #96 guard path');
const guardPath=resolve(process.env.GODSEED_WORK_GUARD_PATH);
assert.equal(hash(guardPath),'be1bf5d4ac3bff0f634421eae18e634ba306a2f4');
const {stageWorkAllocations}=await import(pathToFileURL(guardPath).href);
const fixture=JSON.parse(readFileSync(new URL('data/npcs/m1a_synthetic.json',root),'utf8'));
const t0=63924365100000;
const admission={world_id:'M1A-FIX',epoch_id:'E1',region_id:'FIX-REGION',reservation_id:'FIX-RESERVATION',generation_version:'g1',opening_key:fixture.opening_key,opening_ms:t0,opening_event_id:'FIX-OPEN-ENDOW'};
const fresh=()=>openM1aNpc(fixture,admission);
const clone=x=>JSON.parse(JSON.stringify(x));
// Alternate terms are a synthetic negative-control projection, not a second
// admitted agreement or a second stored copy of either account.
const alternate=()=>{const s=fresh();s.agreement.id='FIX-AGREEMENT-B';return s;};
const fact=(s,id,start,end)=>({world_id:s.world_id,epoch_id:s.epoch_id,causal_event_id:id,activity_id:'ACT-'+id,actor_id:s.actor_id,agreement_id:s.agreement.id,agreement_version:s.agreement.version,employer_entity_id:s.agreement.employer_entity_id,employer_account_id:s.agreement.employer_account_id,worksite_id:s.agreement.worksite_id,start_ms:start,end_ms:end,eligible_elapsed_ms:end-start,authorization_evidence_id:s.agreement.accepted_event_id,task_evidence_id:s.agreement.task_id,expected_subject_revision:s.revision});
// Test-only coordinator projection. Bind canonical ownership before allocating;
// the reducer still validates the complete fact and its exact fingerprint.
function allocation(s,f){
 const a=s.agreement,w=s.accounts.worker,e=s.accounts.employer;
 assert.ok(a.worker_id===s.actor_id&&f.actor_id===s.actor_id&&a.worker_account_id===w.id&&w.owner_id===s.actor_id&&a.employer_account_id===e.id&&e.owner_id===a.employer_entity_id&&w.id!==e.id&&a.currency==='CR','account authority mismatch');
 return {world_id:f.world_id,epoch_id:f.epoch_id,fact_id:f.causal_event_id,actor_id:f.actor_id,activity_id:f.activity_id,agreement_id:f.agreement_id,agreement_version:f.agreement_version,beneficiary_account_id:w.id,start_tick:f.start_ms,end_tick:f.end_ms};
}
const guard=(facts,history=[],start=t0,end=t0+60000)=>stageWorkAllocations({world_id:admission.world_id,epoch_id:admission.epoch_id,start_tick:start,end_tick:end,history,facts});
test('independent agreement stages double-claim one interval; shared worker guard rejects',()=>{
 const a=fresh(),b=alternate(),fa=fact(a,'WORK-A',t0,t0+60000),fb=fact(b,'WORK-B',t0,t0+60000);
 const before=JSON.stringify([a,b]);
 assert.equal(stageM1aWork(a,fa).earned_minor,30);assert.equal(stageM1aWork(b,fb).earned_minor,30);
 assert.throws(()=>guard([allocation(a,fa),allocation(b,fb)]),/overlapping exclusive worker/);
 assert.equal(JSON.stringify([a,b]),before);
});
test('adjacent agreement intervals retain distinct carry; distinct actor can work concurrently',()=>{
 const a=fresh(),b=alternate(),fa=fact(a,'WORK-A',t0,t0+3000),fb=fact(b,'WORK-B',t0+3000,t0+9000);
 const aa=allocation(a,fa),ab=allocation(b,fb);
 assert.deepEqual(guard([ab,aa]).newFacts,[aa,ab]);
 const wa=stageM1aWork(a,fa).state.agreement,wb=stageM1aWork(b,fb).state.agreement;
 assert.equal(wa.earned_minor,1);assert.equal(wa.carry_numerator,1800000);
 assert.equal(wb.earned_minor,3);assert.equal(wb.carry_numerator,0);
 const independent={...aa,fact_id:'OTHER-WORK',actor_id:'OTHER-ACTOR',beneficiary_account_id:'OTHER-ACCOUNT'};
 assert.equal(guard([aa,independent]).newFacts.length,2);
});
test('trusted worker and employer ownership binding is required beyond wage math',()=>{
 const original=fresh(),f=fact(original,'WORK-A',t0,t0+60000);
 for(const mutate of [s=>s.accounts.worker.id='OTHER-ACCOUNT',s=>s.accounts.worker.owner_id='OTHER-ACTOR',s=>s.agreement.worker_id='OTHER-ACTOR',s=>s.accounts.employer.owner_id='OTHER-ORG']){
  const s=clone(original);mutate(s);
  assert.equal(stageM1aWork(s,f).earned_minor,30); // Low-level scope limitation.
  assert.throws(()=>allocation(s,f),/account authority mismatch/);
 }
});
test('allocation retry is not complete fact authority; actual reducer rejects changed evidence',()=>{
 const a=fresh(),f=fact(a,'WORK-A',t0,t0+60000),row=allocation(a,f),committed=stageM1aWork(a,f).state;
 assert.deepEqual(guard([row],[row],t0+60000,t0+120000),{newFacts:[],replayedFactIds:['WORK-A']});
 assert.equal(stageM1aWork(committed,f).replayed,true);
 const forged={...f,task_evidence_id:'OTHER-TASK'};
 assert.deepEqual(allocation(committed,forged),row);
 assert.equal(guard([allocation(committed,forged)],[row],t0+60000,t0+120000).newFacts.length,0);
 assert.throws(()=>stageM1aWork(committed,forged),/divergent causal fact/);
 assert.throws(()=>guard([{...row,beneficiary_account_id:'OTHER-ACCOUNT'}],[row],t0+60000,t0+120000),/divergent/);
});
test('file SQLite preserves guard evidence with wage obligation; conflicting historical interval cannot publish',t=>{
 const dir=mkdtempSync(join(tmpdir(),'gs-worker-guard-')),path=join(dir,'world.db'),identity={world_id:admission.world_id,seed:'worker-authority-test-only'},handles=[];
 t.after(()=>{for(const h of handles)h.close();rmSync(dir,{recursive:true,force:true});});
 const open=(mode='open')=>{const h=openDurableWorldStore(path,{mode,identity});handles.push(h);return h;};
 const bytes=(revision,npc,allocations)=>JSON.stringify({format:'world-reference-v1',...identity,revision,npc,allocations});
 const a=fresh(),b=alternate(),fa=fact(a,'WORK-A',t0,t0+60000),fb=fact(b,'WORK-B',t0,t0+60000),ra=allocation(a,fa),rb=allocation(b,fb);
 const store=open('create'),initial=bytes(0,a,[]);assert.equal(store.compareAndSwap(null,initial),true);
 assert.throws(()=>guard([ra,rb]),/overlapping/);assert.equal(store.read(),initial);
 const next=bytes(1,stageM1aWork(a,fa).state,guard([ra]).newFacts),other=open();
 assert.equal(store.compareAndSwap(initial,next),true);assert.equal(other.compareAndSwap(initial,bytes(1,stageM1aWork(b,fb).state,[rb])),false);
 store.close();other.close();const reopened=open(),saved=JSON.parse(reopened.read());
 assert.equal(saved.npc.agreement.payable_minor,30);assert.equal(saved.npc.agreement.paid_minor,0);
 assert.throws(()=>guard([rb],saved.allocations,t0+60000,t0+120000),/outside boundary/);
 assert.equal(stageM1aWork(saved.npc,fa).replayed,true);
 assert.deepEqual(guard([ra],saved.allocations,t0+60000,t0+120000),{newFacts:[],replayedFactIds:['WORK-A']});
 assert.equal(reopened.read(),next);
});
test('existing NPC initializer is not a player employment admission API',()=>{
 const f=clone(fixture);f.actor.id='FIX-P';f.agreement.worker_id='FIX-P';f.accounts[1].owner_id='FIX-P';
 assert.throws(()=>openM1aNpc(f,admission),/incoherent actor or agreement/);
});

// A detached synthetic player-shaped projection for composition only. Do not
// relabel a real NPC or use this helper to admit a player in the actual host.
function playerWork(){
 const s=fresh(),a=s.agreement;
 const player={actor_id:'FIX-P',control:'player',life_status:'living',account_id:'FIX-P-ACCOUNT',account_owner_id:'FIX-P'};
 const employer={entity_id:a.employer_entity_id,account_id:a.employer_account_id,account_owner_id:a.employer_entity_id,representative_actor_id:'FIX-REP'};
 const terms={role_id:'FIX-ROLE',worksite_id:a.worksite_id,task_id:a.task_id,worker_account_id:player.account_id,employer_entity_id:employer.entity_id,employer_account_id:employer.account_id,rate_minor_per_hour:a.rate_minor_per_hour,currency:'CR',effective_from_ms:t0+1000,effective_until_ms:t0+5000,pay_policy_id:'FIX-POLICY'};
 const offer={id:'FIX-OFFER',version:1,world_id:s.world_id,epoch_id:s.epoch_id,candidate_actor_id:player.actor_id,status:'offered',prepared_ms:t0,expires_ms:t0+2000,terms,employer_decision_event_id:'FIX-DECISION',representative_actor_id:employer.representative_actor_id,eligibility_evidence_id:'FIX-ELIGIBLE'};
 const context={version:'m1a-player-agreement-review-v1',world_id:s.world_id,epoch_id:s.epoch_id,revision:0,now_ms:t0+1000,player,employer,offer,existing_agreement_ids:[]};
 const accepted=accept(context,{world_id:s.world_id,epoch_id:s.epoch_id,actor_id:player.actor_id,offer_id:offer.id,offer_version:offer.version,expected_revision:0,accepted_ms:context.now_ms,agreement_id:'FIX-P-AGREEMENT',accepted_event_id:'FIX-ACCEPT',player_consent_event_id:'FIX-CONSENT',employer_decision_event_id:offer.employer_decision_event_id,terms}).agreement;
 return {...s,actor_id:player.actor_id,agreement:accepted,accounts:{employer:s.accounts.employer,worker:{id:player.account_id,owner_id:player.actor_id,lots:[]}},history:[],knowledge:[],goals:[]};
}
function newWork(s,f,history=[]){
 effective(s.agreement,f);
 const r=guard([allocation(s,f)],history,f.start_ms,f.end_ms);
 assert.equal(r.newFacts.length,1);
 return stageM1aWork(s,f);
}
test('actual wage reducer alone accepts out-of-term work; new interval guard rejects',()=>{
 const s=playerWork(),before=JSON.stringify(s);
 for(const [start,end] of [[0,1000],[4000,5001],[5000,7000]]){
  const f=fact(s,'INVALID',t0+start,t0+end);
  assert.equal(stageM1aWork(s,f).replayed,false);
  assert.throws(()=>newWork(s,f),/outside effective/);
 }
 assert.equal(JSON.stringify(s),before);
});
test('exact start/end, separate carry and indefinite term pass; pending and wrong binding denied',()=>{
 const s=playerWork(),first=fact(s,'FIRST',t0+1000,t0+2000),r=newWork(s,first);
 assert.equal(r.earned_minor,0);assert.equal(r.state.agreement.carry_numerator,1800000);
 const last=fact(r.state,'LAST',t0+2000,t0+5000),next=newWork(r.state,last,[allocation(s,first)]);
 assert.equal(next.state.agreement.earned_minor,2);assert.equal(next.state.agreement.carry_numerator,0);
 for(const status of ['accepted_pending','ended','withdrawn'])assert.throws(()=>effective({...s.agreement,status},first),/active agreement/);
 for(const patch of [{agreement_version:2},{actor_id:'OTHER'},{authorization_evidence_id:'OTHER'},{task_evidence_id:'OTHER'},{worksite_id:'OTHER'}])assert.throws(()=>effective(s.agreement,{...first,...patch}),/binding/);
 assert.throws(()=>effective(s.agreement,{...first,eligible_elapsed_ms:1}),/interval/);
 assert.equal(effective({...s.agreement,effective_until_ms:null},fact(s,'OPEN',t0+5000,t0+6000)),true);
});
test('durable exact-end work and historical retry remain valid after expiry; no new out-of-term claim',t=>{
 const dir=mkdtempSync(join(tmpdir(),'gs-effective-work-')),path=join(dir,'world.db'),identity={world_id:admission.world_id,seed:'effective-work-test-only'},handles=[];
 t.after(()=>{for(const h of handles)h.close();rmSync(dir,{recursive:true,force:true});});
 const open=(mode='open')=>{const h=openDurableWorldStore(path,{mode,identity});handles.push(h);return h;};
 const bytes=(revision,npc,allocations,receipt)=>JSON.stringify({format:'world-reference-v1',...identity,revision,npc,allocations,receipt});
 const s=playerWork(),f=fact(s,'TERM-WORK',t0+1000,t0+5000),db=open('create'),initial=bytes(0,s,[],null);assert.equal(db.compareAndSwap(null,initial),true);
 const r=newWork(s,f),row=allocation(s,f),receipt={fact:f,earned_minor:r.earned_minor};
 const committed=bytes(1,r.state,[row],receipt);assert.equal(db.compareAndSwap(initial,committed),true);
 db.close();const recovered=open(),saved=JSON.parse(recovered.read());
 assert.deepEqual(saved.receipt,receipt);assert.equal(saved.npc.agreement.payable_minor,2);
 const ended={...saved.npc,agreement:{...saved.npc.agreement,status:'ended'}};
 assert.throws(()=>effective(ended.agreement,f),/active agreement/);
 assert.deepEqual(stageM1aWork(ended,saved.receipt.fact),{state:ended,replayed:true,earned_minor:0});
 assert.throws(()=>stageM1aWork(ended,{...f,task_evidence_id:'OTHER'}),/divergent/);
 assert.throws(()=>newWork(saved.npc,fact(saved.npc,'LATE',t0+5000,t0+6000),saved.allocations),/outside effective/);
 assert.equal(recovered.read(),committed);
});

function slice(s,start,planned,end,outcome,intervals){
 const p={world_id:s.world_id,epoch_id:s.epoch_id,actor_id:s.actor_id,activity_id:'SHIFT-1',agreement_id:s.agreement.id,agreement_version:s.agreement.version,start_ms:t0+start,planned_end_ms:t0+planned,subject_revision:s.revision};
 const r={world_id:p.world_id,epoch_id:p.epoch_id,actor_id:p.actor_id,activity_id:p.activity_id,start_ms:p.start_ms,end_ms:t0+end,outcome,qualifying_intervals:intervals.map(([id,start,end])=>({causal_event_id:id,start_ms:t0+start,end_ms:t0+end}))};
 return {p,r};
}
test('resolved interruption and resume accrue only actual eligible subintervals, never planned time',()=>{
 const s=playerWork();const a=slice(s,1000,5000,3000,'interrupted',[['W1',1000,2000]]),before=JSON.stringify([s,a]);
 const f=resolvedFacts(s.agreement,a.p,a.r);assert.equal(f.length,1);assert.equal(f[0].eligible_elapsed_ms,1000);
 const one=newWork(s,f[0]).state;assert.equal(one.agreement.earned_minor,0);assert.equal(one.agreement.carry_numerator,1800000);
 const b=slice(one,3000,5000,5000,'completed',[['W2',3000,4000],['W3',4500,5000]]),fs=resolvedFacts(one.agreement,b.p,b.r);
 const two=newWork(one,fs[0],[allocation(s,f[0])]).state,three=newWork(two,fs[1],[allocation(s,f[0]),allocation(one,fs[0])]).state;
 assert.equal(three.agreement.earned_minor,1);assert.equal(three.agreement.carry_numerator,900000);assert.equal(three.allocations.reduce((n,x)=>n+x.eligible_elapsed_ms,0),2500);assert.equal(JSON.stringify([s,a]),before);
});
test('resolved facts reject planned-time injection, overlap, scope mismatch and refusal credit',()=>{
 const s=playerWork(),{p,r}=slice(s,1000,5000,3000,'interrupted',[['W1',1000,2000]]);
 for(const patch of [{end_ms:t0+5001},{outcome:'completed'},{actor_id:'OTHER'},{outcome:'refused'},{qualifying_intervals:[{causal_event_id:'W1',start_ms:t0+1000,end_ms:t0+5000}]},{qualifying_intervals:[...r.qualifying_intervals,{causal_event_id:'W2',start_ms:t0+1500,end_ms:t0+2500}]},{qualifying_intervals:[...r.qualifying_intervals,{causal_event_id:'W1',start_ms:t0+2000,end_ms:t0+3000}]}])assert.throws(()=>resolvedFacts(s.agreement,p,{...r,...patch}));
 assert.deepEqual(resolvedFacts(s.agreement,p,{...r,outcome:'refused',qualifying_intervals:[]}),[]);
 assert.deepEqual(resolvedFacts(s.agreement,p,{...r,outcome:'failed_actual',qualifying_intervals:[]}),[]);
});
test('actual partial work, funded payment and receipt survive SQLite reopen; retry earns nothing',t=>{
 const dir=mkdtempSync(join(tmpdir(),'gs-resolved-work-')),path=join(dir,'world.db'),identity={world_id:admission.world_id,seed:'resolved-work-test-only'},handles=[];
 t.after(()=>{for(const h of handles)h.close();rmSync(dir,{recursive:true,force:true});});
 const open=(mode='open')=>{const h=openDurableWorldStore(path,{mode,identity});handles.push(h);return h;};
 const bytes=(revision,npc,receipt)=>JSON.stringify({format:'world-reference-v1',...identity,revision,npc,receipt});
 const s=playerWork(),a=slice(s,1000,5000,4000,'interrupted',[['WORK-PART',1000,3000]]),f=resolvedFacts(s.agreement,a.p,a.r)[0],w=newWork(s,f),n=w.state;
 assert.equal(w.earned_minor,1);const pay={world_id:n.world_id,epoch_id:n.epoch_id,actor_id:n.actor_id,causal_event_id:'PAY-PART',agreement_id:n.agreement.id,employer_account_id:n.accounts.employer.id,worker_account_id:n.accounts.worker.id,source_lot_id:n.accounts.employer.lots[0].id,transfer_lot_id:'LOT-PART',amount_minor:1,expected_subject_revision:n.revision};
 const paid=stageM1aPayment(n,pay).state,receipt={resolution:a.r,fact:f,earned_minor:1,paid_minor:1};
 const db=open('create'),initial=bytes(0,s,null);assert.equal(db.compareAndSwap(null,initial),true);const committed=bytes(1,paid,receipt);assert.equal(db.compareAndSwap(initial,committed),true);db.close();
 const re=open(),saved=JSON.parse(re.read());assert.deepEqual(saved.receipt,receipt);assert.equal(saved.npc.agreement.paid_minor,1);assert.equal(saved.npc.agreement.payable_minor,0);assert.equal(saved.npc.accounts.employer.lots[0].amount_minor,99);assert.equal(saved.npc.accounts.worker.lots[0].amount_minor,1);
 assert.equal(stageM1aWork(saved.npc,f).replayed,true);assert.equal(stageM1aPayment(saved.npc,pay).replayed,true);assert.equal(re.read(),committed);
});
