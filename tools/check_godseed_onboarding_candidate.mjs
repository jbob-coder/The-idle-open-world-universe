import assert from 'node:assert/strict';
import {createGodseedOnboarding} from '../mobile/godseed_onboarding_candidate.mjs';
let count=0;
const eq=(a,b)=>{assert.deepEqual(a,b);count++;},rejects=f=>{assert.throws(f);count++;};
const catalog=[{id:'fixture-core',name:'Test only',description:'Not game content'}];
const allocation={'0:0':6};
const flow=createGodseedOnboarding(catalog);
function play(overrides={}){
 const answers={name:'Jack',upbringing:'parents',familyNow:'together',siblings:'siblings',familyFinance:'wealthy',personalFinance:'scarce',obligations:'pending',housing:'family',background:'machinery',occupation:'seek',aliasMode:'none',alignment:'Undefined',abilityIntent:'fixture-core',discovery:'reports',begin:'begin',...overrides};
 let d=flow.start(),steps=0;
 while(flow.current(d)){const s=flow.current(d);d=flow.choose(d,answers[s.id]);if(++steps>20)throw Error('loop');}
 return {d,steps};
}
const x=play(),r=flow.prepare(x.d,allocation);
eq(x.steps,15);
eq(r.profile.version,2);
eq(r.profile.name,'Jack');
eq(r.profile.alias,null);
eq(r.initialConditions.finances,{familyHistory:'wealthy',personal:'scarce',obligations:'pending'});
eq(r.initialConditions.family.current,'together');
eq(r.initialConditions.ability,{intendedId:'fixture-core',discoveryContext:'reports'});
eq(Object.hasOwn(r.initialConditions.ability,'acquiredId'),false);
eq(Object.hasOwn(r.profile,'age'),false);
eq(Object.isFrozen(r.initialConditions.finances),true);
rejects(()=>flow.prepare(x.d,{}));
rejects(()=>flow.prepare(flow.start(),allocation));
rejects(()=>createGodseedOnboarding([]));
rejects(()=>play({upbringing:'unstable',familyNow:'together'}));
rejects(()=>play({familyNow:'deceased',housing:'family'}));
rejects(()=>play({abilityIntent:'unknown'}));
const y=play({upbringing:'unstable',familyNow:'unsettled',housing:'rent',aliasMode:'custom',alias:'Shade',background:'custom',custom:'A different history'});
const yr=flow.prepare(y.d,allocation);
eq(y.steps,17);
eq(yr.profile.alias,'Shade');
eq(yr.profile.custom,'A different history');
eq(yr.initialConditions.housingIntent,'rent');
eq(yr.initialConditions.family.upbringing,'unstable');
console.log(count+' onboarding content checks passed');
