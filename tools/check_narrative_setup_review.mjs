import {createMeteoriteEncounterReview} from './meteorite_encounter_review.mjs';
import {createCoreAcquisitionReview} from '../docs/qa/core_acquisition_review.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createNarrativeSetup} from '../mobile/narrative_setup_review.mjs';
let count=0;
const eq=(a,b)=>{assert.deepEqual(a,b);count++;},rejects=f=>{assert.throws(f);count++;};
const source=JSON.parse(readFileSync(new URL('../data/abilities/contact_bias_playtest_catalog_v01.review.json',import.meta.url),'utf8'));
const catalog=source.abilities.map(a=>({id:a.id,name:a.name,description:a.activation}));
const allocation={'0:0':6};
function allocate(flow,d,points=allocation){
 for(const [key,n] of Object.entries(points))for(let i=0;i<n;i++)d=flow.adjustMastery(d,key,1);
 return d;
}
const flow=createNarrativeSetup(catalog);
function play(overrides={}){
 const answers={name:'Jack',upbringing:'parents',familyNow:'together',siblings:'siblings',familyFinance:'wealthy',personalFinance:'scarce',obligations:'pending',housing:'family',background:'machinery',mastery:'confirm',occupation:'seek',aliasMode:'none',alignment:'Undefined',abilityIntent:'AB-00001',discovery:'reports',begin:'begin',...overrides};
 let d=flow.start(),steps=0;
 while(flow.current(d)){const s=flow.current(d);if(s.id==='mastery')d=allocate(flow,d);d=flow.choose(d,answers[s.id]);if(++steps>20)throw Error('loop');}
 return {d,steps};
}
const x=play(),r=flow.prepare(x.d);
eq(x.steps,16);
eq(r.profile.version,2);
eq(r.profile.name,'Jack');
eq(r.profile.alias,null);
eq(r.genesisIntent.finances,{familyHistory:'wealthy',personal:'scarce',obligations:'pending'});
eq(r.genesisIntent.family.current,'together');
eq(r.genesisIntent.ability,{intendedId:'AB-00001',discoveryContext:'reports'});
eq(Object.hasOwn(r.genesisIntent.ability,'acquiredId'),false);
eq(Object.hasOwn(r.profile,'age'),false);
eq(Object.isFrozen(r.genesisIntent.finances),true);
rejects(()=>flow.prepare(x.d,{}));
rejects(()=>flow.prepare(flow.start()));
rejects(()=>createNarrativeSetup([]));
rejects(()=>play({upbringing:'unstable',familyNow:'together'}));
rejects(()=>play({familyNow:'deceased',housing:'family'}));
rejects(()=>play({abilityIntent:'unknown'}));
const y=play({upbringing:'unstable',familyNow:'unsettled',housing:'rent',aliasMode:'custom',alias:'Shade',background:'custom',custom:'A different history'});
const yr=flow.prepare(y.d);
eq(y.steps,18);
eq(yr.profile.alias,'Shade');
eq(yr.profile.custom,'A different history');
eq(yr.genesisIntent.housingIntent,'rent');
eq(yr.genesisIntent.family.upbringing,'unstable');
eq(r.readyForWorld,false);
eq(r.version,2);
rejects(()=>createNarrativeSetup([...catalog,...catalog]));
rejects(()=>createNarrativeSetup([{id:'bad',name:'Bad',description:'Bad'}]));
rejects(()=>flow.choose(flow.start(),'x'.repeat(61)));
const supplied=catalog.map(c=>({...c}));
const pinned=createNarrativeSetup(supplied);
supplied[0].id='AB-99999';supplied.length=0;
eq(pinned.prepare(x.d).genesisIntent.ability.intendedId,'AB-00001');
let revised=x.d;
while(flow.current(revised)?.id!=='upbringing')revised=flow.back(revised);
revised=flow.choose(revised,'unstable');
eq(Object.hasOwn(revised.answers,'familyNow'),false);
eq(Object.hasOwn(revised.answers,'housing'),false);
eq(x.d.answers.familyNow,'together');
eq(flow.prepare(JSON.parse(JSON.stringify(x.d))),r);
console.log(count+' onboarding content checks passed');

const baseAnswers={name:'Jack',upbringing:'parents',familyNow:'together',siblings:'siblings',familyFinance:'wealthy',personalFinance:'scarce',obligations:'pending',housing:'family',background:'machinery',mastery:'confirm',occupation:'seek',aliasMode:'none',alignment:'Undefined',abilityIntent:'AB-00001',discovery:'reports',begin:'begin'};
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const definition=load('../data/abilities/meteorite_encounter_v01.review.json');
const policy=load('../data/abilities/contact_bias_playtest_mastery_v01.review.json');
const discoveryReview={definition,abilityCatalog:source,policy};
const bound=createNarrativeSetup(catalog,discoveryReview);
function finishBound(flow,overrides={}){
 let d=flow.start(),seen=[];
 while(flow.current(d)){
  const c=flow.current(d);seen.push(c.id);
  if(c.id==='discoveryScenario'){
   eq(c.choices.map(x=>x.id),[definition.sceneId]);
   eq(c.passage.includes('does not give you the fragment or awaken a power'),true);
  }
  if(c.id==='mastery')d=allocate(flow,d);
  d=flow.choose(d,{...baseAnswers,discoveryScenario:definition.sceneId,...overrides}[c.id]);
 }
 return {d,seen,result:flow.prepare(d)};
}
const chosen=finishBound(bound);
eq(chosen.seen.length,17);
eq(chosen.result.profile,r.profile);
eq(chosen.result.genesisIntent.ability.scenario,{version:1,sceneId:definition.sceneId,coreId:'AB-00001',definitionVersion:definition.version,catalogVersion:source.version,policyVersion:policy.version});
eq(chosen.result.readyForWorld,false);
eq(Object.isFrozen(chosen.result.genesisIntent.ability.scenario),true);
eq(Object.hasOwn(chosen.result.profile,'core'),false);
eq(Object.hasOwn(chosen.result.genesisIntent.ability.scenario,'fragmentId'),false);
eq(bound.prepare(JSON.parse(JSON.stringify(chosen.d))),chosen.result);
let boundDraft=chosen.d;while(bound.current(boundDraft)?.id!=='discoveryScenario')boundDraft=bound.back(boundDraft);
rejects(()=>bound.choose(boundDraft,'unknown'));
rejects(()=>bound.prepare(boundDraft));
rejects(()=>createNarrativeSetup([{...catalog[0],id:'AB-00002'}],discoveryReview));
rejects(()=>createNarrativeSetup([...catalog,{id:'AB-00003',name:'Other',description:'Other'}],discoveryReview));
rejects(()=>createNarrativeSetup([{...catalog[0],description:'Invented'}],discoveryReview));
rejects(()=>createNarrativeSetup(catalog,{...discoveryReview,definition:{...definition,locationId:'OTHER'}}));
const mutable=JSON.parse(JSON.stringify(discoveryReview)),pinnedScenario=createNarrativeSetup(catalog,mutable);
mutable.definition.sceneId='ALTERED';mutable.abilityCatalog.version='ALTERED';mutable.policy.version='ALTERED';
eq(finishBound(pinnedScenario).result.genesisIntent.ability.scenario,chosen.result.genesisIntent.ability.scenario);

// Actual existing encounter + acquisition reducers. This is a detached domain
// review with synthetic authenticated frame/proof, not Clock or SQLite genesis.
const intent=chosen.result.genesisIntent.ability.scenario;
const scene=createMeteoriteEncounterReview(definition,source,policy);
const fragmentAllocation=definition.initialAllocation;
const initialFrame={worldId:'W',epochId:'E',actorId:'P',revision:0,locationId:'LOC-0001',inTransit:false,clock:true,access:false,visible:false,knownFragmentId:null,awakened:false};
const fragment={worldId:'W',epochId:'E',eventId:fragmentAllocation.eventId,fragmentId:fragmentAllocation.fragmentId,locationId:definition.locationId,coreId:intent.coreId,potentialRank:fragmentAllocation.potentialRank,custodianId:null,inert:false};
const actual=createCoreAcquisitionReview(source.abilities.map(v=>({core:v.id,potentials:policy.ranks})));
let root={world:'W',epoch:'E',revision:0,actors:{P:{core:null,potential:null,basicUnderstanding:false,acquisition:null}},fragments:{[fragment.fragmentId]:{id:fragment.fragmentId,core:fragment.coreId,potential:fragment.potentialRank,custodian:null,inert:false}},ops:[],evidence:[]};
eq(scene.project(initialFrame,fragment).choices,[]);
eq(root.actors.P.core,null);
const present={...initialFrame,locationId:definition.locationId,access:true,visible:true};
eq(scene.project(present,fragment).choices.map(c=>c.rowId),['M2_INSPECT','M2_CLAIM']);
rejects(()=>scene.project(present,{...fragment,coreId:'AB-00002'}));
const command=(kind,rev)=>({world:'W',epoch:'E',expected:rev,id:'CMD-'+rev,actor:'P',kind,fragment:fragment.fragmentId,proof:'PROOF-'+rev});
const proof=c=>({id:c.proof,actor:c.actor,kind:c.kind,fragment:c.fragment,world:c.world,epoch:c.epoch,expected:c.expected,commandId:c.id,eligible:true});
let cmd=command('activate',0);rejects(()=>actual.stage(root,cmd,proof(cmd)));
const bind=(frame,row,frag)=>scene.bindPrepared(frame,frag,10000,{command_id:'BIND-'+frame.revision,choice_id:row+'-'+frame.revision,row_id:row,prepared_ms:10000,world_id:'W',epoch_id:'E',actor_id:'P',actor_visible_revision:frame.revision});
eq(bind(present,'M2_INSPECT',fragment).sceneId,intent.sceneId);
eq(bind(present,'M2_CLAIM',fragment).kind,'claim');
cmd=command('claim',0);root=actual.stage(root,cmd,proof(cmd)).next;
eq(root.actors.P.core,null);
const owned={...fragment,custodianId:'P'};
const known={...present,revision:1,knownFragmentId:fragment.fragmentId};
eq(scene.project(known,owned).choices.map(c=>c.rowId),['M2_ACTIVATE']);
eq(bind(known,'M2_ACTIVATE',owned).kind,'activate');
cmd=command('activate',1);const activated=actual.stage(root,cmd,proof(cmd));
eq(activated.next.actors.P.core,intent.coreId);
eq(activated.next.fragments[fragment.fragmentId].inert,true);
eq(scene.project({...known,revision:2,awakened:true},{...owned,inert:true}).choices,[]);
eq(actual.stage(activated.next,cmd,proof(cmd)).replayed,true);
console.log(count+' total narrative setup and discovery binding count passed');

eq(chosen.result.genesisIntent.family,r.genesisIntent.family);
eq(chosen.result.genesisIntent.finances,r.genesisIntent.finances);
eq(chosen.result.genesisIntent.ability.discoveryContext,'reports');
eq(finishBound(bound,{discovery:'object'}).result.genesisIntent.ability.discoveryContext,'object');
eq(finishBound(bound,{discovery:'object'}).result.genesisIntent.ability.scenario,chosen.result.genesisIntent.ability.scenario);
eq(Object.hasOwn(r.genesisIntent.ability,'scenario'),false);
eq(chosen.result.version,2);
console.log(count+' converged setup and discovery checks passed');

let m=flow.start();
rejects(()=>flow.adjustMastery(m,'0:0',1));
while(flow.current(m).id!=='mastery'){
 const s=flow.current(m);m=flow.choose(m,baseAnswers[s.id]);
}
eq(flow.current(m).kind,'allocation');
eq(flow.current(m).remaining,6);
eq(flow.current(m).choices,[]);
rejects(()=>flow.choose(m,'confirm'));
rejects(()=>flow.adjustMastery(m,'bad',1));
rejects(()=>flow.adjustMastery(m,'0:0',-1));
m=allocate(flow,m,{'0:0':3,'1:0':3});
eq(flow.current(m).remaining,0);
eq(flow.current(m).choices.map(c=>c.id),['confirm']);
rejects(()=>flow.adjustMastery(m,'0:0',1));
m=flow.choose(m,'confirm');
eq(flow.current(m).id,'occupation');
m=flow.back(m);
m=flow.adjustMastery(m,'0:0',-1);
eq(flow.current(m).remaining,1);
eq(Object.hasOwn(m.answers,'mastery'),false);
rejects(()=>flow.choose(m,'confirm'));
m=flow.adjustMastery(m,'1:0',1);
m=flow.choose(m,'confirm');
while(flow.current(m)){const s=flow.current(m);m=flow.choose(m,baseAnswers[s.id]);}
eq(flow.prepare(m).profile.allocation,{'0:0':2,'1:0':4});
eq(flow.prepare(JSON.parse(JSON.stringify(m))),flow.prepare(m));
eq(Object.isFrozen(m.allocation),true);
rejects(()=>flow.prepare(m,{'0:0':6}));
rejects(()=>flow.prepare({...m,allocation:{'0:0':7}}));
rejects(()=>flow.prepare({...m,allocation:{'0:0':5}}));
rejects(()=>flow.prepare({...m,allocation:{'bad':6}}));
console.log(count+' grouped mastery convergence checks passed');
