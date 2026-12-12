import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createEchoCensusReview,ECHO_ROWS} from './echo_census_review.mjs';
import {nextMasteryDaySlice} from '../docs/qa/m2_mastery_day_slice_review.mjs';
import {CALENDAR_VERSION,fromTick,toTick} from './world_calendar.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const catalog=load('../data/abilities/pilot_owner_rules_v03.review.json'),policy=load('../data/abilities/pilot_mastery_calibration_v01.review.json');
const daySlice=(a,b)=>nextMasteryDaySlice({CALENDAR_VERSION,fromTick,toTick},a,b);
const core='AB-00002',root=core+'-N01',separated=core+'-N02',precision=core+'-N03';
const start=86400000,actor={actorId:'P',coreId:core,rank:'E',awakenedAtMs:start};
const sample=(at=start,returns=[6000])=>({actorId:'P',emissionId:'E-0',startMs:at,endMs:at+5000,speedMmPerSecond:340000,roundTripUs:returns});
const review=()=>createEchoCensusReview(catalog,policy,daySlice);
test('real measurement, bounds, no inferred identity and locked technique',()=>{
 const r=review(),a=r.reference(actor,root,sample(),[]);
 assert.deepEqual(a.estimates,[{distanceMm:1020,uncertaintyMm:300}]);
 assert.deepEqual(Object.keys(a).sort(),['emissionId','estimates','kind','unresolved']);
 assert.deepEqual(r.reference(actor,root,sample(start,[]),[]).estimates,[]);
 assert.deepEqual(r.reference(actor,root,sample(start,[20000]),[]).estimates,[]);
 assert.equal(r.reference(actor,root,sample(start,[6000,6100]),[]).unresolved,true);
 assert.equal(r.reference(actor,root,sample(start,[6000,12000]),[]).estimates.length,1);
 assert.throws(()=>r.reference(actor,separated,sample(),[]));
 assert.throws(()=>r.reference({...actor,coreId:'AB-00001'},root,sample(),[]));
 assert.throws(()=>r.reference(actor,root,{...sample(),actorId:'OTHER'},[]));
 assert.throws(()=>r.reference(actor,root,sample(start,[6000,6000]),[]));
 assert.throws(()=>r.reference(actor,root,sample(start,[5000001]),[]));
 assert.throws(()=>r.reference(actor,root,{...sample(),speedMmPerSecond:0},[]));
 assert.throws(()=>r.reference(actor,root,{...sample(),secret:'target'},[]));
});
const frame=(at,rank='E')=>({worldId:'W',epochId:'EP',actorId:'P',revision:(at-start)/60000,nowMs:at,locationId:'LOC-0001',clock:true,inTransit:false,access:true,actor:{...actor,rank}});
const action=(f,row='TRAIN_ECHO_NEAR')=>({worldId:f.worldId,epochId:f.epochId,actorId:f.actorId,revision:f.revision,commandId:'CMD-'+f.revision,rowId:row,startMs:f.nowMs,endMs:f.nowMs+60000,techniqueId:ECHO_ROWS[row]});
const observations=(a,returns=[6000],meaningful=true)=>Array.from({length:6},(_,slot)=>({slot,meaningful,sample:{...sample(a.startMs+slot*10000,returns),emissionId:a.commandId+'-'+slot}}));
test('one existing mastery model; no return, no qualification, scope and unlocks',()=>{
 const r=review(),f=frame(start),a=action(f),none=r.stage(f,a,observations(a,[]),[]);
 assert.equal(none.qualifyingMs,0);assert.equal(none.masteryDelta,0);assert.equal(none.addedSlices.length,0);
 assert.equal(r.stage(f,a,observations(a,[6000],false),[]).masteryDelta,0);
 assert.throws(()=>r.stage({...f,access:false},a,[],[]));
 assert.throws(()=>r.stage(f,{...a,revision:1},[],[]));
 assert.throws(()=>r.stage(f,action(f,'TRAIN_ECHO_SEPARATED'),[],[]));
 assert.throws(()=>r.stage(f,a,[observations(a)[0],observations(a)[0]],[]));
 const history=[];let at=start,last;
 for(let i=0;i<20;i++){const f=frame(at),a=action(f);last=r.stage(f,a,observations(a),history);assert.equal(last.qualifyingMs,30000);history.push(...last.addedSlices);at=a.endMs;}
 assert.ok(last.mastery.available.includes(separated));assert.equal(last.mastery.core,2400000);
 let f2=frame(at),a2=action(f2,'TRAIN_ECHO_SEPARATED');
 const before=JSON.stringify(history),out=r.stage(f2,a2,observations(a2,[6000,12000]),history);
 assert.equal(out.effects[0].measurement.estimates.length,2);assert.equal(out.mastery.totals[separated],120000);assert.equal(JSON.stringify(history),before);
 assert.deepEqual(review().stage(f2,a2,observations(a2,[6000,12000]),JSON.parse(before)),out);
 // Continue root practice to the 30-minute threshold, retaining the separate credit.
 history.push(...out.addedSlices);at=a2.endMs;
 for(let i=0;i<60&&!last.mastery.available.includes(precision);i++){const f=frame(at),a=action(f);last=r.stage(f,a,observations(a),history);history.push(...last.addedSlices);at=a.endMs;}
 assert.ok(last.mastery.available.includes(precision));
 const precise=r.reference(actor,precision,sample(at),history);
 assert.equal(precise.estimates[0].uncertaintyMm,150);
 assert.throws(()=>r.reference({...actor,rank:'F'},precision,sample(at),history));
});
test('midnight split and interrupted interval',()=>{
 const r=review(),f={...frame(start),nowMs:2*86400000-2000,revision:0},a={...action(f),endMs:f.nowMs+4000};
 const obs={slot:0,meaningful:true,sample:{...sample(f.nowMs),emissionId:a.commandId+'-0',endMs:a.endMs}};
 const out=r.stage(f,a,[obs],[]);
 assert.equal(out.qualifyingMs,4000);assert.equal(out.addedSlices.length,2);
 assert.equal(out.addedSlices[0].end,2*86400000);assert.equal(out.addedSlices[1].dayStart,2*86400000);
 assert.equal(out.masteryDelta,16000);
});
