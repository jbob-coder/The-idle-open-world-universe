// Disposable storage composition only: no actual gameplay host, contact authority,
// awakening, world-reference executor, or production receipt/schema admission.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {nextMasteryDaySlice as day} from './m2_mastery_day_slice_review.mjs';
import {projectReplayBoundOwnAbilityStatusReview as project} from './m2_ability_status_review.mjs';
// Separate pinned source checkouts are required; do not point at real saves.
const ab=process.env.GODSEED_ABILITIES_DIR, clock=process.env.GODSEED_CLOCK_DIR;
assert(ab&&clock,'set pinned ability and clock source directories');
function pin(path,sha){
  const bytes=readFileSync(path);
  assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),sha);
  return bytes.toString('utf8');
}
const load=async(dir,path,sha)=>{const p=resolve(dir,path);pin(p,sha);return import(pathToFileURL(p).href);};
pin(fileURLToPath(new URL('./m2_mastery_day_slice_review.mjs',import.meta.url)),'cec836239c7d74a2ee75a119387a02b94551511b');
pin(fileURLToPath(new URL('./m2_ability_status_review.mjs',import.meta.url)),'e89122b33b38a632084c286b072f32b5d8113f90');
pin(resolve(ab,'tools/pilot_mastery_review.mjs'),'9bead56529966cb69ad395e9e72156207c345d11');
pin(resolve(ab,'tools/contact_bias_review.mjs'),'06af1315166a22693da8e7c9fe4c20d2c97020fb');
const {createContactDrillReview,CONTACT_DRILL_ROW}=await load(ab,'tools/contact_drill_review.mjs','697a5013cabfbf40acc7426b5c306942f36dd273');
const {openDurableWorldStore}=await load(clock,'tools/durable_world_store.mjs','0e1d09c8ecc9a293725544f16abeccc58c1c1389');
const cal=await load(clock,'tools/world_calendar.mjs','0ff8c58a413f2d6dd99de7b41a3efc9fd960e826');
const catalogBlob='3b21da26985707e284441ca394f5f8b7b0904dfd',policyBlob='ff99ff77703f577031f61bd735cb1f78329ce9e9';
const catalog=JSON.parse(pin(resolve(ab,'data/abilities/pilot_owner_rules_v03.review.json'),catalogBlob));
const policy=JSON.parse(pin(resolve(ab,'data/abilities/pilot_mastery_calibration_v01.review.json'),policyBlob));
const stage=createContactDrillReview(catalog,policy,(s,e)=>day(cal,s,e)).stage;
const start=cal.toTick({year:2004,month:2,day:28,hour:12,minute:0,second:0,millisecond:0});
const ROOT='AB-00001-N01',BRANCH='AB-00001-N02',UPGRADE='AB-00001-N03',CORE='AB-00001';
const identity={world_id:'M2-DISPOSABLE',seed:'M2-review-only'};
const actor={actorId:'FIX-A',coreId:CORE,rank:'E',awakenedAtMs:start};
const scope={worldId:identity.world_id,epochId:'FIX-E',actorId:actor.actorId};
const initial=()=>({format:'world-reference-v1',...identity,fixture:'M2-drill-storage-only',revision:0,nowMs:start,history:[],receipts:[],mastery:{core:0,totals:{},available:[ROOT]}});
const frame=h=>({...scope,revision:h.revision,nowMs:h.nowMs,locationId:'LOC-0001',clock:true,inTransit:false,access:true,limbUsable:true,actor});
function input(h,commandId,slots=6,duration=60000){
  const action={...scope,revision:h.revision,commandId,rowId:CONTACT_DRILL_ROW,startMs:h.nowMs,endMs:h.nowMs+duration,techniqueId:ROOT,surfaceId:'FIX-S'};
  const observations=Array.from({length:slots},(_,slot)=>({slot,meaningful:true,contact:{actorId:actor.actorId,contactId:commandId+'-'+slot,surfaceId:'FIX-S',directionId:'FIX-D',solid:true,controllable:true,maintained:true,normalLoadPresent:true,areaMm2:3000,baseCoefficientPermille:500,heldMs:5000,startMs:h.nowMs+slot*10000,endMs:h.nowMs+slot*10000+5000}}));
  return {action,observations};
}
// Test harness only: use peer stage unchanged; retain the exact fixture input
// and derived result in one storage record, not a new runtime receipt contract.
function proposed(h,request){
  const r=stage(frame(h),request.action,request.observations,h.history);
  return {...h,revision:h.revision+1,nowMs:request.action.endMs,history:[...h.history,...r.addedSlices],mastery:r.mastery,receipts:[...h.receipts,{request,result:r}]};
}
function verify(raw){
  const h=JSON.parse(raw);let reconstructed=initial();const seen=new Set();
  for(const row of h.receipts){
    const id=row.request.action.commandId;assert(!seen.has(id),'duplicate command');seen.add(id);
    reconstructed=proposed(reconstructed,row.request);
    assert.deepEqual(reconstructed.receipts.at(-1),row);
  }
  assert.deepEqual(reconstructed,h,'fixture differs from replay');return h;
}
function commit(store,request){
  const raw=store.read(),h=verify(raw),old=h.receipts.find(r=>r.request.action.commandId===request.action.commandId);
  if(old){assert.deepEqual(old.request,request,'divergent retry');return {replayed:true,result:old.result};}
  const next=proposed(h,request);assert(store.compareAndSwap(raw,JSON.stringify(next)),'stale CAS');
  return {replayed:false,result:next.receipts.at(-1).result};
}
function panel(h){
  const binding={world_id:scope.worldId,epoch_id:scope.epochId,actor_id:scope.actorId,actor_visible_revision:h.revision};
  const own={...binding,catalog_version:catalog.version,acquisition_state:'awakened',core_id:CORE,potential_rank:actor.rank,core_mastery_credit:h.mastery.core,techniques:catalog.abilities[0].nodes.map(n=>({technique_id:n.id,state:h.mastery.available.includes(n.id)?'available':'locked_mastery',mastery_credit:h.mastery.totals[n.id]??0}))};
  return project({version:'ActorViewM1A-v1',...binding},own,catalog,policy,'status',{...binding,version:'M2VerifiedAbilityReplay-review-v1',catalog_blob:catalogBlob,policy_blob:policyBlob,acquisition_state:'awakened',core_id:CORE,potential_rank:actor.rank,progression:h.mastery});
}
function disposable(fn){
  const dir=mkdtempSync(join(tmpdir(),'godseed-m2-fixture-')),path=join(dir,'world.db');let s;
  const open=(mode='open')=>{s?.close();s=openDurableWorldStore(path,{mode,identity});return s;};
  try{open('create');assert(s.compareAndSwap(null,JSON.stringify(initial())));fn({path,open,get store(){return s;}});}
  finally{s?.close();rmSync(dir,{recursive:true,force:true});}
}
test('actual durable store preserves twentieth-drill unlock through normal reopen',()=>disposable(ctx=>{
  let last;
  for(let i=0;i<19;i++){const h=verify(ctx.store.read());last=commit(ctx.store,input(h,'C'+i));assert.deepEqual(last.result.newlyAvailable,[]);}
  assert.equal(panel(verify(ctx.store.read())).techniques[1].state,'locked_mastery');
  const request=input(verify(ctx.store.read()),'C19');last=commit(ctx.store,request);
  assert.deepEqual(last.result.newlyAvailable,[BRANCH]);const bytes=ctx.store.read();ctx.open();
  const h=verify(ctx.store.read());assert.equal(ctx.store.read(),bytes);assert.equal(h.mastery.core,2400000);
  assert.deepEqual(h.mastery.available,[ROOT,BRANCH]);assert.equal(panel(h).techniques[1].state,'available');assert.equal(panel(h).techniques[2].state,'locked_mastery');
  assert.deepEqual(commit(ctx.store,request),{replayed:true,result:last.result});assert.equal(ctx.store.read(),bytes);
}));
test('zero-credit action is still one committed identity, and divergent retry fails',()=>disposable(ctx=>{
  const request=input(initial(),'ZERO',0),first=commit(ctx.store,request);assert.equal(first.result.masteryDelta,0);assert.equal(first.result.addedSlices.length,0);
  const bytes=ctx.store.read();ctx.open();assert.deepEqual(commit(ctx.store,request),{replayed:true,result:first.result});
  assert.throws(()=>commit(ctx.store,input(verify(bytes),'ZERO')),/divergent retry/);assert.equal(ctx.store.read(),bytes);
}));
test('injected SQL write failure rolls back clock, mastery and receipt together',()=>disposable(ctx=>{
  const request=input(initial(),'FAIL'),before=ctx.store.read();const db=new DatabaseSync(ctx.path);
  try{db.exec("CREATE TRIGGER fail_m2 BEFORE UPDATE ON world_record BEGIN SELECT RAISE(ABORT,'fixture failure'); END;");
    assert.throws(()=>commit(ctx.store,request),/fixture failure/);assert.equal(ctx.store.read(),before);
    db.exec('DROP TRIGGER fail_m2');}finally{db.close();}
  ctx.open();assert.equal(ctx.store.read(),before);assert.equal(commit(ctx.store,request).result.masteryDelta,120000);
  assert.equal(verify(ctx.store.read()).receipts.length,1);
}));
test('competing CAS cannot publish a second staged action on the same revision',()=>disposable(ctx=>{
  const raw=ctx.store.read(),h=verify(raw),a=proposed(h,input(h,'A')),b=proposed(h,input(h,'B'));
  const other=openDurableWorldStore(ctx.path,{identity});try{assert(ctx.store.compareAndSwap(raw,JSON.stringify(a)));assert.equal(other.compareAndSwap(raw,JSON.stringify(b)),false);}finally{other.close();}
  assert.deepEqual(verify(ctx.store.read()),a);assert.equal(verify(ctx.store.read()).mastery.core,120000);
}));
test('valid storage digest is not proof of mastery or receipt semantics',()=>disposable(ctx=>{
  const h=initial(),n=proposed(h,input(h,'C'));n.mastery={...n.mastery,core:n.mastery.core+1};
  assert(ctx.store.compareAndSwap(ctx.store.read(),JSON.stringify(n)));ctx.open();
  const bytes=ctx.store.read();assert.throws(()=>verify(bytes),/fixture differs from replay/);assert.equal(ctx.store.read(),bytes);
}));
// Only fixture evidence, never a claim of physical contact or failed control.
function failedEvidence(request,slots,meaningful=true){
  return {...request,observations:request.observations.map(o=>{
    if(!slots.includes(o.slot))return o;
    const c=o.contact;
    return {slot:o.slot,meaningful,attempt:{actorId:c.actorId,contactId:c.contactId,surfaceId:c.surfaceId,directionId:c.directionId,
      solid:true,controllable:true,normalLoadPresent:true,initialContact:true,consciousAttempt:true,areaMm2:c.areaMm2,
      startMs:c.startMs,endMs:c.endMs,reason:'control_lost_before_modifier'}};
  })};
}
test('meaningful failed-only twentieth drill unlocks without any invented modifier',()=>disposable(ctx=>{
  for(let i=0;i<19;i++)commit(ctx.store,input(verify(ctx.store.read()),'P'+i));
  const request=failedEvidence(input(verify(ctx.store.read()),'FAILED20'),[0,1,2,3,4,5]);
  const {result}=commit(ctx.store,request);
  assert.equal(result.outcome,'completed_failed_observed');assert.equal(result.qualifiedFailedMs,30000);
  assert.equal(result.qualifiedEffectMs,0);assert.deepEqual(result.effects,[]);
  assert.equal(result.failedAttempts.length,6);assert.equal(result.masteryDelta,120000);
  assert.deepEqual(result.newlyAvailable,[BRANCH]);
  const raw=ctx.store.read();ctx.open();const h=verify(ctx.store.read());
  assert.equal(h.mastery.core,2400000);assert.equal(panel(h).techniques[1].state,'available');
  assert.deepEqual(commit(ctx.store,request),{replayed:true,result});assert.equal(ctx.store.read(),raw);
}));
test('unmeaningful failed observation persists but grants no mastery on retry',()=>disposable(ctx=>{
  const request=failedEvidence(input(initial(),'NOLEARN',1),[0],false),{result}=commit(ctx.store,request);
  assert.equal(result.outcome,'completed_no_qualifying_evidence');assert.equal(result.masteryDelta,0);
  assert.equal(result.failedAttempts.length,1);assert.deepEqual(result.effects,[]);assert.deepEqual(result.addedSlices,[]);
  const raw=ctx.store.read();ctx.open();assert.deepEqual(commit(ctx.store,request),{replayed:true,result});
  const altered=structuredClone(request);altered.observations[0].meaningful=true;
  assert.throws(()=>commit(ctx.store,altered),/divergent retry/);assert.equal(ctx.store.read(),raw);
}));
test('mixed successful and failed observations share one allocation and reconstruct exact history',()=>disposable(ctx=>{
  const request=failedEvidence(input(initial(),'MIXED'),[1,3,5]),{result}=commit(ctx.store,request);
  assert.equal(result.outcome,'completed_partial');assert.equal(result.qualifiedEffectMs,15000);assert.equal(result.qualifiedFailedMs,15000);
  assert.equal(result.qualifyingMs,30000);assert.equal(result.masteryDelta,120000);
  assert.equal(result.effects.length,3);assert.equal(result.failedAttempts.length,3);
  const bytes=ctx.store.read();ctx.open();assert.equal(ctx.store.read(),bytes);
  const restored=verify(bytes);assert.deepEqual(restored.receipts[0].result,result);
  const follow=input(restored,'NEXT',1);assert.equal(commit(ctx.store,follow).result.masteryDelta,20000);
  assert.equal(verify(ctx.store.read()).mastery.core,140000);
  assert.deepEqual(commit(ctx.store,request),{replayed:true,result});
}));
test('replay detects fabricated successful effect or missing failed evidence despite valid storage digest',()=>{
  for(const tamper of [r=>{r.effects=[{slot:0,modifier:{coefficientPermille:700}}];},r=>{r.failedAttempts=[];},r=>{r.qualifiedFailedMs=0;},r=>{r.outcome='completed_observed';}])disposable(ctx=>{
    const n=proposed(initial(),failedEvidence(input(initial(),'TAMPER',1),[0]));
    tamper(n.receipts[0].result);
    assert(ctx.store.compareAndSwap(ctx.store.read(),JSON.stringify(n)));ctx.open();const bytes=ctx.store.read();
    assert.throws(()=>verify(bytes));assert.equal(ctx.store.read(),bytes);
  });
});
