// Reproduce against exact peer sources (all checked by Git blob hash).
// GODSEED_ABILITIES_DIR=/checkout/307
// GODSEED_CALENDAR_PATH=/checkout/291/tools/world_calendar.mjs
// GODSEED_DAY_SLICE_PATH=/checkout/308/docs/qa/m2_mastery_day_slice_review.mjs
// Pin durable_world_store.mjs beside the calendar file; disposable SQLite only.
// node --test docs/qa/check_contact_drill_narrative_review.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {join,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {previewContactDrillNarrative,DRILL_EDITORIAL_VERSION} from './contact_drill_narrative_review.mjs';
const dir=process.env.GODSEED_ABILITIES_DIR;
function pin(path,sha){const b=readFileSync(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha);return b;}
for(const [path,sha] of [["tools/pilot_mastery_review.mjs","9bead56529966cb69ad395e9e72156207c345d11"],["tools/contact_bias_review.mjs","06af1315166a22693da8e7c9fe4c20d2c97020fb"],["tools/contact_drill_review.mjs","697a5013cabfbf40acc7426b5c306942f36dd273"]])pin(join(dir,path),sha);
const catalog=JSON.parse(pin(join(dir,"data/abilities/pilot_owner_rules_v03.review.json"),"3b21da26985707e284441ca394f5f8b7b0904dfd"));
const policy=JSON.parse(pin(join(dir,"data/abilities/pilot_mastery_calibration_v01.review.json"),"ff99ff77703f577031f61bd735cb1f78329ce9e9"));
const calendarPath=process.env.GODSEED_CALENDAR_PATH,dayPath=process.env.GODSEED_DAY_SLICE_PATH;
pin(calendarPath,'0ff8c58a413f2d6dd99de7b41a3efc9fd960e826');pin(dayPath,'cec836239c7d74a2ee75a119387a02b94551511b');
const cal=await import(pathToFileURL(calendarPath).href);
const {nextMasteryDaySlice}=await import(pathToFileURL(dayPath).href);
const {createContactDrillReview,CONTACT_DRILL_ROW}=await import(pathToFileURL(join(dir,'tools/contact_drill_review.mjs')).href);
const stage=createContactDrillReview(catalog,policy,(s,e)=>nextMasteryDaySlice(cal,s,e)).stage;
const START=cal.toTick({year:2004,month:2,day:28,hour:12,minute:0,second:0,millisecond:0});
function fixture(start=START,duration=60000,cmd='D',rank='E',revision=1){
 const scope={worldId:'W',epochId:'E',actorId:'A',revision};
 const frame={...scope,nowMs:start,locationId:'LOC-0001',clock:true,inTransit:false,access:true,limbUsable:true,actor:{actorId:'A',coreId:'AB-00001',rank,awakenedAtMs:0}};
 const action={...scope,commandId:cmd,rowId:CONTACT_DRILL_ROW,startMs:start,endMs:start+duration,techniqueId:'AB-00001-N01',surfaceId:'S'};
 const pulse=(slot,meaningful=true,heldMs=5000)=>({slot,meaningful,contact:{actorId:'A',contactId:cmd+'-'+slot,surfaceId:'S',directionId:'D',solid:true,controllable:true,maintained:true,normalLoadPresent:true,areaMm2:3000,baseCoefficientPermille:500,heldMs,startMs:start+slot*10000,endMs:start+slot*10000+heldMs}});
 const fail=(slot,meaningful=true,elapsed=5000)=>{const c=pulse(slot).contact;return {slot,meaningful,attempt:{actorId:c.actorId,contactId:c.contactId,surfaceId:c.surfaceId,directionId:c.directionId,solid:true,controllable:true,normalLoadPresent:true,initialContact:true,consciousAttempt:true,areaMm2:c.areaMm2,startMs:c.startMs,endMs:c.startMs+elapsed,reason:'control_lost_before_modifier'}};};
 return {run:(obs,history=[])=>stage(frame,action,obs,history),pulse,fail};
}
test('all seven real staged outcome labels have distinct original passages',()=>{
 const f=fixture(),g=fixture(START,3000,'G');
 const results=[f.run(Array.from({length:6},(_,i)=>f.pulse(i))),f.run([f.pulse(0)]),f.run([f.fail(0)]),f.run([]),g.run([g.pulse(0,true,3000)]),g.run([g.fail(0,true,3000)]),g.run([])];
 const seen=new Set();
 for(const r of results){
  const bytes=JSON.stringify(r),p=previewContactDrillNarrative(r);
  assert.ok(p,r.outcome);assert.equal(p.version,DRILL_EDITORIAL_VERSION);assert.equal(p.variant_id,'contact-drill.'+r.outcome);
  assert.ok(!seen.has(p.variant_id));seen.add(p.variant_id);assert.deepEqual(previewContactDrillNarrative(r),p);assert.equal(JSON.stringify(r),bytes);
  assert.equal(p.notices.includes('Contact Bias mastery increased.'),r.masteryDelta>0);
  assert.ok(Object.isFrozen(p)&&Object.isFrozen(p.notices));assert.doesNotMatch(p.text,/AB-00001|[0-9]+ms|rank increased|damage|XP/i);
 }
 assert.equal(seen.size,7);
 assert.equal(previewContactDrillNarrative(results[0]).text,'You complete the minute of practice, sustaining changes in traction for short intervals. The changes you sustain give you something to compare across the exercise. The practice records temporary changes in traction, not a permanent alteration to the surface.');
});
test('meaningful failure plus nonmeaningful effect does not assert all effects failed',()=>{
 const f=fixture(),r=f.run([f.fail(0),f.pulse(1,false)]);
 assert.equal(r.outcome,'completed_failed_observed');assert.equal(r.effects.length,1);
 const p=previewContactDrillNarrative(r);assert.ok(p);assert.doesNotMatch(p.text,/no effect|never took hold|all attempts failed|no sustained change/i);
 const g=fixture(START,13000,'G'),q=g.run([g.pulse(0,false),g.fail(1,true,3000)]);
 assert.equal(q.outcome,'interrupted_failed_observed');assert.equal(q.effects.length,1);
 assert.doesNotMatch(previewContactDrillNarrative(q).text,/no effect|never took hold|all attempts failed|no sustained change/i);
});
test('mastery notice follows actual delta, not qualifying failure label',()=>{
 const f=fixture(),dayStart=START-START%86400000;
 const exhausted=f.run([f.fail(0)],[{id:'prior',technique:'AB-00001-N01',dayStart,start:START-180*60000,end:START}]);
 assert.equal(exhausted.outcome,'completed_failed_observed');assert.equal(exhausted.masteryDelta,0);
 assert.deepEqual(previewContactDrillNarrative(exhausted).notices,[]);
 assert.deepEqual(previewContactDrillNarrative(f.run([f.pulse(0,false)])).notices,[]);
});
test('actual replay unlocks announce only the newly available technique',()=>{
 let history=[];
 for(let i=0;i<60;i++){
  const f=fixture(START+i*60000,60000,'D'+i),r=f.run(Array.from({length:6},(_,j)=>f.pulse(j)),history);
  history.push(...r.addedSlices);
  const p=previewContactDrillNarrative(r);
  assert.ok(p);assert.equal(p.notices.length,i===19||i===59?2:1);
  if(i===19)assert.equal(p.notices[1],'Technique available: Release Bias.');
  if(i===59)assert.equal(p.notices[1],'Technique upgrade available: Grip Bias, level 2.');
 }
});
test('unsupported labels, inconsistent evidence and fabricated unlock IDs are refused',()=>{
 const f=fixture(),r=f.run([f.fail(0)]);
 for(const patch of [{outcome:'unknown'},{elapsedMs:3000},{qualifyingMs:0},{qualifiedFailedMs:0},{failedAttempts:[]},{masteryDelta:-1},{newlyAvailable:['OTHER']},{newlyAvailable:['AB-00001-N02']},{newlyAvailable:['AB-00001-N02','AB-00001-N02']}])assert.equal(previewContactDrillNarrative({...r,...patch}),null);
 assert.equal(previewContactDrillNarrative(null),null);
});
test('rank F practice never announces the rank E upgrade',()=>{
 let history=[];
 for(let i=0;i<60;i++){
  const f=fixture(START+i*60000,60000,'F'+i,'F'),r=f.run(Array.from({length:6},(_,j)=>f.pulse(j)),history);
  history.push(...r.addedSlices);
  const p=previewContactDrillNarrative(r);
  assert.ok(p);
  assert.deepEqual(p.notices,i===19?['Contact Bias mastery increased.','Technique available: Release Bias.']:['Contact Bias mastery increased.']);
  assert.ok(!r.mastery.available.includes('AB-00001-N03'));
  if(i===59)assert.equal(r.mastery.core,30*240000);
 }
});
test('actual midnight split resumes credit without inventing a second unlock',()=>{
 const midnight=cal.toTick({year:2004,month:2,day:29,hour:0,minute:0,second:0,millisecond:0});
 const start=midnight-2000,f=fixture(start,60000,'MIDNIGHT');
 const prior=[{id:'exhausted',technique:'AB-00001-N01',dayStart:midnight-86400000,start:start-180*60000,end:start}];
 const before=JSON.stringify(prior),r=f.run([f.pulse(0)],prior);
 assert.equal(r.outcome,'completed_partial');
 assert.equal(r.qualifyingMs,5000);
 assert.deepEqual(r.addedSlices.map(s=>[s.dayStart,s.start,s.end]),[[midnight-86400000,start,midnight],[midnight,midnight,midnight+3000]]);
 assert.equal(r.masteryDelta,12000);
 assert.deepEqual(r.newlyAvailable,[]);
 assert.deepEqual(previewContactDrillNarrative(r).notices,['Contact Bias mastery increased.']);
 assert.equal(JSON.stringify(prior),before);
});

// Test fixture only: no production receipt version, writer, or authentication.
// Use the existing durable store; replay the actual stage before presentation.
const storePath=join(dirname(calendarPath),'durable_world_store.mjs');
pin(storePath,'0e1d09c8ecc9a293725544f16abeccc58c1c1389');
pin(new URL('./contact_drill_narrative_review.mjs',import.meta.url),'2657ec28bc075934d83fb1c2392df874e284be7c');
const {openDurableWorldStore}=await import(pathToFileURL(storePath).href);
const identity={world_id:'W',seed:'narrative-publication-fixture'};
const initial=()=>({format:'world-reference-v1',...identity,epoch_id:'E',actor_id:'A',revision:0,nowMs:START,history:[],receipts:[]});
const request=(h,id,kind='ideal')=>({id,kind,revision:h.revision,startMs:h.nowMs});
function propose(h,r){
 assert.deepEqual(r,request(h,r.id,r.kind));
 assert.match(r.id,/^[A-Za-z0-9_-]{1,40}$/);
 assert(['ideal','empty'].includes(r.kind));
 assert(!h.receipts.some(x=>x.request.id===r.id));
 const f=fixture(h.nowMs,60000,r.id,'E',h.revision);
 const result=f.run(r.kind==='ideal'?Array.from({length:6},(_,i)=>f.pulse(i)):[],h.history);
 return {...h,revision:h.revision+1,nowMs:h.nowMs+result.elapsedMs,
  history:[...h.history,...result.addedSlices],receipts:[...h.receipts,{request:r,result}]};
}
function verified(raw){
 const saved=JSON.parse(raw);let h=initial();
 for(const row of saved.receipts)h=propose(h,row.request);
 assert.deepEqual(saved,h,'fixture replay mismatch');
 return h;
}
function commit(store,r){
 const raw=store.read(),h=verified(raw),old=h.receipts.find(x=>x.request.id===r.id);
 if(old){assert.deepEqual(old.request,r,'divergent retry');return old.result;}
 const n=propose(h,r);assert(store.compareAndSwap(raw,JSON.stringify(n)),'stale CAS');
 return n.receipts.at(-1).result;
}
// A history snapshot, not an append-on-ack handler. Only verified persisted rows.
function published(store){
 const h=verified(store.read());
 return h.receipts.map(row=>{
  const passage=previewContactDrillNarrative(row.result);assert.ok(passage);
  return {key:JSON.stringify([h.world_id,h.epoch_id,h.actor_id,row.request.id]),passage};
 });
}
function disposable(fn){
 const dir=mkdtempSync(join(tmpdir(),'godseed-narrative-publication-')),path=join(dir,'world.db');let store;
 const open=(mode='open')=>{store?.close();store=openDurableWorldStore(path,{mode,identity});};
 try{open('create');assert(store.compareAndSwap(null,JSON.stringify(initial())));fn({path,open,get store(){return store;},head:()=>verified(store.read()),act:(id,kind)=>commit(store,request(verified(store.read()),id,kind))});}
 finally{store?.close();rmSync(dir,{recursive:true,force:true});}
}
const unlockNotice='Technique available: Release Bias.';
const unlockCount=rows=>rows.filter(x=>x.passage.notices.includes(unlockNotice)).length;
test('SQL rollback at mastery unlock cannot publish; lost acknowledgement and reopen recover one passage',()=>disposable(ctx=>{
 for(let i=0;i<19;i++)ctx.act('D'+i);
 const raw=ctx.store.read(),prior=published(ctx.store),req=request(ctx.head(),'D19');
 assert.equal(prior.length,19);assert.equal(unlockCount(prior),0);
 // A computed stage can contain the unlock even though it has not committed.
 const staged=propose(ctx.head(),req).receipts.at(-1).result;
 assert.deepEqual(staged.newlyAvailable,['AB-00001-N02']);
 assert.deepEqual(published(ctx.store),prior);
 const db=new DatabaseSync(ctx.path);
 try{
  db.exec("CREATE TRIGGER deny_unlock BEFORE UPDATE ON world_record BEGIN SELECT RAISE(ABORT,'fixture rollback'); END;");
  assert.throws(()=>commit(ctx.store,req),/fixture rollback/);
  assert.equal(ctx.store.read(),raw);assert.deepEqual(published(ctx.store),prior);
  db.exec('DROP TRIGGER deny_unlock');
 }finally{db.close();}
 // Commit succeeds; simulate a lost acknowledgement by not publishing until reopen.
 commit(ctx.store,req);const committed=ctx.store.read();ctx.open();
 assert.equal(ctx.store.read(),committed);
 const restored=published(ctx.store);assert.equal(restored.length,20);assert.equal(unlockCount(restored),1);
 assert.deepEqual(restored.slice(0,19),prior);assert.equal(new Set(restored.map(x=>x.key)).size,20);
 assert.deepEqual(commit(ctx.store,req),staged);assert.equal(ctx.store.read(),committed);
 assert.deepEqual(published(ctx.store),restored);
 assert.throws(()=>commit(ctx.store,{...req,kind:'empty'}),/divergent retry/);
 assert.deepEqual(published(ctx.store),restored);
}));
test('stale SQLite CAS cannot publish a losing staged result; zero-credit retry remains inert',()=>disposable(ctx=>{
 const raw=ctx.store.read(),loser=propose(ctx.head(),request(ctx.head(),'LOSE'));
 const winner=openDurableWorldStore(ctx.path,{identity});
 try{commit(winner,request(verified(winner.read()),'WIN','empty'));assert.equal(ctx.store.compareAndSwap(raw,JSON.stringify(loser)),false);}
 finally{winner.close();}
 const saved=ctx.store.read(),view=published(ctx.store),r=ctx.head().receipts[0].request;
 assert.equal(view.length,1);assert.equal(JSON.parse(view[0].key).at(-1),'WIN');
 assert.equal(view[0].passage.variant_id,'contact-drill.completed_no_qualifying_evidence');
 assert.deepEqual(view[0].passage.notices,[]);
 assert.equal(commit(ctx.store,r).masteryDelta,0);assert.equal(ctx.store.read(),saved);
 ctx.open();assert.deepEqual(published(ctx.store),view);
}));
test('storage digest alone cannot authorize fabricated unlock or revised historical text',()=>{
 for(const tamper of [h=>h.receipts[0].result.newlyAvailable.push('AB-00001-N02'),h=>h.receipts[0].result.outcome='completed_partial'])disposable(ctx=>{
  ctx.act('D0');const raw=ctx.store.read(),n=propose(ctx.head(),request(ctx.head(),'D1'));
  tamper(n);assert(ctx.store.compareAndSwap(raw,JSON.stringify(n)));ctx.open();
  const bytes=ctx.store.read();assert.throws(()=>published(ctx.store),/fixture replay mismatch/);assert.equal(ctx.store.read(),bytes);
 });
});
