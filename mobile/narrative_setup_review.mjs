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
 input('name','Every story begins with someone. Yours is still unwritten. Your name is…'),
 choice('upbringing','When you think of the place you once called home, what memories come back first?',[
 opt('parents','My parents coming home at the end of the day.'),opt('caregiver','The person who did everything they could to raise me.'),opt('relatives','Relatives who took me in.'),opt('chosen','People who became my family without sharing my blood.'),opt('unstable','Changing places and faces, never staying anywhere for long.')]),
 choice('familyNow','Things have changed since those days. Some connections lasted; others did not.',[
 opt('together','We still share a home.',{upbringing:family}),opt('apart','We live apart, but keep in touch.',{upbringing:family}),opt('estranged','We went our separate ways.',{upbringing:family}),opt('one','Only one of my parents remains in my life.',{upbringing:['parents']}),opt('deceased','The people who raised me are gone.',{upbringing:family}),opt('unsettled','I never found a lasting home with them.',{upbringing:['unstable']})]),
 choice('siblings','Some memories carry the voice of someone who grew up beside you.',[opt('siblings','My siblings were part of those days.'),opt('close','Others felt like siblings to me.'),opt('none','I grew up without siblings.')]),
 choice('familyFinance','Money had its own place in the rhythm of those days.',[opt('scarce','Even essentials could be difficult to afford.'),opt('tight','We made ends meet with effort.'),opt('stable','There was enough to live comfortably.'),opt('wealthy','Money was rarely a concern.')]),
 choice('personalFinance','What belongs to you now tells a different story.',[opt('scarce','I have barely enough to get by.'),opt('savings','I managed to put a little aside.'),opt('stable','I have a stable financial footing.')]),
 choice('obligations','Some commitments follow you even after leaving the past behind.',[opt('none','I have no outstanding financial obligations.'),opt('pending','There are payments I still need to make.')]),
 choice('housing','At the end of the day, there is somewhere to return to.',[opt('family','The home I share with my family.',together),opt('rent','A place I rent.'),opt('shared','A shared place.'),opt('temporary','A temporary place to stay.')]),
 choice('background','Certain experiences stayed with you, long after the ordinary days in which they began.',[opt('machinery','Tools and machines were always around me.'),opt('hardship','I learned to adapt when resources were scarce.'),opt('family','Familiar faces and everyday responsibilities shaped me.'),opt('healthcare','I grew familiar with healthcare settings.'),opt('moving','I became used to unfamiliar places.'),opt('custom','My story took another path.')]),
 input('custom','There is more to that part of your story. In your own words…',{background:['custom']}),
 choice('mastery','Some of what you learned stayed with you.',[opt('confirm','Continue')]),
 choice('occupation','The days ahead have their own demands.',[opt('study','I want to pursue my studies.'),opt('work','I want to work.'),opt('seek','I am looking for an opportunity.'),opt('personal','I am attending to my own affairs.')]),
 choice('aliasMode','Not everyone has to know you by the same name.',[opt('none','My name is enough.'),opt('custom','There is another name I use.')]),
 input('alias','The other name people may know you by is…',{aliasMode:['custom']}),
 choice('alignment','When no one else can decide for you, what matters is what you choose to do.',[opt('Hero','Help when I can.'),opt('Villain','Put my own interests first.'),opt('Undefined','Decide according to the circumstances.')]),
 {id:'abilityIntent',kind:'ability',passage:'Among the extraordinary possibilities, one draws your attention.',choices:reviewedCatalog.map(c=>opt(c.id,c.name+' — '+c.description))},
 choice('discovery','Something made the extraordinary seem possible. The memory has stayed with you.',[opt('phenomenon','I remember an unusual phenomenon.'),opt('object','I remember encountering something I could not explain.'),opt('reports','I heard accounts that made me want to investigate.')]),
 ...(discovery?[choice('discoveryScenario','You may come across an unusual fragment during ordinary life. You will need to discover it through your own actions. Choosing these circumstances does not give you the fragment or awaken a power.',[opt(discovery.sceneId,'An unexpected discovery during everyday life')])]:[]),
 choice('begin','Everything until now belongs to your story. What happens next is yours to decide.',[opt('begin','Begin my story.')])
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
