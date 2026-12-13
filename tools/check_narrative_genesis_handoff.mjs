// A02 characterization of the existing profile-only creation boundary.
// Passing this test means the limitation is reproduced, NOT that genesis is integrated.
import {createNarrativeSetup} from '../mobile/narrative_setup_review.mjs';
import {submitAgeFreeCreation,newAgeFreeDraft} from '../mobile/age_free_creation.mjs';
import {validateAgeFreeProfile} from '../mobile/age_free_profile_candidate.mjs';
import {BUDGET} from '../mobile/character_draft.mjs';
import {readFileSync} from 'node:fs';
const catalog=JSON.parse(readFileSync(new URL('../data/abilities/contact_bias_playtest_catalog_v01.review.json',import.meta.url),'utf8')).abilities.map(a=>({id:a.id,name:a.name,description:a.activation}));
const flow=createNarrativeSetup(catalog);
let count=0;
const check=(condition,label)=>{if(!condition)throw Error(label);count++;};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const complete=(family,detail,goal)=>{
 const answers={name:'Fixture',aliasMode:'none',background:'machinery',family,familyDetail:detail,alignment:'Undefined',goal,abilityIntent:catalog[0].id,review:'confirm',...Object.fromEntries(Array.from({length:BUDGET},(_,i)=>['mastery'+(i+1),'m0-0']))};
 let d=flow.start();
 while(flow.current(d))d=flow.choose(d,answers[flow.current(d).id]);
 return flow.prepare(d);
};
const a=complete('none',null,'Find work');
const b=complete('contact','A relative','Reconnect with family');
check(a.readyForWorld===false&&b.readyForWorld===false,'both intentionally not ready');
check(validateAgeFreeProfile(a.profile)&&validateAgeFreeProfile(b.profile),'both V2 profiles valid');
check(equal(a.profile,b.profile),'different intentions collapse to identical V2 profile');
check(!equal(a.genesisIntent,b.genesisIntent),'intent distinct in setup');
const calls=[];
const draft={...newAgeFreeDraft(),name:a.profile.name,background:a.profile.background,alignment:a.profile.alignment,allocation:{...a.profile.allocation}};
const submit=profile=>submitAgeFreeCreation({profile,draft,operation:'create',mode:'clock',screen:'preview',busy:false,pending:false,canCreate:m=>m==='clock',openFresh:(...args)=>{calls.push(args);return 'callback-only';}});
check(submit(a.profile)==='callback-only','existing callback A');
check(submit(b.profile)==='callback-only','existing callback B');
check(calls.length===2&&calls.every(x=>x.length===1),'existing API sends exactly one argument');
check(equal(calls[0],calls[1]),'fresh callback cannot distinguish intents');
check(!Object.hasOwn(calls[0][0],'genesisIntent'),'intent missing from callback');
check(!Object.hasOwn(calls[0][0],'intendedCoreId'),'core intent missing from callback');
let denied=false;try{submit(a);}catch{denied=true;}
check(denied&&calls.length===2,'passing entire setup as V2 profile refuses before callback');
console.log(count+' A02 characterization checks passed; intent-aware genesis remains OPEN');
