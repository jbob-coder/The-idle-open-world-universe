// A02 candidate: authored pre-game content and validated genesis request.
// Existing V2 profile is preserved. Additional world intentions must be handled
// by the single reviewed genesis authority; never submit only profile and lose them.
import {createMeteoriteEncounterReview} from '../tools/meteorite_encounter_review.mjs';
import {disciplines,BUDGET,spent,changeAllocation} from './character_draft.mjs';
import {createNarrativeIntro} from './narrative_intro_controller.mjs';
import {ageFreeProfileFromDraft,validAgeFreeStage,newAgeFreeDraft} from './age_free_creation.mjs';
const opt=(id,text,when)=>({id,text,...(when?{when}:{})});
const choice=(id,passage,choices,when)=>({id,kind:'choice',passage,choices,...(when?{when}:{})});
const input=(id,passage,when)=>({id,kind:'text',passage,...(when?{when}:{})});
// Trusted review composition supplies this mapping; no amounts from UI or save.
function pinFinanceMapping(mapping){
 if(mapping===null)return null;
 const exact=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
 if(!exact(mapping,['version','policy_id','personal_minor'])||mapping.version!==1||
    typeof mapping.policy_id!=='string'||!/^[A-Za-z0-9_-]{1,32}$/.test(mapping.policy_id)||
    !exact(mapping.personal_minor,['scarce','savings','stable']))throw Error('Invalid reviewed finance mapping');
 const amounts=mapping.personal_minor;
 if(!Object.values(amounts).every(n=>Number.isSafeInteger(n)&&n>=0&&n<=Number.MAX_SAFE_INTEGER-100)||
    !(amounts.scarce<amounts.savings&&amounts.savings<amounts.stable))throw Error('Invalid reviewed finance amounts');
 return Object.freeze({version:1,policy_id:mapping.policy_id,personal_minor:Object.freeze({...amounts})});
}
export function createNarrativeSetup(catalog,discoveryReview=null,financeMapping=null){
 const finance=pinFinanceMapping(financeMapping);
 if(!Array.isArray(catalog)||!catalog.length||catalog.some(c=>!c||typeof c.id!=='string'||!/^AB-\d{5}$/.test(c.id)||typeof c.name!=='string'||!c.name.trim()||typeof c.description!=='string'||!c.description.trim())||new Set(catalog.map(c=>c.id)).size!==catalog.length)throw Error('Reviewed catalog required');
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
 // Caller supplies ONLY currently admitted entries from the reviewed runtime catalog.
 const family=['parents','caregiver','relatives','chosen'];
 const together={familyNow:['together']};
 const scenes=[
 input('name','Before we begin, what name do you go by?'),
 choice('upbringing','Think of where you grew up. Who was there to look after you?',[
 opt('parents','My parents coming home at the end of the day.'),opt('caregiver','The person who did everything they could to raise me.'),opt('relatives','Relatives who took me in.'),opt('chosen','People who became my family without sharing my blood.'),opt('unstable','Changing places and faces, never staying anywhere for long.')]),
 choice('familyNow','Who from that household is still part of your life?',[
 opt('together','We still share a home.',{upbringing:family}),opt('apart','We live apart, but keep in touch.',{upbringing:family}),opt('estranged','We went our separate ways.',{upbringing:family}),opt('one','Only one of my parents remains in my life.',{upbringing:['parents']}),opt('deceased','The people who raised me are gone.',{upbringing:family}),opt('unsettled','I never found a lasting home with them.',{upbringing:['unstable']})]),
 choice('siblings','Did anyone grow up alongside you?',[opt('siblings','My siblings were part of those days.'),opt('close','Others felt like siblings to me.'),opt('none','I grew up without siblings.')]),
 choice('familyFinance','When something at home needed replacing, could your household usually afford it?',[opt('scarce','Even essentials could be difficult to afford.'),opt('tight','We made ends meet with effort.'),opt('stable','There was enough to live comfortably.'),opt('wealthy','Money was rarely a concern.')]),
 choice('personalFinance','Your household’s finances and your own are not necessarily the same. What can you live on now?',[opt('scarce','I have barely enough to get by.'),opt('savings','I managed to put a little aside.'),opt('stable','I have a stable financial footing.')]),
 choice('obligations','Are there any payments you still owe?',[opt('none','I have no outstanding financial obligations.'),opt('pending','There are payments I still need to make.')]),
 choice('housing','What are your living arrangements now?',[opt('family','The home I share with my family.',together),opt('rent','A place I rent.'),opt('shared','A shared place.'),opt('temporary','A temporary place to stay.')]),
 choice('background','What kind of surroundings or responsibilities were familiar to you growing up?',[opt('machinery','Tools and machines were always around me.'),opt('hardship','I learned to adapt when resources were scarce.'),opt('family','Familiar faces and everyday responsibilities shaped me.'),opt('healthcare','I grew familiar with healthcare settings.'),opt('moving','I became used to unfamiliar places.'),opt('custom','My story took another path.')]),
 input('custom','Describe the background you want your character to have.',{background:['custom']}),
 choice('mastery','What have you spent time learning? Choose the disciplines that fit your background.',[opt('confirm','Continue')]),
 choice('occupation','What do you intend to spend your time on, at least for now?',[opt('study','I want to pursue my studies.'),opt('work','I want to work.'),opt('seek','I am looking for an opportunity.'),opt('personal','I am attending to my own affairs.')]),
 choice('aliasMode','Do you use another name in public or in particular company?',[opt('none','My name is enough.'),opt('custom','There is another name I use.')]),
 input('alias','What other name do you use?',{aliasMode:['custom']}),
 choice('alignment','If you had the chance to intervene in someone else’s trouble, what would usually guide your decision?',[opt('Hero','Help when I can.'),opt('Villain','Put my own interests first.'),opt('Undefined','Decide according to the circumstances.')]),
 {id:'abilityIntent',kind:'ability',passage:'Some extraordinary abilities have different uses and limits. Which one interests you most?',choices:reviewedCatalog.map(c=>opt(c.id,c.name+' — '+c.description))},
 choice('discovery','What first gave you a reason to believe that unusual abilities might exist?',[opt('phenomenon','I remember an unusual phenomenon.'),opt('object','I remember encountering something I could not explain.'),opt('reports','I heard accounts that made me want to investigate.')]),
 ...(discovery?[choice('discoveryScenario','A fragment may be found during ordinary exploration. You do not have it yet, and choosing this circumstance does not awaken an ability.',[opt(discovery.sceneId,'An unexpected discovery during everyday life')])]:[]),
 choice('begin','Your background is set. When you are ready, continue to the opening scene.',[opt('begin','Begin my story.')])
 ];
 const flow=createNarrativeIntro(scenes,reviewedCatalog.map(c=>c.id));
 // One grouped interaction, using the existing review budget and skill keys.
 // A draft is not an authoritative grant. No external allocation at submission.
 function read(draft){
  const allocation=draft?.allocation;
  if(!allocation||typeof allocation!=='object'||Array.isArray(allocation))throw Error('Missing mastery draft');
  let checked={allocation:{}};
  for(const [key,n] of Object.entries(allocation)){
   if(!Number.isInteger(n)||n<1||n>BUDGET)throw Error('Invalid mastery draft');
   for(let i=0;i<n;i++){
    const next=changeAllocation(checked,key,1);
    if(next===checked)throw Error('Invalid mastery draft');
    checked=next;
   }
  }
  if(draft.answers?.mastery==='confirm'&&!validAgeFreeStage({...newAgeFreeDraft(),allocation:checked.allocation},'mastery'))throw Error('Incomplete mastery draft');
  return checked.allocation;
 }
 function attach(state,allocation){
  return Object.freeze({...state,allocation:Object.freeze({...allocation})});
 }
 function current(draft){
  const allocation=read(draft),s=flow.current(draft);
  if(s?.id!=='mastery')return s;
  const remaining=BUDGET-spent({allocation});
  return {...s,kind:'allocation',budget:BUDGET,remaining,allocation:Object.freeze({...allocation}),
   disciplines:disciplines.map(([name,skills],i)=>({name,skills:skills.map((name,j)=>({key:i+':'+j,name}))})),
   choices:remaining===0?s.choices:[]};
 }
 function adjustMastery(draft,key,delta){
  const allocation=read(draft);
  if(flow.current(draft)?.id!=='mastery')throw Error('Mastery unavailable');
  const checked={allocation},next=changeAllocation(checked,key,delta);
  if(next===checked||spent(next)===spent(checked))throw Error('Invalid mastery adjustment');
  // A previously confirmed allocation is no longer confirmed after editing.
  const answers={...draft.answers};delete answers.mastery;
  return attach({answers:Object.freeze(answers),cursor:draft.cursor},next.allocation);
 }
 function choose(draft,value){
  const allocation=read(draft),s=flow.current(draft);
  if(!s)throw Error('Setup complete');
  if(['name','alias','custom'].includes(s.id)){
   const patch=s.id==='custom'?{background:'custom',custom:value}:{[s.id]:value};
   if(!validAgeFreeStage({...newAgeFreeDraft(),...patch},s.id==='custom'?'background':s.id))throw Error('Invalid profile text');
  }
  if(s.id==='mastery'&&!validAgeFreeStage({...newAgeFreeDraft(),allocation},'mastery'))throw Error('Complete mastery allocation');
  return attach(flow.choose(draft,value),allocation);
 }
 function prepare(draft){
  if(arguments.length!==1)throw Error('Allocation must originate in setup');
  const allocation=read(draft);
  const {answers:a}=flow.prepare(draft);
  if(discovery&&(a.discoveryScenario!==discovery.sceneId||a.abilityIntent!==discovery.coreId))throw Error('Invalid discovery intention');
  // Reuse actual existing validated mastery allocation; no invented starting points.
  const profile=ageFreeProfileFromDraft({name:a.name,alias:a.alias??'',background:a.background,custom:a.custom??'',allocation,alignment:a.alignment});
  const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
  return freeze({version:2,profile,readyForWorld:false,genesisIntent:{
   family:{upbringing:a.upbringing,current:a.familyNow,siblingHistory:a.siblings},
   finances:{familyHistory:a.familyFinance,personal:a.personalFinance,obligations:a.obligations},
   housingIntent:a.housing,occupationIntent:a.occupation,
   ability:{intendedId:a.abilityIntent,discoveryContext:a.discovery,...(discovery?{scenario:discovery}:{})}
  }});
 }
 // Component-level policy only; other genesis intentions still require resolution.
 // Never call the live creation path with only this policy and V2 profile.
 function prepareOpeningFinance(draft){
  if(arguments.length!==1||finance===null)throw Error('Reviewed finance mapping unavailable');
  const completed=prepare(draft),intent=completed.genesisIntent.finances;
  if(intent.obligations!=='none')throw Error('Opening obligations require reviewed liability admission');
  return Object.freeze({version:1,policy_id:finance.policy_id+'-'+intent.personal,amount_minor:finance.personal_minor[intent.personal]});
 }
 return Object.freeze({start:()=>attach(flow.start(),{}),current,choose,adjustMastery,back:draft=>attach(flow.back(draft),read(draft)),prepare,prepareOpeningFinance});
}
