import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createB2EchoPracticeReview,isEchoPracticeRow} from './b2_echo_practice_review.mjs';
import {createB2AwakeningReview} from './b2_awakening_review.mjs';
import {createCoreAcquisitionReview} from '../docs/qa/core_acquisition_review.mjs';
import {STATUS_PINS} from './b2_verified_ability_page.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const catalog=load('../data/abilities/pilot_owner_rules_v03.review.json'),policy=load('../data/abilities/pilot_mastery_calibration_v01.review.json');
const definition=load('../data/abilities/meteorite_encounter_v01.review.json');
const core='AB-00002',row='TRAIN_ECHO_NEAR';
const copy=x=>JSON.parse(JSON.stringify(x));
function fixture({coreId=core,available=()=>true,returns=[6000,12000],observe}={}){
 // Alternate allocation and acoustic samples are synthetic, not approved world data.
 const d=copy(definition);d.initialAllocation.coreId=coreId;
 const base=createB2AwakeningReview({definition:d,catalog,policy,createAcquisition:createCoreAcquisitionReview,masteryReview:true,statusReviewPins:STATUS_PINS});
 const adapter=createB2EchoPracticeReview({base,catalog,policy,available,observe:observe??((f,a)=>Array.from({length:6},(_,slot)=>({slot,meaningful:true,sample:{actorId:f.actorId,emissionId:a.commandId+'-'+slot,startMs:a.startMs+slot*10000,endMs:a.startMs+slot*10000+5000,speedMmPerSecond:340000,roundTripUs:returns}})))});
 let w={world_id:'W',epoch_id:'EP',revision:0,now_ms:86400000,player:{actor_id:'P',location_id:'LOC-0002',transit:null}},s=adapter.open(w);
 const act=(r,ms=5000)=>{const old=JSON.stringify(s),out=adapter.advance(w,s,r,'CMD-'+w.revision,w.now_ms+ms);assert.equal(JSON.stringify(s),old);w={...w,revision:w.revision+1,now_ms:w.now_ms+ms};s=out.state;return out;};
 const home=()=>{act('WAIT');w={...w,player:{...w.player,location_id:'LOC-0001'}};};
 const awaken=()=>{act('M2_INSPECT');act('M2_CLAIM');return act('M2_ACTIVATE');};
 return {adapter,act,home,awaken,world:()=>w,state:()=>s,choices:()=>adapter.choices(w,s),status:()=>adapter.status(w,s)};
}
test('existing acquisition, custody, status and practice unlock',()=>{
 const f=fixture();assert.ok(!f.choices().some(x=>isEchoPracticeRow(x.rowId)));assert.equal(f.status().title,'Not awakened');
 const a=f.awaken();assert.equal(a.effects[0].core,core);assert.equal(f.state().acquisition.fragments[definition.initialAllocation.fragmentId].inert,true);
 assert.equal(f.state().acquisition.fragments[definition.initialAllocation.fragmentId].custodian,'P');assert.equal(f.status().title,'Echo Census');
 assert.equal(f.status().rows.filter(x=>x.status==='Available').length,1);assert.ok(!f.choices().some(x=>isEchoPracticeRow(x.rowId)));
 f.home();assert.deepEqual(f.choices().filter(x=>isEchoPracticeRow(x.rowId)).map(x=>x.rowId),[row]);
 const o=f.act(row,60000);assert.equal(o.effects[0].qualifying_ms,30000);assert.equal(o.effects[0].mastery_delta,120000);
 assert.deepEqual(o.effects[0].measurements[0].estimates,[{distanceMm:1020,uncertaintyMm:300}]);assert.deepEqual(o.facts,[]);
 for(let i=1;i<20;i++)f.act(row,60000);
 assert.ok(f.choices().some(x=>x.rowId==='TRAIN_ECHO_SEPARATED'));assert.equal(f.status().rows.filter(x=>x.status==='Available').length,2);
 assert.equal(f.act('TRAIN_ECHO_SEPARATED',60000).effects[0].measurements[0].estimates.length,2);
 assert.ok(!f.choices().some(x=>x.rowId==='TRAIN_CONTACT_BIAS'));
});
test('no invented return, unavailable observations, wrong scope and locked technique',()=>{
 const f=fixture({returns:[]});f.awaken();f.home();const o=f.act(row,60000);
 assert.equal(o.effects[0].mastery_delta,0);assert.equal(o.effects[0].qualifying_ms,0);assert.deepEqual(o.effects[0].measurements[0].estimates,[]);
 const w=f.world(),s=f.state(),a=f.adapter,old=JSON.stringify(s);
 assert.throws(()=>a.advance(w,s,'TRAIN_ECHO_SEPARATED','X',w.now_ms+60000));
 assert.throws(()=>a.advance(w,s,row,'X',w.now_ms+5000));
 assert.throws(()=>a.advance({...w,revision:w.revision+1},s,row,'X',w.now_ms+60000));
 assert.throws(()=>a.advance({...w,epoch_id:'OTHER'},s,row,'X',w.now_ms+60000));
 assert.throws(()=>a.advance(w,{...s,progression:{...s.progression,core:1}},row,'X',w.now_ms+60000));
 assert.equal(JSON.stringify(s),old);
 const unavailable=fixture({available:()=>false});unavailable.awaken();unavailable.home();assert.ok(!unavailable.choices().some(x=>isEchoPracticeRow(x.rowId)));
 assert.throws(()=>unavailable.act(row,60000));
 const missing=fixture({observe:()=>null});missing.awaken();missing.home();assert.throws(()=>missing.act(row,60000));
});
test('Contact Bias preserved and staged reconstruction deterministic',()=>{
 const c=fixture({coreId:'AB-00001'});c.awaken();c.home();assert.ok(c.choices().some(x=>x.rowId==='TRAIN_CONTACT_BIAS'));assert.ok(!c.choices().some(x=>isEchoPracticeRow(x.rowId)));
 assert.equal(c.act('TRAIN_CONTACT_BIAS',60000).effects[0].kind,'contact_drill');assert.throws(()=>c.act(row,60000));
 const f=fixture();f.awaken();f.home();const w=f.world(),s=f.state(),a=f.adapter;
 const one=a.advance(w,s,row,'REPLAY',w.now_ms+60000),two=fixture().adapter.advance(copy(w),copy(s),row,'REPLAY',w.now_ms+60000);
 assert.deepEqual(one,two);assert.equal(s.masteryHistory.length,0);assert.equal(one.state.acquisition.revision,w.revision+1);
});
