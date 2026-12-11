// Review-only actual acquisition/mastery stage + existing replay-bound page.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createB2AwakeningReview} from './b2_awakening_review.mjs';
import {createCoreAcquisitionReview} from '../docs/qa/core_acquisition_review.mjs';
import {m2Duration} from './b2_m2_receipt_contract.mjs';
import {toTick} from './world_calendar.mjs';
import {STATUS_PINS} from './b2_verified_ability_page.mjs';
import {selectM2AbilityPageReview} from './m2_ability_status_presentation.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
test('actual awakening and mastery stage supplies scoped, read-only status',()=>{
 const cfg={definition:load('../data/abilities/meteorite_encounter_v01.review.json'),catalog:load('../data/abilities/pilot_owner_rules_v03.review.json'),policy:load('../data/abilities/pilot_mastery_calibration_v01.review.json'),createAcquisition:createCoreAcquisitionReview,masteryReview:true,statusReviewPins:STATUS_PINS};
 const m=createB2AwakeningReview(cfg);
 let w={world_id:'M1A-FIX',epoch_id:'STATUS-REVIEW',revision:0,now_ms:toTick({year:2026,month:9,day:7,hour:8,minute:0,second:0,millisecond:0}),player:{actor_id:'FIX-P',location_id:'LOC-0002',transit:null}},s=m.open(w);
 const step=row=>{const end=w.now_ms+m2Duration(row),result=m.advance(w,s,row,'STATUS-'+w.revision,end);w={...w,now_ms:end,revision:w.revision+1};s=result.state;};
 const status=()=>m.status(w,s);
 const row=id=>status().rows.find(t=>t.id===id);
 assert.equal(createB2AwakeningReview({...cfg,statusReviewPins:null}).status(w,s),null);
 assert.throws(()=>createB2AwakeningReview({...cfg,masteryReview:false}));
 assert.throws(()=>createB2AwakeningReview({...cfg,statusReviewPins:{...STATUS_PINS,policy_blob:'wrong'}}));
 assert.equal(status().title,'Not awakened');assert.deepEqual(status().rows,[]);
 for(const a of ['M2_INSPECT','M2_CLAIM']){step(a);assert.equal(status().title,'Not awakened');}
 step('M2_ACTIVATE');assert.equal(status().potential,'E');assert.equal(status().mastery,'0');
 assert.equal(row('AB-00001-N01').status,'Available');assert.equal(row('AB-00001-N02').status,'Locked — mastery');
 w.player.location_id='LOC-0001';
 for(let i=0;i<20;i++)step('TRAIN_CONTACT_BIAS');
 assert.equal(status().mastery,'10');assert.equal(row('AB-00001-N02').status,'Available');assert.equal(row('AB-00001-N02').mastery,'0');
 step('TRAIN_RELEASE_BIAS');assert.equal(row('AB-00001-N02').mastery,'0 + partial minute');
 const before=JSON.stringify({w,s}),page=status(),view={worldId:w.world_id,epochId:w.epoch_id,actor:w.player.actor_id,revision:w.revision,abilityStatus:page};
 assert.deepEqual(status(),page);assert.equal(JSON.stringify({w,s}),before);
 assert.deepEqual(selectM2AbilityPageReview(view),page);
 assert.equal(selectM2AbilityPageReview(view,{busy:true}),null);assert.equal(selectM2AbilityPageReview(view,{pending:true}),null);
 assert.equal(selectM2AbilityPageReview({...view,revision:view.revision+1}),null);
 assert.throws(()=>m.status({...w,epoch_id:'OTHER'},s));
 const reopened=createB2AwakeningReview(cfg);assert.deepEqual(reopened.status(w,JSON.parse(JSON.stringify(s))),page);
});
