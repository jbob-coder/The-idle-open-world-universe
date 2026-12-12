import test from 'node:test';
import assert from 'node:assert/strict';
import {validateM1aScopedReceipt} from './narrative_player_flow.mjs';
import {clockContentVersion,m2Duration,isDrillRow,validEchoScopedReceipt} from './b2_m2_receipt_contract.mjs';
import {resolveNovelPassage} from '../mobile/b2_novel.mjs';
const copy=x=>JSON.parse(JSON.stringify(x));
const binding=r=>({command_id:r.command_id,choice_id:r.source_choice_id,row_id:r.source_row_id,world_id:r.world_id,epoch_id:r.epoch_id,actor_id:r.actor_id,actor_visible_revision:0,prepared_ms:r.start_ms});
const base=(row,e,facts=[])=>({receipt_id:'R',command_id:'C',world_id:'M1A-FIX',epoch_id:'ECHO-REVIEW',actor_id:'FIX-P',source_choice_id:row+'-0',source_row_id:row,start_ms:86400000,end_ms:86400000+(m2Duration(row)??5000),outcome:'completed',visible_event_ids:['EV'],observed_facts:facts,own_effects:[e],visible_counterparty_response:null,activity_view:null,resulting_public_head:{actor_visible_revision:1},content_version:clockContentVersion(row)});
function practice(row='TRAIN_ECHO_NEAR',none=false){
 const technique={TRAIN_ECHO_NEAR:'AB-00002-N01',TRAIN_ECHO_SEPARATED:'AB-00002-N02',TRAIN_ECHO_NEAR_2:'AB-00002-N03'}[row];
 const estimates=none?[]:[{distanceMm:1020,uncertaintyMm:row==='TRAIN_ECHO_NEAR_2'?150:300},...(row==='TRAIN_ECHO_SEPARATED'?[{distanceMm:2040,uncertaintyMm:300}]:[])];
 return base(row,{kind:'echo_drill_review',technique_id:technique,qualifying_ms:none?0:30000,mastery_delta:none?0:120000,unlocked:[],measurements:Array.from({length:6},(_,slot)=>({slot,start_ms:86400000+slot*10000,end_ms:86405000+slot*10000,estimates:copy(estimates),unresolved:false}))});
}
const render=r=>resolveNovelPassage({receipt_bytes:JSON.stringify(r),text:'fallback'});
const verify=r=>{assert.equal(validEchoScopedReceipt(r),true);assert.deepEqual(validateM1aScopedReceipt(r,binding(r)),r);assert.ok(render(r).variant_id);};
test('new versions, own acquisition and all technique variants',()=>{
 const inspect=base('M2_ECHO_INSPECT',{kind:'inspected',fragment:'ECHO-REVIEW-FRAGMENT'},[{fact_id:'F',source_id:'EV',as_of_ms:86405000,text:'Echo Census; potential rank E.',certainty:'observed'}]);
 const claim=base('M2_ECHO_CLAIM',{kind:'claim',fragment:'ECHO-REVIEW-FRAGMENT'});
 const awaken=base('M2_ECHO_ACTIVATE',{kind:'awakened',fragment:'ECHO-REVIEW-FRAGMENT',core:'AB-00002',potential:'E',basicUnderstanding:true});
 for(const r of [inspect,claim,awaken,practice(),practice('TRAIN_ECHO_SEPARATED'),practice('TRAIN_ECHO_NEAR_2'),practice('TRAIN_ECHO_NEAR',true)])verify(r);
 assert.ok(render(awaken).text.includes('Echo Census'));assert.ok(render(awaken).text.includes('power is spent'));assert.ok(render(practice()).text.includes('1020 mm'));assert.ok(render(practice('TRAIN_ECHO_NEAR',true)).text.includes('No resolvable return'));assert.ok(!isDrillRow('TRAIN_ECHO_NEAR'));
});
test('malformed, private, wrong version, wrong technique and fabricated credit denied',()=>{
 const cases=[
 r=>r.epoch_id='OTHER',r=>r.content_version='m1a-demo-v1',r=>r.own_effects[0].technique_id='AB-00001-N01',r=>r.own_effects[0].mastery_delta=120001,r=>r.own_effects[0].qualifying_ms=0,
 r=>r.own_effects[0].measurements[0].estimates[0].targetId='SECRET',r=>r.own_effects[0].measurements[0].estimates[0].distanceMm=3001,r=>r.own_effects[0].measurements[0].estimates[0].uncertaintyMm=150,
 r=>r.own_effects[0].measurements[0].slot=1,r=>r.own_effects[0].measurements[0].end_ms+=1,r=>r.own_effects[0].measurements.pop(),r=>r.own_effects[0].unlocked=['AB-00001-N02'],
 r=>r.own_effects[0].unlocked=['AB-00002-N02','AB-00002-N02'],r=>r.end_ms+=1,r=>r.activity_view={remaining_mm:1},r=>r.visible_counterparty_response={source_id:'X',text:'false'},r=>r.own_effects[0].measurements[0].estimates.push({distanceMm:2040,uncertaintyMm:300})
 ];
 for(const mutate of cases){const r=practice();mutate(r);assert.equal(validEchoScopedReceipt(r),false);assert.throws(()=>validateM1aScopedReceipt(r,binding(r)));assert.equal(render(r).variant_id,null);}
 const r=practice('TRAIN_ECHO_NEAR',true);r.own_effects[0].unlocked=['AB-00002-N02'];assert.equal(validEchoScopedReceipt(r),false);
 const wrong=base('M2_ECHO_ACTIVATE',{kind:'awakened',fragment:'ECHO-REVIEW-FRAGMENT',core:'AB-00001',potential:'E',basicUnderstanding:true});assert.throws(()=>validateM1aScopedReceipt(wrong,binding(wrong)));
 const bad=practice();bad.source_row_id='WAIT';bad.source_choice_id='WAIT-0';bad.content_version='m1a-demo-v1';assert.throws(()=>validateM1aScopedReceipt(bad,binding(bad)));
});
test('historic Contact Bias activation and row version unchanged',()=>{
 const r=base('M2_ACTIVATE',{kind:'awakened',fragment:'M2-REVIEW-FRAGMENT-01',core:'AB-00001',potential:'E',basicUnderstanding:true});
 assert.equal(r.content_version,'m2-awakening-review-v1');assert.deepEqual(validateM1aScopedReceipt(r,binding(r)),r);assert.equal(render(r).variant_id,'M2-METEORITE-ACTIVATE-01');assert.ok(render(r).text.includes('Contact Bias'));
 assert.equal(clockContentVersion('TRAIN_CONTACT_BIAS'),'m2-contact-drill-review-v1');assert.equal(m2Duration('TRAIN_CONTACT_BIAS'),60000);
 assert.equal(clockContentVersion('TRAIN_RELEASE_BIAS'),'m2-contact-technique-review-v1');assert.equal(clockContentVersion('WAIT'),'m1a-demo-v1');
});
