import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRpgHandcartReview} from './rpg_handcart_review.mjs';
import {createH1HealthReview} from './h1_health_review.mjs';
import {openNaturalBalance,NATURAL_ATTRIBUTE_IDS} from './b2_training.mjs';
import {createPilotMasteryReview} from './pilot_mastery_review.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const catalog=load('../data/abilities/contact_bias_playtest_catalog_v01.review.json'),policy=load('../data/abilities/contact_bias_playtest_mastery_v01.review.json'),health=createH1HealthReview(load('../data/health/h1_synthetic_policy.review.json')),mastery=createPilotMasteryReview(policy);
const review=createRpgHandcartReview({catalog,policy,health,review:'RPG-handcart-review-v1'});
function setup(strength=8,balance=8,awakened=true,now=100000){
 const w={world_id:'M1A-FIX',epoch_id:'E-CART',revision:0,now_ms:now,player:{actor_id:'FIX-P',location_id:'LOC-0006',transit:null}};
 const initial_values=Object.fromEntries(NATURAL_ATTRIBUTE_IDS.map(id=>[id,8]));Object.assign(initial_values,{strength,balance,intelligence:20});
 w.natural_balance=openNaturalBalance(w,{version:8,policy_id:'NATURAL-STRENGTH-PRACTICE-REVIEW',initial_value:balance,sessions_per_point:2,initial_values,walking_rates_mm_per_s:Array.from({length:21},(_,i)=>i===0?0:1000),controlled_strike_min:{quick_agility:8,heavy_balance:8},hp_recovery_periods_ms:Array.from({length:21},(_,i)=>i===0?0:60000),endurance_conditioning_ms_per_point:120000,strength_sessions_per_point:2});
 w.health=health.open(w,[{actor_id:'FIX-P',current_hp:10,max_hp:10,initialization_id:'INIT-P'}]);
 w.awakening={acquisition:{world:w.world_id,epoch:w.epoch_id,revision:w.revision,actors:{'FIX-P':{core:awakened?'AB-00001':null,potential:awakened?'E':null}}},awakenedAtMs:awakened?now-1000:null,masteryHistory:[],progression:awakened?mastery.replay('AB-00001','E',[],{awakenedAtMs:now-1000,asOfMs:now}):null};
 return {w,s:review.open(w)};
}
const contact=w=>({actorId:'FIX-P',contactId:'CART-1-C',surfaceId:'FIX-CART-HANDLE',directionId:'FIX-CART-D',solid:true,controllable:true,maintained:true,normalLoadPresent:true,areaMm2:1000,baseCoefficientPermille:500,heldMs:5000,startMs:w.now_ms,endMs:w.now_ms+5000});
const act=(x,row,patch={})=>review.advance(x.w,x.s,{row_id:row,command_id:'CART-1',end_ms:x.w.now_ms+5000,contact:row.includes('GRIP')?contact(x.w):null,...patch});
const head=(x,r)=>({...x.w,revision:r.revision,now_ms:r.end_ms});
test('same incident: relevant current stats and actual Grip modifier change outcome',()=>{
 for(const [strength,balance,row,expected] of [[6,8,'INCIDENT_CLEAR','failed_actual'],[8,8,'INCIDENT_CLEAR','failed_actual'],[7,8,'INCIDENT_GRIP_CLEAR','failed_actual'],[8,8,'INCIDENT_GRIP_CLEAR','completed'],[12,8,'INCIDENT_CLEAR','completed'],[20,6,'INCIDENT_GRIP_CLEAR','failed_actual']]){
  const x=setup(strength,balance),before=JSON.stringify(x),r=act(x,row);
  assert.equal(r.outcome.outcome,expected);assert.equal(r.state.passage,expected==='completed'?'clear':'partly_obstructed');
  assert.equal(JSON.stringify(x),before);assert.deepEqual(act(JSON.parse(before),row),r);
  assert.equal(r.private_resolution.traction_index,strength*(row.includes('GRIP')?700:500));
  assert.equal(r.masteryPatch?.mastery_delta??0,row.includes('GRIP')?20000:0);
  assert.equal(review.choices(head(x,r),r.state).length,0);assert.equal(review.project(head(x,r),r.state).outcome,expected);
 }
});
test('opposing and neutral outcomes; no job, money or fabricated alignment',()=>{
 const x=setup(),a=act(x,'INCIDENT_WEDGE'),b=act(x,'INCIDENT_DECLINE'),c=act(x,'INCIDENT_GRIP_WEDGE');
 assert.deepEqual(a.outcome,{intent:'obstruct',outcome:'completed',passage:'fully_obstructed'});
 assert.deepEqual(b.outcome,{intent:'decline',outcome:'declined',passage:'partly_obstructed'});
 assert.deepEqual(c.outcome,a.outcome);assert.equal(c.masteryPatch.mastery_delta,20000);
 assert.equal(a.masteryPatch,null);assert.equal(b.masteryPatch,null);
 assert.equal(review.project({...head(x,b),player:{...x.w.player,location_id:'LOC-0003'}},b.state),null);
 assert.equal(Object.hasOwn(a,'economy'),false);assert.equal(Object.hasOwn(a.outcome,'alignment'),false);
 const unawakened=setup(12,8,false);assert.deepEqual(review.choices(unawakened.w,unawakened.s).map(c=>c.row_id),['INCIDENT_CLEAR','INCIDENT_WEDGE','INCIDENT_DECLINE']);
 assert.throws(()=>act(unawakened,'INCIDENT_GRIP_CLEAR'));assert.equal(act(unawakened,'INCIDENT_CLEAR').outcome.outcome,'completed');
});
test('contact, locality, scope, replay, shared daily budget and midnight',()=>{
 const x=setup(),before=JSON.stringify(x);
 for(const p of [{surfaceId:'OTHER'},{contactId:'OTHER'},{directionId:'OTHER'},{maintained:false},{normalLoadPresent:false},{baseCoefficientPermille:900},{heldMs:4000},{actorId:'FIX-W'}]){
  assert.throws(()=>act(x,'INCIDENT_GRIP_CLEAR',{contact:{...contact(x.w),...p}}));assert.equal(JSON.stringify(x),before);
 }
 assert.throws(()=>act(x,'INCIDENT_CLEAR',{contact:contact(x.w)}));
 assert.throws(()=>act(x,'INCIDENT_GRIP_CLEAR',{end_ms:x.w.now_ms+6000}));
 assert.throws(()=>act({...x,w:{...x.w,epoch_id:'OTHER'}},'INCIDENT_CLEAR'));
 assert.equal(review.choices({...x.w,player:{...x.w.player,transit:{}}},x.s).length,0);
 const broken=JSON.parse(before);broken.w.awakening.progression.core=100;assert.throws(()=>act(broken,'INCIDENT_GRIP_CLEAR'));
 const r=act(x,'INCIDENT_GRIP_CLEAR');assert.throws(()=>review.advance(head(x,r),r.state,{row_id:'INCIDENT_GRIP_CLEAR',command_id:'CART-1',end_ms:r.end_ms+5000,contact:null}));
 const bad=JSON.parse(JSON.stringify(r.state));bad.passage='fully_obstructed';assert.throws(()=>review.project(head(x,r),bad));
 const midnight=setup(8,8,true,86400000-2000),z=act(midnight,'INCIDENT_GRIP_CLEAR');assert.equal(z.masteryPatch.masteryHistory.length,2);assert.equal(z.masteryPatch.mastery_delta,20000);assert.equal(z.masteryPatch.masteryHistory[0].end,86400000);
 const tired=setup(8,8,true,2000000),a=tired.w.awakening;
 a.awakenedAtMs=1000;a.masteryHistory=[{id:'EARLIER',technique:'AB-00001-N01',dayStart:0,start:1000,end:1801000}];a.progression=mastery.replay('AB-00001','E',a.masteryHistory,{awakenedAtMs:a.awakenedAtMs,asOfMs:tired.w.now_ms});
 assert.equal(act(tired,'INCIDENT_GRIP_CLEAR').masteryPatch.mastery_delta,10000);
});

test('restoration preserves the original result, is local, once-only and gives no mastery',()=>{
 const x=setup(8,8,false),wedge=act(x,'INCIDENT_WEDGE');
 const w={...head(x,wedge),health:health.advance(x.w,x.w.health,{end_ms:wedge.end_ms,eligible:[{actor_id:'FIX-P',allowed:true}],damage:[]}).state};
 const before=JSON.stringify(wedge.state);
 assert.deepEqual(review.choices(w,wedge.state).map(c=>c.row_id),['CART_RELEASE_WEDGE']);
 assert.equal(review.choices({...w,player:{...w.player,location_id:'LOC-0005'}},wedge.state).length,0);
 assert.throws(()=>act({w:x.w,s:x.s},'CART_RELEASE_WEDGE'));
 assert.throws(()=>act({w,s:wedge.state},'CART_RELEASE_WEDGE',{contact:contact(w)}));
 const restore=act({w,s:wedge.state},'CART_RELEASE_WEDGE',{command_id:'RESTORE-1'});
 assert.equal(JSON.stringify(wedge.state),before);assert.equal(restore.masteryPatch,null);assert.equal(restore.state.passage,'partly_obstructed');
 assert.deepEqual(restore.state.result,wedge.state.result);assert.deepEqual(restore.state.facts,wedge.state.facts);
 const after=head({w},restore);
 assert.equal(review.choices(after,restore.state).length,0);assert.equal(review.project(after,restore.state).passage,'partly_obstructed');
 assert.throws(()=>act({w:after,s:restore.state},'CART_RELEASE_WEDGE'));
 for(const patch of [{revision:wedge.revision},{start_ms:wedge.end_ms-1},{end_ms:restore.end_ms+1},{evidence_id:'FAKE'}]){
  const forged=JSON.parse(JSON.stringify(restore.state));Object.assign(forged.restoration,patch);assert.throws(()=>review.project(after,forged));
 }
});
