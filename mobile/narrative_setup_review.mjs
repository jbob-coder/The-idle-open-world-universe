// Pre-live narrative setup review; never initializes a world or grants an ability.
import {createNarrativeIntro} from './narrative_intro_controller.mjs';
import {createMeteoriteEncounterReview} from '../tools/meteorite_encounter_review.mjs';
import {backgrounds,disciplines,alignments,BUDGET} from './character_draft.mjs';
import {newAgeFreeDraft,validAgeFreeStage,ageFreeProfileFromDraft} from './age_free_creation.mjs';

const choice=(id,text)=>({id,text});
const scene=(id,passage,choices,when)=>({id,kind:'choice',passage,choices,...(when?{when}:{})});
const text=(id,passage,when)=>({id,kind:'text',passage,...(when?{when}:{})});
const familyModes=['contact','distant','none'];
const masteryOptions=disciplines.flatMap(([field,skills],i)=>skills.map((skill,j)=>choice('m'+i+'-'+j,field+' — '+skill)));
const masteryKeys=new Map(masteryOptions.map(o=>[o.id,o.id.slice(1).replace('-',':')]));

// Caller supplies the exact reviewed selectable catalog, not all historical IDs.
// Display text is descriptive only; catalog inclusion does not grant an ability.
export function createNarrativeSetup(catalog,discoveryReview=null){
 if(!Array.isArray(catalog)||!catalog.length||catalog.some(c=>!c||typeof c.id!=='string'||!/^AB-\d{5}$/.test(c.id)||typeof c.name!=='string'||!c.name.trim()||typeof c.description!=='string'||!c.description.trim()))throw Error('Missing reviewed ability choices');
 const reviewedCatalog=Object.freeze(catalog.map(c=>Object.freeze({id:c.id,name:c.name,description:c.description})));
 // The optional binding is supplied by the trusted review composition, not a
 // player choice, UI-supplied event, or persisted grant. The first playtest has
 // exactly one reviewed core/scenario; other cores require separate admission.
 let discovery=null;
 if(discoveryReview!==null){
  const {definition,abilityCatalog,policy}=discoveryReview;
  createMeteoriteEncounterReview(definition,abilityCatalog,policy);
  const core=abilityCatalog.abilities.find(a=>a.id===definition.initialAllocation.coreId);
  if(core?.id!=='AB-00001'||abilityCatalog.abilities.length!==1||reviewedCatalog.length!==1||
   reviewedCatalog[0].id!==core.id||reviewedCatalog[0].name!==core.name||reviewedCatalog[0].description!==core.activation||
   typeof abilityCatalog.version!=='string'||typeof policy.version!=='string')throw Error('Discovery scenario is not bound to the reviewed playtest core');
  discovery=Object.freeze({version:1,sceneId:definition.sceneId,coreId:core.id,definitionVersion:definition.version,catalogVersion:abilityCatalog.version,policyVersion:policy.version});
 }
 const scenes=[
  text('name','Your story has yet to begin. What name will you carry into it?'),
  scene('aliasMode','Some people go by another name. Is that part of your identity?',[choice('none','Use my own name'),choice('named','Use an alias as well')]),
  text('alias','What name do other people use for you?',{aliasMode:['named']}),
  scene('background','Think of the circumstances that shaped your earlier life. Which account comes closest?',backgrounds.map(([id,name,desc])=>choice(id,name+' — '+desc))),
  text('custom','Describe the life you led before this story. Your account does not automatically grant possessions, qualifications or powers.',{background:['custom']}),
  scene('family','What place does family have in your present life?',[choice('contact','I keep in contact with family'),choice('distant','I have family but we are not in contact'),choice('none','I have no known family')]),
  text('familyDetail','Describe the family connection you wish to establish. No person or relationship is initialized yet.',{family:['contact','distant']}),
  scene('alignment','As you consider the life ahead, which direction interests you?',alignments.map(([id])=>choice(id,id))),
  text('goal','What do you want to work toward? This is a personal intention, not a completed objective.'),
  ...Array.from({length:BUDGET},(_,i)=>scene('mastery'+(i+1),'Recall something you have learned through experience. Select one field of knowledge ('+(i+1)+' of '+BUDGET+'). You may deepen the same skill or broaden your experience.',masteryOptions)),
  {id:'abilityIntent',kind:'ability',passage:'Consider the ability you would like to discover. Choosing it establishes an intention, not possession or activation.',choices:reviewedCatalog.map(c=>choice(c.id,c.name+' — '+c.description))},
  ...(discovery?[scene('discoveryScenario','You may come across an unusual fragment during ordinary life. You will need to discover it through your own actions. Choosing these circumstances does not give you the fragment or awaken a power.',[choice(discovery.sceneId,'An unexpected discovery during everyday life')])]:[]),
  scene('review','Your choices describe the life you intend to begin. Review them before the existing world initialization can establish actual circumstances.',[choice('confirm','Confirm this narrative setup')])
 ];
 const flow=createNarrativeIntro(scenes,reviewedCatalog.map(c=>c.id));
 function choose(d,value){
  const current=flow.current(d);
  if(!current)throw Error('Setup complete');
  if(['name','alias','custom'].includes(current.id)){
   const patch=current.id==='custom'?{background:'custom',custom:value}:{[current.id]:value};
   if(!validAgeFreeStage({...newAgeFreeDraft(),...patch},current.id==='custom'?'background':current.id))throw Error('Invalid profile text');
  }
  return flow.choose(d,value);
 }
 function prepare(d){
  const a=flow.prepare(d).answers;
  const allocation={};
  for(let i=1;i<=BUDGET;i++){
   const key=masteryKeys.get(a['mastery'+i]);
   if(!key)throw Error('Missing mastery selection');
   allocation[key]=(allocation[key]??0)+1;
  }
  const profile=ageFreeProfileFromDraft({...newAgeFreeDraft(),name:a.name,alias:a.aliasMode==='named'?a.alias:'',background:a.background,custom:a.background==='custom'?a.custom:'',allocation,alignment:a.alignment});
  if(!familyModes.includes(a.family)||!reviewedCatalog.some(c=>c.id===a.abilityIntent)||(discovery&&(a.discoveryScenario!==discovery.sceneId||a.abilityIntent!==discovery.coreId)))throw Error('Invalid initial intention');
  // The V2 profile cannot encode new family actors, discovery selection or goals.
  // Keep all these choices separate and refuse to imply that genesis is ready.
  return Object.freeze({profile:Object.freeze({...profile,allocation:Object.freeze({...profile.allocation})}),genesisIntent:Object.freeze({familyMode:a.family,familyDetail:a.familyDetail??null,goal:a.goal,intendedCoreId:a.abilityIntent,...(discovery?{discoveryScenario:discovery}:{})}),readyForWorld:false});
 }
 return Object.freeze({start:flow.start,current:flow.current,back:flow.back,choose,prepare});
}
