import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createNarrativeSetup} from '../mobile/narrative_setup_review.mjs';
import {validateAgeFreeProfile} from '../mobile/age_free_profile_candidate.mjs';
import {createMeteoriteEncounterReview} from './meteorite_encounter_review.mjs';
import {createCoreAcquisitionReview} from '../docs/qa/core_acquisition_review.mjs';
import {BUDGET} from '../mobile/character_draft.mjs';

const source=JSON.parse(readFileSync(new URL('../data/abilities/contact_bias_playtest_catalog_v01.review.json',import.meta.url),'utf8'));
const catalog=source.abilities.map(a=>({id:a.id,name:a.name,description:a.activation}));
const setup=createNarrativeSetup(catalog);
let checks=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
const rejects=f=>{assert.throws(f);checks++;};
const basic={name:'Jack',aliasMode:'none',background:'machinery',family:'none',alignment:'Undefined',goal:'Learn how the city works',abilityIntent:'AB-00001',review:'confirm'};
const answers={...basic,...Object.fromEntries(Array.from({length:BUDGET},(_,i)=>['mastery'+(i+1),'m0-0']))};
function finish(overrides={}){
 let d=setup.start(),seen=[];
 while(setup.current(d)){
  const id=setup.current(d).id;seen.push(id);
  d=setup.choose(d,{...answers,...overrides}[id]);
 }
 return {d,seen,result:setup.prepare(d)};
}
rejects(()=>createNarrativeSetup([]));
rejects(()=>createNarrativeSetup([{id:'not-core',name:'Invalid',description:'Invalid'}]));
rejects(()=>createNarrativeSetup([...catalog,...catalog]));
rejects(()=>setup.prepare(setup.start()));
rejects(()=>setup.choose(setup.start(),'x'.repeat(61)));
const a=finish();
eq(a.seen.length,14);
eq(a.result.profile.version,2);
eq(validateAgeFreeProfile(a.result.profile),true);
eq(a.result.profile.allocation,{'0:0':6});
eq(a.result.profile.alias,null);
eq(a.result.genesisIntent.familyMode,'none');
eq(a.result.genesisIntent.familyDetail,null);
eq(a.result.genesisIntent.intendedCoreId,'AB-00001');
eq(a.result.readyForWorld,false);
eq(Object.keys(a.result.profile).sort(),['alias','alignment','allocation','background','custom','name','version']);
eq(Object.keys(a.result.genesisIntent).sort(),['familyDetail','familyMode','goal','intendedCoreId']);
eq(Object.isFrozen(a.result.profile.allocation),true);
eq(Object.isFrozen(a.result.genesisIntent),true);
eq(a.seen.includes('familyDetail'),false);
eq(a.seen.includes('alias'),false);
eq(a.seen.includes('custom'),false);
const b=finish({aliasMode:'named',alias:'Jay',background:'custom',custom:'I studied machines.',family:'contact',familyDetail:'I keep in touch with a relative.',mastery2:'m1-0'});
eq(b.seen.length,17);
eq(b.result.profile.alias,'Jay');
eq(b.result.profile.background,'custom');
eq(b.result.profile.custom,'I studied machines.');
eq(b.result.profile.allocation,{'0:0':5,'1:0':1});
eq(b.result.genesisIntent.familyDetail,'I keep in touch with a relative.');
eq(validateAgeFreeProfile(b.result.profile),true);
let revised=b.d;
while(setup.current(revised)?.id!=='family')revised=setup.back(revised);
revised=setup.choose(revised,'none');
eq(Object.hasOwn(revised.answers,'familyDetail'),false);
while(setup.current(revised)){const c=setup.current(revised);revised=setup.choose(revised,c.answer);}
eq(setup.prepare(revised).genesisIntent.familyDetail,null);
eq(b.result.genesisIntent.familyDetail,'I keep in touch with a relative.');
let ability=a.d;
while(setup.current(ability)?.id!=='abilityIntent')ability=setup.back(ability);
eq(setup.current(ability).choices.map(c=>c.id),['AB-00001']);
rejects(()=>setup.choose(ability,'AB-99999'));
eq(setup.prepare(JSON.parse(JSON.stringify(a.d))),a.result);
eq(setup.prepare(a.d),a.result);
const supplied=catalog.map(c=>({...c}));
const pinned=createNarrativeSetup(supplied);
supplied[0].id='AB-99999';
supplied[0].name='Changed externally';
supplied.length=0;
let pinnedDraft=pinned.start();
while(pinned.current(pinnedDraft)){
 const current=pinned.current(pinnedDraft);
 if(current.id==='abilityIntent'){
  eq(current.choices.map(c=>c.id),['AB-00001']);
  eq(current.choices[0].text.startsWith('Contact Bias — '),true);
 }
 pinnedDraft=pinned.choose(pinnedDraft,answers[current.id]);
}
eq(pinned.prepare(pinnedDraft).genesisIntent.intendedCoreId,'AB-00001');
console.log(checks+' narrative setup review checks passed');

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
  d=flow.choose(d,{...answers,discoveryScenario:definition.sceneId,...overrides}[c.id]);
 }
 return {d,seen,result:flow.prepare(d)};
}
const chosen=finishBound(bound);
eq(chosen.seen.length,15);
eq(chosen.result.profile,a.result.profile);
eq(chosen.result.genesisIntent.discoveryScenario,{version:1,sceneId:definition.sceneId,coreId:'AB-00001',definitionVersion:definition.version,catalogVersion:source.version,policyVersion:policy.version});
eq(chosen.result.readyForWorld,false);
eq(Object.isFrozen(chosen.result.genesisIntent.discoveryScenario),true);
eq(Object.hasOwn(chosen.result.profile,'core'),false);
eq(Object.hasOwn(chosen.result.genesisIntent.discoveryScenario,'fragmentId'),false);
eq(bound.prepare(JSON.parse(JSON.stringify(chosen.d))),chosen.result);
let d=chosen.d;while(bound.current(d)?.id!=='discoveryScenario')d=bound.back(d);
rejects(()=>bound.choose(d,'unknown'));
rejects(()=>bound.prepare(d));
rejects(()=>createNarrativeSetup([{...catalog[0],id:'AB-00002'}],discoveryReview));
rejects(()=>createNarrativeSetup([...catalog,{id:'AB-00003',name:'Other',description:'Other'}],discoveryReview));
rejects(()=>createNarrativeSetup([{...catalog[0],description:'Invented'}],discoveryReview));
rejects(()=>createNarrativeSetup(catalog,{...discoveryReview,definition:{...definition,locationId:'OTHER'}}));
const mutable=JSON.parse(JSON.stringify(discoveryReview)),pinnedScenario=createNarrativeSetup(catalog,mutable);
mutable.definition.sceneId='ALTERED';mutable.abilityCatalog.version='ALTERED';mutable.policy.version='ALTERED';
eq(finishBound(pinnedScenario).result.genesisIntent.discoveryScenario,chosen.result.genesisIntent.discoveryScenario);

// Actual existing encounter + acquisition reducers. This is a detached domain
// review with synthetic authenticated frame/proof, not Clock or SQLite genesis.
const intent=chosen.result.genesisIntent.discoveryScenario;
const scene=createMeteoriteEncounterReview(definition,source,policy);
const allocation=definition.initialAllocation;
const initialFrame={worldId:'W',epochId:'E',actorId:'P',revision:0,locationId:'LOC-0001',inTransit:false,clock:true,access:false,visible:false,knownFragmentId:null,awakened:false};
const fragment={worldId:'W',epochId:'E',eventId:allocation.eventId,fragmentId:allocation.fragmentId,locationId:definition.locationId,coreId:intent.coreId,potentialRank:allocation.potentialRank,custodianId:null,inert:false};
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
console.log(checks+' total narrative setup and discovery binding checks passed');
