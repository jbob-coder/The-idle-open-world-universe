// Regression for the real ability adapter -> Character selector.
// Disposable review only. No Android activation, storage migration or gameplay changes.
// Source verified at af0b3c799596cf1a2de309631819eef703304bcc.
// Ten equivalent assertions passed in V8 using 14 fetched repository modules;
// ESM imports/exports adapted there. This Node runner itself is not yet executed.
// Full gateway/session assembly hit the tool-call limit; native/device acceptance pending.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createB2AwakeningReview} from './b2_awakening_review.mjs';
import {createCoreAcquisitionReview} from '../docs/qa/core_acquisition_review.mjs';
import {toTick} from './world_calendar.mjs';
import {STATUS_PINS} from './b2_verified_ability_page.mjs';
import {selectM2AbilityPageReview} from './m2_ability_status_presentation.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
test('Contact Bias acquisition and mastery reach Character without foreign or stale data',()=>{
 const a=createB2AwakeningReview({
  definition:load('../data/abilities/meteorite_encounter_v01.review.json'),
  catalog:load('../data/abilities/pilot_owner_rules_v03.review.json'),
  policy:load('../data/abilities/pilot_mastery_calibration_v01.review.json'),
  createAcquisition:createCoreAcquisitionReview,masteryReview:true,statusReviewPins:STATUS_PINS});
 let w={world_id:'M1A-FIX',epoch_id:'NATIVE-REVIEW',revision:0,now_ms:toTick({year:2026,month:9,day:7,hour:8,minute:0,second:0,millisecond:0}),player:{actor_id:'FIX-P',location_id:'LOC-0002',transit:null}},s=a.open(w);
 const step=(row,ms=5000)=>{const t=a.advance(w,s,row,'NATIVE-'+w.revision,w.now_ms+ms);w={...w,revision:w.revision+1,now_ms:w.now_ms+ms};s=t.state;};
 const view=()=>({worldId:w.world_id,epochId:w.epoch_id,actor:w.player.actor_id,revision:w.revision,abilityStatus:a.status(w,s)});
 const page=()=>selectM2AbilityPageReview(view());
 assert.ok(page().title==='Not awakened'&&page().rows.length===0);
 step('M2_INSPECT');step('M2_CLAIM');
 assert.equal(page().title,'Not awakened');
 step('M2_ACTIVATE');
 let p=page();
 assert.ok(p.title==='Contact Bias'&&p.rows.length===3);
 assert.equal(p.rows[0].status,'Available');
 assert.ok(p.rows.slice(1).every(x=>x.status.startsWith('Locked')));
 w={...w,player:{...w.player,location_id:'LOC-0001'}};
 for(let i=0;i<20;i++)step('TRAIN_CONTACT_BIAS',60000);
 p=page();
 assert.equal(p.rows.find(x=>x.title.startsWith('Release Bias'))?.status,'Available');
 const v=view();
 assert.equal(selectM2AbilityPageReview({...v,revision:v.revision+1}),null);
 assert.equal(selectM2AbilityPageReview({...v,actor:'OTHER'}),null);
 assert.equal(selectM2AbilityPageReview(v,{pending:true}),null);
 assert.equal(selectM2AbilityPageReview(v,{busy:true}),null);
});
