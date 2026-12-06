import test from 'node:test';
import assert from 'node:assert/strict';
import {projectOwnAbilityStatusReview as project} from './m2_ability_status_review.mjs';
// Synthetic trusted projection facts. No real receipt, unlock or effect authority.
const scope={world_id:'W',epoch_id:'E',actor_id:'A',actor_visible_revision:3};
const view={version:'ActorViewM1A-v1',...scope,known_capabilities:[],choices:[]};
const root='AB-00001-N01', branch='AB-00001-N02', upgrade='AB-00001-N03';
const core='AB-00001';
const node=(id,name,level,requires)=>({id,name,level,requires,effect:'Authored effect',parameters:{secret:1},hidden:'private'});
const catalog={version:'0.3.0-review',status:'inactive_review_only',policy:{runtimeAdmission:false},abilities:[
  {id:core,name:'Contact Bias',root,nodes:[node(root,'Grip Bias',1,[]),node(branch,'Release Bias',1,[root]),node(upgrade,'Grip Bias',2,[root])],historicalPracticeEvidence:['private']},
  {id:'AB-00002',name:'Other power',root:'OTHER',nodes:[]}]};
const policy={version:'pilot-mastery-calibration-v0.1-review',status:'inactive_review_only',runtimeAdmission:false,ranks:['F','E','D','C','B','A','S'],abilities:[{coreId:core,techniques:[
  {id:root,requires:[],minimumPotentialRank:'F',coreFullCreditMinutes:0,priorTechniqueFullCreditMinutes:{}},
  {id:branch,requires:[root],minimumPotentialRank:'F',coreFullCreditMinutes:10,priorTechniqueFullCreditMinutes:{}},
  {id:upgrade,requires:[root],minimumPotentialRank:'E',coreFullCreditMinutes:30,priorTechniqueFullCreditMinutes:{[root]:15}}]}]};
const fact=(technique_id,state,mastery_credit=0)=>({technique_id,state,mastery_credit});
const own=(patch={})=>({...scope,catalog_version:catalog.version,acquisition_state:'awakened',core_id:core,potential_rank:'E',core_mastery_credit:0,
  techniques:[fact(root,'available'),fact(branch,'locked_mastery'),fact(upgrade,'locked_mastery')],...patch});
const absent=state=>own({acquisition_state:state,core_id:null,potential_rank:null,core_mastery_credit:null,techniques:[]});
const run=(o=own(),v=view,c=catalog,p=policy,context='status')=>project(v,o,c,p,context);

test('unknown and confirmed unawakened are distinct and expose no catalog',()=>{
  for(const state of ['unknown','unawakened']) {const r=run(absent(state));assert.equal(r.acquisition_state,state);assert.equal(r.ability,null);assert.deepEqual(r.techniques,[]);}
});
test('awakened panel shows all authored rows but only root available',()=>{
  const r=run();assert.deepEqual(r.techniques.map(n=>[n.technique_id,n.state,n.learned_level]),[[root,'available',1],[branch,'locked_mastery',null],[upgrade,'locked_mastery',null]]);
  assert.equal(r.ability.potential_rank,'E');assert.equal(r.ability.core_mastery_credit,0);assert.equal(r.review_only,true);
});
test('potential cap is distinct from mastery lock',()=>{
  const r=run(own({potential_rank:'F',techniques:[fact(root,'available'),fact(branch,'locked_mastery'),fact(upgrade,'locked_potential')]}));
  assert.equal(r.techniques[2].state,'locked_potential');assert.equal(r.techniques[2].requirements.minimum_potential_rank,'E');
});
test('committed mastery view preserves lower and higher learned levels',()=>{
  const r=run(own({core_mastery_credit:7200000,techniques:[fact(root,'available',3600000),fact(branch,'available',3600000),fact(upgrade,'available')]}));
  assert.deepEqual(r.techniques.map(n=>n.learned_level),[1,1,2]);assert.deepEqual(r.techniques[2].requirements.prior_techniques,[{technique_id:root,full_credit_minutes:15}]);
});
test('scope and revision mismatch never expose another actor or timeline',()=>{
  for(const patch of [{world_id:'OTHER'},{epoch_id:'OTHER'},{actor_id:'B'},{actor_visible_revision:2},{actor_visible_revision:4}])assert.throws(()=>run(own(patch)));
});
test('reject extra private status facts and unexpected unowned facts',()=>{
  assert.throws(()=>run(own({private_evidence:'secret'})));assert.throws(()=>run({...absent('unknown'),core_id:core}));
  assert.throws(()=>run(own({techniques:[{...fact(root,'available'),proof:'secret'},fact(branch,'locked_mastery'),fact(upgrade,'locked_mastery')]})));
});
test('reject missing, duplicate, foreign and malformed technique facts',()=>{
  for(const rows of [[],[fact(root,'available'),fact(root,'available'),fact(upgrade,'locked_mastery')],[fact(root,'available'),fact(branch,'locked_mastery'),fact('OTHER','locked_mastery')],[fact(root,'available'),fact(branch,'bogus'),fact(upgrade,'locked_mastery')]])assert.throws(()=>run(own({techniques:rows})));
});
test('reject impossible root, rank status and available prerequisite',()=>{
  for(const patch of [{techniques:[fact(root,'locked_mastery'),fact(branch,'locked_mastery'),fact(upgrade,'locked_mastery')]},{potential_rank:'F',techniques:[fact(root,'available'),fact(branch,'available'),fact(upgrade,'available')]},{potential_rank:'SSS'},{core_id:'OTHER'},{techniques:[fact(root,'available'),fact(branch,'locked_potential'),fact(upgrade,'locked_mastery')]}])assert.throws(()=>run(own(patch)));
});
test('reject locked credit, missing allocation and unsafe overflow',()=>{
  for(const patch of [{core_mastery_credit:1},{core_mastery_credit:1,techniques:[fact(root,'available'),fact(branch,'locked_mastery',1),fact(upgrade,'locked_mastery')]},{core_mastery_credit:Number.MAX_SAFE_INTEGER,techniques:[fact(root,'available',Number.MAX_SAFE_INTEGER),fact(branch,'available',1),fact(upgrade,'locked_mastery')]}])assert.throws(()=>run(own(patch)));
});
test('reject unknown catalog or active policy and unsupported context',()=>{
  assert.throws(()=>run(own({catalog_version:'unknown'})));assert.throws(()=>run(own(),view,catalog,{...policy,runtimeAdmission:true}));
  assert.throws(()=>run(own(),view,catalog,policy,'unknown'));
});
test('status read is detached, deterministic and does not mutate view or definitions',()=>{
  const o=own(), before=JSON.stringify([view,o,catalog,policy]);const r=run(o);
  assert.deepEqual(r,run(o));r.techniques[0].name='edited';r.techniques[2].requirements.prior_techniques[0].full_credit_minutes=99;
  assert.equal(JSON.stringify([view,o,catalog,policy]),before);assert.deepEqual(view.choices,[]);
});
test('private details and other cores are not projected; combat panel suppressed',()=>{
  const r=JSON.stringify(run());for(const s of ['secret','private','Other power','parameters','historicalPracticeEvidence','AB-00002','proof'])assert(!r.includes(s));
  assert.equal(run(own(),view,catalog,policy,'combat'),null);
});
