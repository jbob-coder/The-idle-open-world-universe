// Review-only catalog binding tests, not actual scene or runtime admission.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createCoreAcquisitionReview} from './core_acquisition_review.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
const copy=structuredClone;
const actor=()=>({core:null,potential:null,basicUnderstanding:false,acquisition:null});
const fixture=()=>({world:'W',epoch:1,revision:0,actors:{A:actor()},fragments:{M:{id:'M',core:null,potential:null,custodian:null,inert:false}},ops:[],evidence:[]});
const command=(s,a,kind,f,id=`op${s.revision}`)=>({world:s.world,epoch:s.epoch,expected:s.revision,id,actor:a,kind,fragment:f,proof:`${a}:${kind}:${f}:${id}`});
const proof=c=>({id:c.proof,actor:c.actor,kind:c.kind,fragment:c.fragment,world:c.world,epoch:c.epoch,expected:c.expected,commandId:c.id,eligible:true});
// Exact inactive catalog/calibration; registry admission is still host work.
const definitionDir=process.env.GODSEED_ABILITIES_DIR;
function pinnedDefinition(path,sha){
  assert(definitionDir,'set GODSEED_ABILITIES_DIR to the pinned ability checkout');
  const bytes=readFileSync(resolve(definitionDir,'data/abilities',path));
  assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),sha);
  return JSON.parse(bytes);
}
const catalog=pinnedDefinition('pilot_owner_rules_v03.review.json','3b21da26985707e284441ca394f5f8b7b0904dfd');
const calibration=pinnedDefinition('pilot_mastery_calibration_v01.review.json','ff99ff77703f577031f61bd735cb1f78329ce9e9');
const definitions=catalog.abilities.map(a=>({core:a.id,potentials:calibration.ranks}));
const realStage=createCoreAcquisitionReview(definitions).stage;
function registeredFixture(core,potential){
  const s=fixture();s.fragments.M.core=core;s.fragments.M.potential=potential;return s;
}
function realApply(s,a,k,f){const c=command(s,a,k,f);return realStage(s,c,proof(c)).next;}
test('all three draft cores and seven potential ranks acquire the registered fragment identity',()=>{
  for(const entry of definitions)for(const rank of entry.potentials){
    const s=realApply(registeredFixture(entry.core,rank),'A','claim','M');
    assert.deepEqual(s.actors.A,actor());
    const c=command(s,'A','activate','M'),r=realStage(s,c,proof(c));
    assert.equal(r.next.actors.A.core,entry.core);assert.equal(r.next.actors.A.potential,rank);
    assert.equal(r.next.actors.A.basicUnderstanding,true);assert.equal(r.next.fragments.M.inert,true);
    assert.deepEqual(realStage(r.next,c,null).receipt,r.receipt);
  }
});
test('unregistered core or potential fails closed without consuming a fragment',()=>{
  for(const [core,rank] of [['FOREIGN','E'],['AB-00001','SSS'],['AB-00001',null]]){
    const s=realApply(registeredFixture(core,rank),'A','claim','M'),before=copy(s),c=command(s,'A','activate','M');
    assert.throws(()=>realStage(s,c,proof(c)),/unregistered/);assert.deepEqual(s,before);
  }
});
test('the registry is detached and cannot be modified after construction',()=>{
  const source=[{core:'AB-00001',potentials:['E']}],stage=createCoreAcquisitionReview(source).stage;
  source[0].potentials.push('S');source[0].core='FOREIGN';
  for(const [core,rank,valid] of [['AB-00001','E',true],['AB-00001','S',false],['FOREIGN','E',false]]){
    const s=registeredFixture(core,rank),c=command(s,'A','claim','M'),n=stage(s,c,proof(c)).next,a=command(n,'A','activate','M');
    if(valid)assert.equal(stage(n,a,proof(a)).next.actors.A.core,core);else assert.throws(()=>stage(n,a,proof(a)),/unregistered/);
  }
});
test('invalid registry definitions fail before a stage can be created',()=>{
  for(const bad of [[],[{core:'A',potentials:[]}],[{core:'A',potentials:Array(1)}],[{core:'A',potentials:['E','E']}],[{core:'A',potentials:['E']},{core:'A',potentials:['F']}],[{core:'A',potentials:['E'],runtimeAdmission:true}]])assert.throws(()=>createCoreAcquisitionReview(bad));
});
