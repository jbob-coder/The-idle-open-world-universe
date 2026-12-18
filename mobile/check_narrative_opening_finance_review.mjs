import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createNarrativeSetup} from './narrative_setup_review.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const catalog=load('../data/abilities/contact_bias_playtest_catalog_v01.review.json').abilities.map(a=>({id:a.id,name:a.name,description:a.activation}));
const mapping={version:1,policy_id:'A02-TEST',personal_minor:{scarce:0,savings:50,stable:90}};
const choices={name:'Rowan',upbringing:'parents',familyNow:'apart',siblings:'none',familyFinance:'wealthy',personalFinance:'savings',obligations:'none',housing:'rent',background:'machinery',mastery:'confirm',occupation:'seek',aliasMode:'none',alignment:'Undefined',abilityIntent:catalog[0].id,discovery:'reports',begin:'begin'};
function finish(flow,overrides={}){
 let d=flow.start();
 while(flow.current(d)){
  const s=flow.current(d);
  if(s.kind==='allocation')for(let i=0;i<s.budget;i++)d=flow.adjustMastery(d,'0:0',1);
  d=flow.choose(d,{...choices,...overrides}[s.id]);
 }return d;
}
test('actual narrative choices resolve only personal opening finance under pinned trusted policy',()=>{
 const mutable=structuredClone(mapping),flow=createNarrativeSetup(catalog,null,mutable);
 mutable.personal_minor.savings=999;
 for(const personalFinance of Object.keys(mapping.personal_minor)){
  const d=finish(flow,{personalFinance});
  const got=flow.prepareOpeningFinance(d);
  assert.deepEqual(got,{version:1,policy_id:'A02-TEST-'+personalFinance,amount_minor:mapping.personal_minor[personalFinance]});
  assert.deepEqual(flow.prepareOpeningFinance(finish(flow,{personalFinance,familyFinance:'scarce'})),got);
  assert.equal(Object.isFrozen(got),true);
  assert.equal(flow.prepare(d).readyForWorld,false);
  assert.equal(flow.prepare(d).genesisIntent.finances.familyHistory,'wealthy');
 }
 assert.throws(()=>flow.prepareOpeningFinance(finish(flow,{obligations:'pending'})),/liability admission/);
 assert.throws(()=>flow.prepareOpeningFinance(flow.start()));
 assert.throws(()=>flow.prepareOpeningFinance(finish(flow),mapping));
 const unbound=createNarrativeSetup(catalog);
 assert.throws(()=>unbound.prepareOpeningFinance(finish(unbound)));
 for(const invalid of [{...mapping,policy_id:'x'.repeat(33)},{...mapping,personal_minor:{scarce:0,savings:0,stable:90}},{...mapping,personal_minor:{scarce:0,savings:50,stable:Infinity}},{...mapping,extra:1},{...mapping,personal_minor:{scarce:0,savings:50,stable:90,other:1}}])
  assert.throws(()=>createNarrativeSetup(catalog,null,invalid));
});
