// Test-only adoption contract for D2/D4. Reuse the actual wage reducer and
// #96 guard; not a new worker admission API, scheduler or account registry.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {openM1aNpc,stageM1aWork} from './npc_life_m1a.mjs';
import {openDurableWorldStore} from './durable_world_store.mjs';
const root=new URL('../',import.meta.url);
const hash=path=>{const b=readFileSync(path);return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
for(const [p,sha] of Object.entries({'tools/npc_life_m1a.mjs':'e43a8b3ee18beb79639627a0e54bd164d10f8606','tools/durable_world_store.mjs':'0e1d09c8ecc9a293725544f16abeccc58c1c1389','data/npcs/m1a_synthetic.json':'b26c80dc296bbb6821b511a49d97a2e076ad08e5'}))assert.equal(hash(new URL(p,root)),sha,p);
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
