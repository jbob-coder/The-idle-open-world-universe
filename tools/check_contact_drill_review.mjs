// Cross-branch review fixture; actual host receipt/contact admission not tested.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {createContactDrillReview,CONTACT_DRILL_ROW} from './contact_drill_review.mjs';
const read=n=>JSON.parse(readFileSync(new URL('../data/abilities/'+n,import.meta.url),'utf8'));
const catalog=read('pilot_owner_rules_v03.review.json'), policy=read('pilot_mastery_calibration_v01.review.json');
function pin(path,sha){
  const b=readFileSync(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha);return pathToFileURL(path).href;
}
const cal=await import(pin(process.env.GODSEED_CALENDAR_PATH,'0ff8c58a413f2d6dd99de7b41a3efc9fd960e826'));
const {nextMasteryDaySlice}=await import(pin(process.env.GODSEED_DAY_SLICE_PATH,'cec836239c7d74a2ee75a119387a02b94551511b'));
const stage=createContactDrillReview(catalog,policy,(s,e)=>nextMasteryDaySlice(cal,s,e)).stage;
const ROOT='AB-00001-N01',BRANCH='AB-00001-N02',UPGRADE='AB-00001-N03';
const MIN=60000,UNIT=4*MIN,DAY=86400000;
const START=cal.toTick({year:2004,month:2,day:28,hour:12,minute:0,second:0,millisecond:0});
const scope={worldId:'W',epochId:'E',actorId:'A',revision:1};
function fixture(start=START,rank='E',duration=MIN,cmd='C'){
  const frame={...scope,nowMs:start,locationId:'LOC-0001',clock:true,inTransit:false,access:true,limbUsable:true,actor:{actorId:'A',coreId:'AB-00001',rank,awakenedAtMs:0}};
  const action={...scope,commandId:cmd,rowId:CONTACT_DRILL_ROW,startMs:start,endMs:start+duration,techniqueId:ROOT,surfaceId:'S'};
  const pulse=(slot,meaningful=true,heldMs=5000)=>({slot,meaningful,contact:{actorId:'A',contactId:cmd+'-'+slot,surfaceId:'S',directionId:'D',solid:true,controllable:true,maintained:true,normalLoadPresent:true,areaMm2:3000,baseCoefficientPermille:500,heldMs,startMs:start+slot*10000,endMs:start+slot*10000+heldMs}});
  return {frame,action,pulse};
}
function failedAttempt(f,slot,meaningful=true,elapsed=5000){
  const c=f.pulse(slot).contact;
  return {slot,meaningful,attempt:{actorId:c.actorId,contactId:c.contactId,surfaceId:c.surfaceId,directionId:c.directionId,
    solid:true,controllable:true,normalLoadPresent:true,initialContact:true,consciousAttempt:true,areaMm2:c.areaMm2,
    startMs:c.startMs,endMs:c.startMs+elapsed,reason:'control_lost_before_modifier'}};
}
test('full drill derives 30s credit from actual pulses, never resets',()=>{
  const {frame,action,pulse}=fixture(),obs=Array.from({length:6},(_,i)=>pulse(i));
  const r=stage(frame,action,obs,[]);
  assert.equal(r.elapsedMs,MIN);assert.equal(r.qualifyingMs,30000);assert.equal(r.masteryDelta,120000);
  assert.equal(r.outcome,'completed_observed');assert.equal(r.addedSlices.length,6);assert.equal(r.effects.length,6);
  assert(r.effects.every(x=>x.modifier.coefficientPermille===700&&x.modifier.patchMm2===1000));
  assert.deepEqual(r.newlyAvailable,[]);
});
test('partial, unmeaningful and interrupted outcomes are distinct',()=>{
  const f=fixture();let r=stage(f.frame,f.action,[f.pulse(0),f.pulse(1,false)],[]);
  assert.equal(r.qualifyingMs,5000);assert.equal(r.effects.length,2);assert.equal(r.outcome,'completed_partial');
  r=stage(f.frame,f.action,[f.pulse(0,false)],[]);assert.equal(r.masteryDelta,0);assert.equal(r.outcome,'completed_no_qualifying_evidence');
  const g=fixture(START,'E',13000);r=stage(g.frame,g.action,[g.pulse(0),g.pulse(1,true,3000)],[]);
  assert.equal(r.elapsedMs,13000);assert.equal(r.qualifyingMs,8000);assert.equal(r.outcome,'interrupted_observed');
  assert.equal(stage(g.frame,g.action,[],[]).outcome,'interrupted_no_qualifying_evidence');
});
test('only exact scope, row, actor and fixed root are admitted in fixture',()=>{
  const f=fixture();
  for(const patch of [{worldId:'X'},{epochId:'X'},{actorId:'B'},{revision:2},{rowId:'TRAIN_BALANCE'},{techniqueId:BRANCH},{startMs:START+1},{endMs:START+MIN+1},{credit:100}])assert.throws(()=>stage(f.frame,{...f.action,...patch},[],[]));
  for(const patch of [{clock:false},{inTransit:true},{access:false},{limbUsable:false},{locationId:'OTHER'},{actor:{...f.frame.actor,awakenedAtMs:START+1}}])assert.throws(()=>stage({...f.frame,...patch},f.action,[],[]));
});
test('reject overlap, reset-period use, foreign target and fake observation weights',()=>{
  const f=fixture(),p=f.pulse(0);
  for(const obs of [[p,p],[f.pulse(1),p],[{...p,slot:6}],[{...p,meaningful:1}],[{...p,credit:4}],[{...p,contact:{...p.contact,surfaceId:'X'}}],[{...p,contact:{...p.contact,startMs:START+5000,endMs:START+10000}}],[{...p,contact:{...p.contact,maintained:false}}]])assert.throws(()=>stage(f.frame,f.action,obs,[]));
  const g=fixture(START,'E',3000);assert.throws(()=>stage(g.frame,g.action,[g.pulse(0)],[]));
});
test('unlock occurs only in resulting staged delta at exact drill boundary',()=>{
  let history=[],last;
  for(let i=0;i<60;i++){
    const f=fixture(START+i*MIN,'E',MIN,'C'+i);
    last=stage(f.frame,f.action,Array.from({length:6},(_,j)=>f.pulse(j)),history);
    history.push(...last.addedSlices);
    if(i===18)assert.deepEqual(last.newlyAvailable,[]);
    if(i===19)assert.deepEqual(last.newlyAvailable,[BRANCH]);
  }
  assert.equal(last.mastery.core,30*UNIT);assert.deepEqual(last.newlyAvailable,[UPGRADE]);
  const f=fixture(START+60*MIN,'F',MIN,'CF');
  assert.deepEqual(stage(f.frame,f.action,[],history).mastery.available,[ROOT,BRANCH]);
  // Rank is supplied by the trusted acquisition authority, not a mutable player field.
});
test('midnight uses existing day adapter, not device time',()=>{
  const midnight=cal.toTick({year:2004,month:2,day:29,hour:0,minute:0,second:0,millisecond:0});
  const f=fixture(midnight-2500,'E',MIN,'MID'),r=stage(f.frame,f.action,[f.pulse(0)],[]);
  assert.deepEqual(r.addedSlices.map(s=>s.dayStart),[midnight-DAY,midnight]);
  assert.deepEqual(r.addedSlices.map(s=>s.end-s.start),[2500,2500]);assert.equal(r.masteryDelta,20000);
});
test('staging is deterministic, detached and rejects overlap with prior history',()=>{
  const f=fixture(),obs=[f.pulse(0)],before=JSON.stringify([f.frame,f.action,obs]),r=stage(f.frame,f.action,obs,[]);
  assert.deepEqual(r,stage(f.frame,f.action,obs,[]));assert.equal(JSON.stringify([f.frame,f.action,obs]),before);
  assert.throws(()=>stage(f.frame,f.action,obs,r.addedSlices));
  // Zero-credit retries require host command ledger; this function publishes nothing.
});

test('meaningful failed control earns experience without an applied modifier',()=>{
  const f=fixture(), fail=failedAttempt(f,0,true,3000);
  const r=stage(f.frame,f.action,[fail],[]);
  assert.equal(r.qualifyingMs,3000);assert.equal(r.masteryDelta,12000);
  assert.equal(r.outcome,'completed_failed_observed');assert.equal(r.effects.length,0);
  assert.equal(r.failedAttempts.length,1);assert.equal(r.failedAttempts[0].reason,'control_lost_before_modifier');
  assert.equal(r.addedSlices[0].end-r.addedSlices[0].start,3000);
  assert.equal(r.qualifiedFailedMs,3000);assert.equal(r.qualifiedEffectMs,0);
  const g=fixture(START,'E',3000);
  assert.equal(stage(g.frame,g.action,[failedAttempt(g,0,true,3000)],[]).outcome,'interrupted_failed_observed');
});
test('unmeaningful failures earn zero; mixed attempts share one bounded allocation',()=>{
  const f=fixture();const no=stage(f.frame,f.action,[failedAttempt(f,0,false)],[]);
  assert.equal(no.qualifyingMs,0);assert.equal(no.masteryDelta,0);assert.equal(no.failedAttempts.length,1);
  assert.equal(no.outcome,'completed_no_qualifying_evidence');
  const obs=[f.pulse(0),failedAttempt(f,1),f.pulse(2),failedAttempt(f,3),f.pulse(4),failedAttempt(f,5)];
  const r=stage(f.frame,f.action,obs,[]);
  assert.equal(r.qualifyingMs,30000);assert.equal(r.qualifiedEffectMs,15000);assert.equal(r.qualifiedFailedMs,15000);
  assert.equal(r.masteryDelta,120000);assert.equal(r.outcome,'completed_partial');
  assert.equal(r.effects.length,3);assert.equal(r.failedAttempts.length,3);
});
test('failed-attempt evidence must match actor, surface, initial contact and slot time',()=>{
  const f=fixture(),v=failedAttempt(f,0);
  for(const patch of [{actorId:'B'},{surfaceId:'X'},{contactId:'OTHER-0'},{directionId:''},{solid:false},{controllable:false},{normalLoadPresent:false},{initialContact:false},{consciousAttempt:false},{areaMm2:0},{reason:'invented'},{endMs:v.attempt.startMs},{endMs:v.attempt.startMs+5001},{startMs:v.attempt.startMs+5000,endMs:v.attempt.endMs+5000},{modifier:700}]){
    assert.throws(()=>stage(f.frame,f.action,[{...v,attempt:{...v.attempt,...patch}}],[]));
  }
  assert.throws(()=>stage(f.frame,f.action,[v,f.pulse(0)],[]));
  assert.throws(()=>stage(f.frame,f.action,[{...v,contact:f.pulse(0).contact}],[]));
  const short=fixture(START,'E',2000);assert.throws(()=>stage(short.frame,short.action,[failedAttempt(short,0)],[]));
});
test('failed experience respects midnight and daily exhaustion without inventing a gain',()=>{
  const midnight=cal.toTick({year:2004,month:2,day:29,hour:0,minute:0,second:0,millisecond:0});
  const f=fixture(midnight-2500),r=stage(f.frame,f.action,[failedAttempt(f,0)],[]);
  assert.deepEqual(r.addedSlices.map(x=>x.end-x.start),[2500,2500]);assert.equal(r.masteryDelta,20000);assert.equal(r.effects.length,0);
  const dayStart=START-START%DAY, prior=[{id:'prior',technique:ROOT,dayStart,start:START-180*MIN,end:START}];
  const g=fixture(),exhausted=stage(g.frame,g.action,[failedAttempt(g,0)],prior);
  assert.equal(exhausted.qualifyingMs,5000);assert.equal(exhausted.masteryDelta,0);
  assert.equal(exhausted.outcome,'completed_failed_observed');assert.deepEqual(exhausted.newlyAvailable,[]);
});
