// Design evidence, not an acceptance test for ability gameplay completion.
// Compare existing combat with otherwise identical synthetic ability metadata.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createH1HealthReview} from './h1_health_review.mjs';
import {createM3EncounterReview} from './m3_encounter_review.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const catalog=read('../data/abilities/pilot_owner_rules_v03.review.json');
const core=catalog.abilities.find(a=>a.id==='AB-00001');
const H=createH1HealthReview(read('../data/health/h1_synthetic_policy.review.json'));
const M=createM3EncounterReview(read('../data/combat/m3_sparring_fixture.review.json'),H);
const subjects=[{actor_id:'FIX-P',current_hp:10,max_hp:10,initialization_id:'INIT-P'},{actor_id:'FIX-W',current_hp:10,max_hp:10,initialization_id:'INIT-W'}];
const elig=subjects.map(a=>({actor_id:a.actor_id,allowed:true}));
const variants=[null,{core:core.id,available:[core.root]},{core:core.id,available:core.nodes.map(n=>n.id)}];
function start(ability){
 const world={world_id:'M1A-FIX',epoch_id:'VALUE-REVIEW',revision:0,now_ms:0,player:{actor_id:'FIX-P',location_id:'LOC-0003',transit:null},awakening:{acquisition:{actors:{'FIX-P':{core:ability?.core??null}}},progression:ability?{available:ability.available}:null}};
 return {world,encounter:M.open(world),health:H.open(world,subjects)};
}
function availability(x){return {world_id:x.world.world_id,epoch_id:x.world.epoch_id,revision:x.world.revision,actor_id:'FIX-P',partner_id:'FIX-W',location_id:'LOC-0003',present:true,consented:true,contact_available:true};}
const choices=x=>M.choices(x.world,x.encounter,x.health,availability(x));
function step(x,row){
 const end_ms=x.world.now_ms+5000;
 const r=M.advance(x.world,x.encounter,x.health,{row_id:row,end_ms,availability:availability(x),eligible:elig});
 return {world:{...x.world,revision:x.world.revision+1,now_ms:end_ms},...r};
}
const observable=x=>({choices:choices(x),encounter:x.encounter,health:x.health,ownHealth:x.ownHealth??null,outcome:x.outcome??null});
test('current sparring offers no extra action or changed outcome from Contact Bias metadata',()=>{
 assert.equal(core.name,'Contact Bias');
 const starts=variants.map(start),before=starts.map(x=>JSON.stringify(x));
 const entered=starts.map(x=>step(x,'M3_ENTER'));
 for(let i=1;i<variants.length;i++){assert.deepEqual(observable(starts[i]),observable(starts[0]));assert.deepEqual(observable(entered[i]),observable(entered[0]));}
 assert.deepEqual(choices(entered[0]).map(x=>x.row_id),['M3_WITHDRAW','M3_EXCHANGE','M3_GUARD']);
 for(const row of ['M3_EXCHANGE','M3_GUARD','M3_WITHDRAW']){
  const results=entered.map(x=>step(x,row));
  for(let i=1;i<variants.length;i++)assert.deepEqual(observable(results[i]),observable(results[0]));
 }
 assert.deepEqual(starts.map(x=>JSON.stringify(x)),before);
});
test('existing decisions have actual consequences independent of ability',()=>{
 const x=step(start(variants[2]),'M3_ENTER');
 const hit=step(x,'M3_EXCHANGE'),guard=step(x,'M3_GUARD'),leave=step(x,'M3_WITHDRAW');
 assert.equal(hit.ownHealth.health.current,8);assert.deepEqual(hit.ownHealth.limits,['sprint']);
 assert.equal(hit.health.actors[1].current_hp,9);
 assert.equal(guard.ownHealth.health.current,10);assert.equal(guard.health.actors[1].current_hp,10);
 assert.equal(leave.encounter.ending,'withdrawn');assert.equal(leave.ownHealth.health.current,10);
 assert.equal(step(guard,'M3_GUARD').encounter.ending,'completed');
 assert.equal(step(hit,'M3_GUARD').ownHealth.health.current,8);
});
