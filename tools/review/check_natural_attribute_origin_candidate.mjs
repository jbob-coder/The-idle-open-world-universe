import test from 'node:test';
import assert from 'node:assert/strict';
import {bindNaturalAttributeOriginCandidate as bind,NATURAL_ATTRIBUTE_IDS as ids,
 NATURAL_DEFINITIONS,NATURAL_ORIGIN_FORMAT} from './natural_attribute_origin_candidate.mjs';
function fixture(actor='FIX-P',revision=5){
 const anchor={origin_id:'ORIGIN-1',world_id:'M1A-FIX',epoch_id:'E1',actor_id:actor,revision,
  now_ms:63924365100000,checkpoint_digest:'a'.repeat(64),definitions_version:NATURAL_DEFINITIONS,
  policy_version:'synthetic-review-only'};
 const attributes=Object.fromEntries(ids.map((k,i)=>[k,{value:i%21,evidence_id:'E-'+i}]));
 const origin={format:NATURAL_ORIGIN_FORMAT,...anchor,attributes};
 const evidence=new Map(ids.map(k=>[attributes[k].evidence_id,{...anchor,...attributes[k],attribute_id:k,
  source_event_id:'SOURCE-1',source_kind:'authored_baseline',source_ms:anchor.now_ms}]));
 return {anchor,origin,evidence,resolve:id=>evidence.get(id)};
}
const run=f=>bind(f.anchor,f.origin,f.resolve);
test('one contract for player and NPC, explicit evidence and individual values',()=>{
 for(const actor of ['FIX-P','NPC-0001']){
  const f=fixture(actor),x=run(f);
  assert.ok(x);assert.equal(x.actor_id,actor);assert.equal(Object.keys(x.natural_values).length,28);
  assert.equal(x.natural_values.strength,0);assert.equal(x.natural_values.negotiation,5);
  assert.equal(x.attestations.length,28);assert.equal(new Set(x.attestations.map(v=>v.evidence_id)).size,28);
  assert.ok(Object.isFrozen(x)&&Object.isFrozen(x.natural_values)&&Object.isFrozen(x.attestations));
  assert.equal(Object.hasOwn(x,'health'),false);assert.equal(Object.hasOwn(x,'effective_values'),false);
 }
});
test('unknown and incomplete never become zero or eight',()=>{
 for(const v of [null,undefined,NaN,Infinity,'8',-1,21,7.5]){
  const f=fixture();f.origin.attributes.strength.value=v;assert.equal(run(f),null);
 }
 const f=fixture();delete f.origin.attributes.balance;assert.equal(run(f),null);
 const g=fixture();g.evidence.delete('E-0');assert.equal(run(g),null);
});
test('foreign world, epoch, actor, revision, time, digest, definition or policy rejected',()=>{
 for(const [k,v] of Object.entries({origin_id:'OTHER',world_id:'OTHER',epoch_id:'E2',actor_id:'NPC-0002',
 revision:6,now_ms:1,checkpoint_digest:'b'.repeat(64),definitions_version:'other',policy_version:'other'})){
  const f=fixture();f.origin[k]=v;assert.equal(run(f),null);
  const g=fixture();g.evidence.get('E-0')[k]=v;assert.equal(run(g),null);
 }
});
test('source evidence cannot be reassigned, forged by value substitution or duplicated',()=>{
 for(const [k,v] of Object.entries({attribute_id:'balance',value:8,evidence_id:'OTHER',
 source_event_id:'',source_kind:'untrusted',source_ms:63924365100001})){
  const f=fixture();f.evidence.get('E-0')[k]=v;assert.equal(run(f),null);
 }
 const g=fixture();g.origin.attributes.agility.evidence_id='E-0';assert.equal(run(g),null);
 const h=fixture();h.origin.attributes.strength.value=8;assert.equal(run(h),null);
});
test('strict natural-only schema rejects age, HP, effective and mastery contamination',()=>{
 for(const k of ['age','birth_date','effective_strength','health','field_mastery','superhuman']){
  const f=fixture();f.origin[k]=1;assert.equal(run(f),null);
  const g=fixture();g.origin.attributes[k]={value:1,evidence_id:'EXTRA'};assert.equal(run(g),null);
 }
 const f=fixture();f.origin.attributes.strength.age=17;assert.equal(run(f),null);
});
test('malformed accessors, inherited, symbols and non-enumerable fields rejected',()=>{
 const f=fixture();let called=false;
 Object.defineProperty(f.origin.attributes.strength,'value',{get(){called=true;return 0},enumerable:true});
 assert.equal(run(f),null);assert.equal(called,false);
 const g=fixture();g.origin.attributes.strength=Object.create(g.origin.attributes.strength);assert.equal(run(g),null);
 const h=fixture();h.origin.attributes.strength[Symbol('extra')]=1;assert.equal(run(h),null);
 const i=fixture();Object.defineProperty(i.origin.attributes.strength,'extra',{value:1});assert.equal(run(i),null);
});
test('trusted resolver failure or unknown origin fails closed',()=>{
 const f=fixture();assert.equal(bind(f.anchor,f.origin,()=>{throw Error('offline')}),null);
 assert.equal(bind(f.anchor,f.origin,()=>null),null);assert.equal(bind(f.anchor,f.origin,null),null);
 assert.equal(bind(null,f.origin,f.resolve),null);assert.equal(bind(f.anchor,null,f.resolve),null);
});
test('bound records detached from later source changes and mutation during resolution',()=>{
 const f=fixture();const x=run(f);f.anchor.actor_id='OTHER';f.origin.attributes.strength.value=8;
 f.evidence.get('E-0').source_event_id='CHANGED';assert.equal(x.actor_id,'FIX-P');
 assert.equal(x.natural_values.strength,0);assert.equal(x.attestations[0].source_event_id,'SOURCE-1');
 const g=fixture(),resolver=g.resolve;
 const y=bind(g.anchor,g.origin,id=>{g.origin.attributes.balance.value=20;return resolver(id)});
 assert.equal(y.natural_values.balance,8);
});
test('known alternative evidence kinds and time boundaries',()=>{
 const f=fixture('NPC-0001',0);f.anchor.now_ms=0;f.origin.now_ms=0;
 for(const r of f.evidence.values()){r.now_ms=0;r.source_ms=0;r.source_kind='generated_baseline'}
 assert.ok(run(f));for(const r of f.evidence.values())r.source_kind='validated_non_age_migration';
 assert.ok(run(f));
 for(const time of [-1,315537897600000,1.5]){
  const g=fixture();g.anchor.now_ms=time;g.origin.now_ms=time;assert.equal(run(g),null);
 }
});
