import {createNarrativeIntro} from '../mobile/narrative_intro_controller.mjs';
import assert from 'node:assert/strict';
const scenes=[
 {id:'name',kind:'text',passage:'Name'},
 {id:'family',kind:'choice',passage:'Family',choices:[{id:'with',text:'With'},{id:'alone',text:'Alone'}]},
 {id:'relative',kind:'choice',passage:'Relative',when:{family:['with']},choices:[{id:'present',text:'Present'}]},
 {id:'housing',kind:'choice',passage:'Housing',choices:[{id:'home',text:'Home',when:{family:['with']}},{id:'rent',text:'Rent'}]},
 {id:'abilityIntent',kind:'ability',passage:'Intent',choices:[{id:'fixture-core',text:'Test-only core'}]}
];
let checks=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
const rejects=f=>{assert.throws(f);checks++;};
const flow=createNarrativeIntro(scenes,['fixture-core']);
let d=flow.start();
eq(flow.current(d).id,'name');
rejects(()=>flow.prepare(d));
rejects(()=>flow.choose(d,' '));
d=flow.choose(d,'Jack');
eq(flow.current(d).id,'family');
d=flow.choose(d,'with');
eq(flow.current(d).id,'relative');
d=flow.choose(d,'present');
eq(flow.current(d).id,'housing');
d=flow.choose(d,'home');
eq(flow.current(d).id,'abilityIntent');
rejects(()=>flow.choose(d,'unadmitted'));
d=flow.choose(d,'fixture-core');
eq(flow.current(d),null);
eq(flow.prepare(d).answers.abilityIntent,'fixture-core');
eq(Object.keys(flow.prepare(d)).sort(),['answers','version']);
let revised=d;
for(let i=0;i<4;i++)revised=flow.back(revised);
eq(flow.current(revised).id,'family');
revised=flow.choose(revised,'alone');
eq(flow.current(revised).id,'housing');
eq(flow.current(revised).choices.map(o=>o.id),['rent']);
eq(Object.hasOwn(revised.answers,'relative'),false);
eq(Object.hasOwn(revised.answers,'housing'),false);
eq(d.answers.relative,'present');
rejects(()=>flow.choose(revised,'home'));
revised=flow.choose(revised,'rent');
eq(flow.current(revised).answer,'fixture-core');
revised=flow.choose(revised,'fixture-core');
eq(flow.prepare(revised).answers,{name:'Jack',family:'alone',housing:'rent',abilityIntent:'fixture-core'});
rejects(()=>createNarrativeIntro(scenes,[]));
rejects(()=>flow.current({answers:{},cursor:3}));
rejects(()=>createNarrativeIntro([{id:'x',kind:'text',passage:'x',when:{later:['x']}}],[]));
console.log(checks+' onboarding checks passed');
