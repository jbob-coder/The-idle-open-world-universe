import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createH1HealthReview} from './h1_health_review.mjs';
import {createM3EncounterReview} from './m3_encounter_review.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const H=createH1HealthReview(read('../data/health/h1_synthetic_policy.review.json')),M=createM3EncounterReview(read('../data/combat/m3_sparring_fixture.review.json'),H);
const W={world_id:'M1A-FIX',epoch_id:'M3-REVIEW',revision:0,now_ms:0,player:{actor_id:'FIX-P',location_id:'LOC-0003',transit:null}};
const subjects=[{actor_id:'FIX-P',current_hp:10,max_hp:10,initialization_id:'INIT-P'},{actor_id:'FIX-W',current_hp:10,max_hp:10,initialization_id:'INIT-W'}];
const initial=(world=W,people=subjects)=>({world,encounter:M.open(world),health:H.open(world,people)});
const availability=(x,overrides={})=>({world_id:x.world.world_id,epoch_id:x.world.epoch_id,revision:x.world.revision,actor_id:x.world.player.actor_id,partner_id:'FIX-W',location_id:'LOC-0003',present:true,consented:true,contact_available:true,...overrides});
const elig=[{actor_id:'FIX-P',allowed:true},{actor_id:'FIX-W',allowed:true}];
const choices=(x,overrides={})=>M.choices(x.world,x.encounter,x.health,availability(x,overrides)).map(c=>c.row_id);
function step(x,row,ms=5000,overrides={}){const end_ms=x.world.now_ms+ms,r=M.advance(x.world,x.encounter,x.health,{row_id:row,end_ms,availability:availability(x,overrides),eligible:elig});return {world:{...x.world,revision:x.world.revision+1,now_ms:end_ms},...r};}
test('voluntary offer scoped to actual location/consent/contact; selection is inert',()=>{
 const x=initial(),before=JSON.stringify(x);
 assert.deepEqual(choices(x),['M3_ENTER']);assert.deepEqual(choices(x,{consented:false}),[]);assert.deepEqual(choices(x,{present:false}),[]);assert.deepEqual(choices(x,{contact_available:false}),[]);
 assert.deepEqual(choices(initial({...W,player:{...W.player,location_id:'LOC-0001'}})),[]);
 assert.deepEqual(choices(initial({...W,player:{...W.player,transit:{}}})),[]);
 assert.equal(JSON.stringify(x),before);assert.throws(()=>step(x,'M3_EXCHANGE'));assert.throws(()=>step(x,'M3_ENTER',5000,{consented:false}));
 const y=step(x,'WAIT',60000);assert.equal(y.encounter.phase,'offered');assert.equal(y.ownHealth.health.current,10);
});
test('two distinct combat decisions, actual own injury and HP, no private opponent disclosure',()=>{
 const x=initial(),a=step(x,'M3_ENTER');assert.deepEqual(choices(a),['M3_WITHDRAW','M3_EXCHANGE','M3_GUARD']);assert.equal(a.outcome.result,'entered');
 const b=step(a,'M3_EXCHANGE');assert.equal(b.ownHealth.health.current,8);assert.deepEqual(b.ownHealth.limits,['sprint']);assert.equal(b.health.actors[1].current_hp,9);assert.equal(b.outcome.own_hp_lost,2);assert.equal(b.outcome.own_injury_added,true);assert.equal(b.outcome.ending,null);assert.equal(b.ownEffects.length,2);assert(b.ownEffects.every(e=>e.actor_id==='FIX-P'));assert(!JSON.stringify(b.outcome).includes('FIX-W'));
 const c=step(b,'M3_GUARD');assert.equal(c.encounter.ending,'completed');assert.equal(c.outcome.result,'guarded');assert.equal(c.outcome.own_hp_lost,0);assert.equal(c.ownHealth.health.current,8);assert.deepEqual(choices(c),[]);assert.throws(()=>step(c,'M3_ENTER'));
});
test('recovery uses same H1 timeline, no banked HP, separate injury restoration',()=>{
 let x=step(step(step(initial(),'M3_ENTER'),'M3_EXCHANGE'),'M3_GUARD');
 const half=step(x,'WAIT',55000);assert.equal(half.ownHealth.health.current,8);assert.deepEqual(half.ownHealth.limits,['sprint']);
 const minute=step(half,'WAIT',5000);assert.equal(minute.ownHealth.health.current,9);assert.deepEqual(minute.ownHealth.limits,['sprint']);
 const restored=step(minute,'WAIT',60000);assert.equal(restored.ownHealth.health.current,10);assert.deepEqual(restored.ownHealth.limits,[]);assert.equal(restored.health.actors[1].current_hp,10);
 assert.equal(restored.health.through_ms,restored.world.now_ms);assert.equal(restored.encounter.revision,restored.world.revision);
});
test('guard or withdrawal provide non-damage paths; lost consent/contact cannot trap player',()=>{
 const a=step(initial(),'M3_ENTER');assert.throws(()=>step(a,'WAIT'));
 assert.deepEqual(choices(a,{present:false}),['M3_WITHDRAW']);assert.throws(()=>step(a,'M3_EXCHANGE',5000,{contact_available:false}));
 const b=step(a,'M3_WITHDRAW',5000,{present:false});assert.equal(b.encounter.ending,'withdrawn');assert.equal(b.ownHealth.health.current,10);assert.equal(b.health.actors[1].current_hp,10);
 const c=step(step(a,'M3_GUARD'),'M3_GUARD');assert.equal(c.encounter.ending,'completed');assert.equal(c.ownHealth.health.current,10);assert.equal(c.ownHealth.limits.length,0);
});
test('low health prevents damaging exchange; stale scope and invalid intervals reject',()=>{
 const low=initial(W,[{...subjects[0],current_hp:2},subjects[1]]);assert.deepEqual(choices(low),[]);
 const x=initial(),a=step(x,'M3_ENTER'),before=JSON.stringify(a);
 assert.throws(()=>step(a,'M3_EXCHANGE',4999));assert.throws(()=>step(a,'M3_EXCHANGE',5000,{revision:0}));assert.throws(()=>step(a,'M3_EXCHANGE',5000,{epoch_id:'FOREIGN'}));
 assert.throws(()=>M.advance(a.world,x.encounter,a.health,{row_id:'M3_EXCHANGE',end_ms:a.world.now_ms+5000,availability:availability(a),eligible:elig}));assert.equal(JSON.stringify(a),before);
 const b=step(step(a,'M3_EXCHANGE'),'M3_EXCHANGE');assert.equal(b.ownHealth.health.current,6);assert.equal(b.encounter.ending,'completed');
});
test('detached deterministic replay preserves both staged states and own outcome',()=>{
 const a=step(initial(),'M3_ENTER'),b=step(a,'M3_EXCHANGE'),serialized=JSON.parse(JSON.stringify(a));
 assert.deepEqual(step(serialized,'M3_EXCHANGE'),b);
 const replay=step(step(initial(),'M3_ENTER'),'M3_EXCHANGE');assert.deepEqual(replay,b);
 assert.deepEqual(step(JSON.parse(JSON.stringify(b)),'M3_WITHDRAW'),step(b,'M3_WITHDRAW'));
});
