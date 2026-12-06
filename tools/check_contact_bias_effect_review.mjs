// Inactive effect arithmetic review. No actual geometry, permission, time or world-state authority.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
const read=name=>JSON.parse(readFileSync(new URL('../data/abilities/'+name,import.meta.url),'utf8'));
const catalog=read('pilot_owner_rules_v03.review.json');
const calibration=read('pilot_mastery_calibration_v01.review.json');
const core=catalog.abilities.find(a=>a.id==='AB-00001');
const rankPolicy=calibration.abilities.find(a=>a.coreId===core.id);
const keys=(o,k)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===[...k].sort().join('|');
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const id=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9._:-]{0,79}$/.test(s);
// Proposed per resolved action boundary, not a finalized gameplay duration.
const MAX_HELD_MS=5000;
function reference(actor,techniqueId,contact){
  assert(keys(actor,['actorId','coreId','rank','unlocked']));
  assert(id(actor.actorId)&&actor.coreId===core.id&&calibration.ranks.includes(actor.rank));
  assert(Array.isArray(actor.unlocked)&&new Set(actor.unlocked).size===actor.unlocked.length&&actor.unlocked.every(id=>core.nodes.some(n=>n.id===id)));
  const n=core.nodes.find(n=>n.id===techniqueId),gate=rankPolicy.techniques.find(n=>n.id===techniqueId);
  assert(n&&gate&&actor.unlocked.includes(techniqueId));
  assert(calibration.ranks.indexOf(actor.rank)>=calibration.ranks.indexOf(gate.minimumPotentialRank));
  assert(n.requires.every(id=>actor.unlocked.includes(id)));
  // These are prevalidated coordinator facts for this calculation ONLY. A true flag
  // here is not proof of real contact. Never accept this object from the player.
  assert(keys(contact,['actorId','contactId','surfaceId','directionId','solid','controllable','maintained','normalLoadPresent','areaMm2','baseCoefficientPermille','heldMs']));
  assert(contact.actorId===actor.actorId&&['contactId','surfaceId','directionId'].every(k=>id(contact[k])));
  assert(contact.solid===true&&contact.controllable===true&&contact.maintained===true&&contact.normalLoadPresent===true);
  assert(nat(contact.areaMm2)&&contact.areaMm2>0&&nat(contact.baseCoefficientPermille)&&nat(contact.heldMs)&&contact.heldMs>0&&contact.heldMs<=MAX_HELD_MS);
  const p=n.parameters;
  assert(p.kind==='traction_bias'&&Number.isSafeInteger(p.deltaPermille)&&nat(p.patchMm2)&&p.patchMm2>0);
  const sum=contact.baseCoefficientPermille+p.deltaPermille;
  assert(Number.isSafeInteger(sum));
  // Explicit saturation at zero; never negative friction. An altered coefficient
  // is not an applied force, momentum, movement, damage or permanent material edit.
  const coefficient=Math.max(0,sum);
  return {kind:'directional_contact_modifier_review',contactId:contact.contactId,surfaceId:contact.surfaceId,directionId:contact.directionId,
    patchMm2:Math.min(contact.areaMm2,p.patchMm2),coefficientPermille:coefficient,
    actualDeltaPermille:coefficient-contact.baseCoefficientPermille,heldMs:contact.heldMs};
}
const [root,branch,upgrade]=core.nodes.map(n=>n.id);
const actor=(rank='E',unlocked=[root,branch,upgrade])=>({actorId:'A',coreId:core.id,rank,unlocked});
const contact=(changes={})=>({actorId:'A',contactId:'C',surfaceId:'S',directionId:'D',solid:true,controllable:true,maintained:true,normalLoadPresent:true,areaMm2:3000,baseCoefficientPermille:500,heldMs:5000,...changes});
test('pinned pilot parameter values and inactive calibration',()=>{
  assert.equal(catalog.policy.runtimeAdmission,false);assert.equal(calibration.runtimeAdmission,false);
  assert.deepEqual(core.nodes.map(n=>n.parameters),[
    {kind:'traction_bias',deltaPermille:200,patchMm2:1000},
    {kind:'traction_bias',deltaPermille:-200,patchMm2:1000},
    {kind:'traction_bias',deltaPermille:200,patchMm2:2000}]);
});
test('F root and branch give additive coefficient change, not percentage',()=>{
  assert.equal(reference(actor('F',[root,branch]),root,contact()).coefficientPermille,700);
  assert.equal(reference(actor('F',[root,branch]),branch,contact()).coefficientPermille,300);
});
test('release saturates explicitly at zero, actual delta reflects saturation',()=>{
  const r=reference(actor(),branch,contact({baseCoefficientPermille:75}));
  assert.equal(r.coefficientPermille,0);assert.equal(r.actualDeltaPermille,-75);
});
test('patch never exceeds existing contact or technique bound',()=>{
  for(const area of [1,400,1000,2000,9000])for(const n of [root,branch,upgrade]){
    const r=reference(actor(),n,contact({areaMm2:area}));
    assert.equal(r.patchMm2,Math.min(area,n===upgrade?2000:1000));
  }
});
test('F cannot execute upgrade; all E+ use same pilot cap',()=>{
  assert.throws(()=>reference(actor('F'),upgrade,contact()));
  for(const rank of calibration.ranks.slice(1))assert.equal(reference(actor(rank),upgrade,contact()).patchMm2,2000);
});
test('locked technique, absent prerequisite and foreign core cannot execute',()=>{
  assert.throws(()=>reference(actor('E',[root]),branch,contact()));
  assert.throws(()=>reference(actor('E',[upgrade]),upgrade,contact()));
  assert.throws(()=>reference({...actor(),coreId:'AB-00002'},root,contact()));
  assert.throws(()=>reference(actor(), 'AB-00002-N01',contact()));
});
test('foreign contact, broken contact, no normal load or impossible interface fails',()=>{
  for(const patch of [{actorId:'B'},{solid:false},{maintained:false},{controllable:false},{normalLoadPresent:false},{directionId:''},{areaMm2:0}])assert.throws(()=>reference(actor(),root,contact(patch)));
});
test('invalid durations, coefficient and unsafe integer overflow rejected',()=>{
  for(const patch of [{heldMs:0},{heldMs:5001},{heldMs:0.5},{baseCoefficientPermille:-1},{baseCoefficientPermille:Number.MAX_SAFE_INTEGER},{areaMm2:Infinity}])assert.throws(()=>reference(actor(),root,contact(patch)));
});
test('output is only local modifier, no impulse, motion, damage or new state',()=>{
  const a=actor(),c=contact(),before=JSON.stringify([a,c]);
  const r=reference(a,root,c);
  assert.deepEqual(Object.keys(r).sort(),['actualDeltaPermille','coefficientPermille','contactId','directionId','heldMs','kind','patchMm2','surfaceId']);
  assert.equal(JSON.stringify([a,c]),before);
});
test('untrusted extra modifiers and invented rank are refused',()=>{
  assert.throws(()=>reference(actor(),root,contact({rankMultiplier:10})));
  assert.throws(()=>reference(actor('SSS'),root,contact()));
  assert.throws(()=>reference({...actor(),stamina:100},root,contact()));
});
