import test from 'node:test';
import assert from 'node:assert/strict';
import {validInterventionReceipt,interventionVersion,interventionNarration} from './rpg_intervention_receipt.mjs';
import {clockContentVersion} from './b2_m2_receipt_contract.mjs';
import {validateM1aScopedReceipt} from './narrative_player_flow.mjs';
import {resolveNovelPassage} from '../mobile/b2_novel.mjs';
const epoch='E-0123456789abcdef0123456789abcdef';
const receipt=(action,status,windows,own_hp_lost=0,subject_harmed=false,subject_incapacitated=false)=>({receipt_id:'R-1',command_id:'C-1',world_id:'M1A-FIX',epoch_id:epoch,actor_id:'FIX-P',source_choice_id:action+'-0',source_row_id:action,start_ms:86400000,end_ms:86405000,outcome:'completed',visible_event_ids:['EV-1'],observed_facts:[],own_effects:[{kind:'protective_intervention',action,status,windows,own_hp_lost,subject_harmed,subject_incapacitated}],visible_counterparty_response:null,activity_view:null,resulting_public_head:{actor_visible_revision:1},content_version:interventionVersion});
const binding=r=>({command_id:r.command_id,choice_id:r.source_choice_id,row_id:r.source_row_id,world_id:r.world_id,epoch_id:r.epoch_id,actor_id:r.actor_id,actor_visible_revision:0,prepared_ms:r.start_ms});
test('intervention receipt is understood by existing scope and novel readers without false success',()=>{
 for(const r of [receipt('INTERVENE_ACCEPT','accepted',0),receipt('INTERVENE_DECLINE','closed',0),receipt('INTERVENE_WITHDRAW','closed',1),receipt('INTERVENE_SHIELD','accepted',1,1),receipt('INTERVENE_SHIELD','completed',2,3),receipt('INTERVENE_SHIELD','closed',2,3),receipt('INTERVENE_WARN','closed',2,0,true),receipt('INTERVENE_GUARD','closed',1,0,true,true)]){
 assert.equal(clockContentVersion(r.source_row_id),interventionVersion);assert.equal(validInterventionReceipt(r,epoch),true);assert.deepEqual(validateM1aScopedReceipt(r,binding(r)),r);const p=resolveNovelPassage({receipt_bytes:JSON.stringify(r),text:'fallback'});assert.equal(p.reason,null);assert.equal(p.text,interventionNarration(r));assert.ok(p.text.startsWith('You '));assert.equal(p.text.includes('protected the worker from both impacts'),r.own_effects[0].status==='completed');
 }
});
test('tampering and fabricated outcome are rejected, legacy dispatch stays fixed',()=>{
 const r=receipt('INTERVENE_WARN','closed',2,0,true);for(const edit of [x=>x.own_effects[0].status='completed',x=>x.own_effects[0].subject_hp=7,x=>x.own_effects[0].subject_harmed=false,x=>x.own_effects[0].own_hp_lost=2,x=>x.end_ms++,x=>x.epoch_id='E1',x=>x.content_version='m1a-demo-v1',x=>x.source_row_id='WAIT',x=>x.visible_counterparty_response={source_id:'FIX-W',text:'Thanks'}]){
 const x=JSON.parse(JSON.stringify(r));edit(x);assert.equal(validInterventionReceipt(x,epoch),false);assert.throws(()=>validateM1aScopedReceipt(x,binding(x)));assert.equal(resolveNovelPassage({receipt_bytes:JSON.stringify(x),text:'fallback'}).variant_id,null);
 }
 assert.equal(clockContentVersion('WAIT'),'m1a-demo-v1');assert.equal(clockContentVersion('INCIDENT_CLEAR'),'rpg-handcart-receipt-v1');assert.equal(clockContentVersion('CLINIC_TREAT_HP'),'b2-clinic-treatment-review-v1');
});
