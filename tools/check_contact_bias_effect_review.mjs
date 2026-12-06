// Inactive effect arithmetic review. No actual geometry, permission, time or world-state authority.
import {createContactBiasReview} from './contact_bias_review.mjs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
const read=name=>JSON.parse(readFileSync(new URL('../data/abilities/'+name,import.meta.url),'utf8'));
const catalog=read('pilot_owner_rules_v03.review.json');
const calibration=read('pilot_mastery_calibration_v01.review.json');
const core=catalog.abilities.find(a=>a.id==='AB-00001');
const effect=createContactBiasReview(catalog,calibration);
const [root,branch,upgrade]=core.nodes.map(n=>n.id);
const MIN=60000,START=30*MIN;
const fullHistory=[{id:'practice',technique:root,dayStart:0,start:0,end:START}];
const actor=(rank='E')=>({actorId:'A',coreId:core.id,rank,awakenedAtMs:0});
const contact=(changes={})=>({actorId:'A',contactId:'C',surfaceId:'S',directionId:'D',solid:true,controllable:true,maintained:true,normalLoadPresent:true,areaMm2:3000,baseCoefficientPermille:500,heldMs:5000,startMs:START,endMs:START+5000,...changes});
const reference=(a,n,c,h=fullHistory)=>effect.reference(a,n,c,h);
test('pinned pilot parameter values and inactive calibration',()=>{
  assert.equal(catalog.policy.runtimeAdmission,false);assert.equal(calibration.runtimeAdmission,false);
  assert.deepEqual(core.nodes.map(n=>n.parameters),[
    {kind:'traction_bias',deltaPermille:200,patchMm2:1000},
    {kind:'traction_bias',deltaPermille:-200,patchMm2:1000},
    {kind:'traction_bias',deltaPermille:200,patchMm2:2000}]);
});
test('F root and branch give additive coefficient change, not percentage',()=>{
  assert.equal(reference(actor('F'),root,contact()).coefficientPermille,700);
  assert.equal(reference(actor('F'),branch,contact()).coefficientPermille,300);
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
  assert.throws(()=>reference(actor(),branch,contact(),[]));
  assert.throws(()=>reference(actor(),upgrade,contact(),[{...fullHistory[0],technique:upgrade}]));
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

test('effect uses actual earned history at the exact start boundary',()=>{
  const partial=ms=>[{...fullHistory[0],end:ms}];
  assert.equal(reference(actor(),root,contact(),[]).coefficientPermille,700);
  assert.throws(()=>reference(actor(),branch,contact(),partial(10*MIN-1)));
  assert.equal(reference(actor(),branch,contact(),partial(10*MIN)).coefficientPermille,300);
  assert.throws(()=>reference(actor(),upgrade,contact(),partial(30*MIN-1)));
  assert.equal(reference(actor(),upgrade,contact(),fullHistory).patchMm2,2000);
  assert.throws(()=>reference(actor('F'),upgrade,contact(),fullHistory));
});
test('reject self-authorizing effect history and pre-awakening practice',()=>{
  assert.throws(()=>reference(actor(),branch,contact(),[{...fullHistory[0],end:START+1}]));
  assert.throws(()=>reference({...actor(),awakenedAtMs:1},root,contact(),fullHistory));
  assert.throws(()=>reference({...actor(),awakenedAtMs:START+1},root,contact(),[]));
  assert.throws(()=>reference({...actor(),unlocked:[root,branch,upgrade]},upgrade,contact(),[]));
  assert.throws(()=>reference(actor(),root,contact({startMs:START+1}),fullHistory));
  assert.throws(()=>reference(actor(),root,contact({endMs:START+4999}),fullHistory));
  assert.throws(()=>reference(actor(),root,contact(),[...fullHistory,...fullHistory]));
});
test('definition mutation after admission cannot change effects or unlock thresholds',()=>{
  const c=JSON.parse(JSON.stringify(catalog)),p=JSON.parse(JSON.stringify(calibration));
  const f=createContactBiasReview(c,p);
  c.abilities[0].nodes[0].parameters.deltaPermille=9999;
  p.abilities[0].techniques[1].coreFullCreditMinutes=0;
  assert.equal(f.reference(actor(),root,contact(),[]).coefficientPermille,700);
  assert.throws(()=>f.reference(actor(),branch,contact(),[]));
  assert.throws(()=>createContactBiasReview({...c,policy:{runtimeAdmission:true}},p));
  assert.throws(()=>createContactBiasReview(c,{...p,runtimeAdmission:true}));
});
