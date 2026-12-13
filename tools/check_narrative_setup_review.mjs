import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createNarrativeSetup} from '../mobile/narrative_setup_review.mjs';
import {validateAgeFreeProfile} from '../mobile/age_free_profile_candidate.mjs';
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
