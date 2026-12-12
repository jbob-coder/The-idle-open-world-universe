import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {combatContext} from './combat_context.mjs';
const row=(id,n=7)=>({id:id+'-'+n,label:id});
const v={revision:7,actor:'FIX-P',ownStatus:{health:{current:8,max:10}},injuryStatus:[{injury_id:'H1-7-0',site:'left-leg',severity:'minor',limits:['sprint']}],choices:['M3_WITHDRAW','M3_EXCHANGE','M3_GUARD'].map(x=>row(x))};
test('active context only from exact current revision and eligible encounter choices',()=>{
 assert.equal(combatContext(null),null);
 for(const choices of [[],[row('M3_ENTER')],[row('WAIT')],[row('M3_ENTER'),row('M3_WITHDRAW')],[row('M3_EXCHANGE')],[row('M3_WITHDRAW'),row('WAIT')],[row('M3_WITHDRAW',6)],[row('M3_WITHDRAW'),row('M3_GUARD',6)],[row('M3_WITHDRAW'),row('M3_WITHDRAW')],[row('M3_WITHDRAW'),row('M3_UNKNOWN')],[{id:'M3_WITHDRAW-7',label:''}]])assert.equal(combatContext({...v,choices}),null);
 assert.equal(combatContext({...v,revision:-1}),null);
 assert.equal(combatContext({...v,revision:8}),null);
 assert.ok(combatContext({...v,choices:[row('M3_WITHDRAW')]}));
 assert.ok(combatContext(v));
});
test('own HP and injuries use actual Character projection; unknown never becomes zero',()=>{
 const before=JSON.stringify(v);
 const c=combatContext(v);assert.deepEqual(c.health,{current:8,max:10,ratio:.8,percent:80});assert.deepEqual(c.injuries,v.injuryStatus);assert.equal(c.uncertain,false);
 c.injuries[0].limits.push('test');assert.equal(JSON.stringify(v),before);
 for(const h of [null,{current:11,max:10},{current:0,max:0},{current:1.5,max:10},{current:8,max:10,private_npc_hp:4}])assert.equal(combatContext({...v,ownStatus:{health:h}}).health,null);
 assert.deepEqual(combatContext({...v,ownStatus:{health:{current:0,max:10}},injuryStatus:[]}).health,{current:0,max:10,ratio:0,percent:0});
 assert.deepEqual(combatContext({...v,injuryStatus:[]}).injuries,[]);
 assert.equal(combatContext({...v,injuryStatus:null}).injuries,null);
 assert.equal(combatContext({...v,injuryStatus:[{...v.injuryStatus[0],actor_id:'FIX-W'}]}).injuries,null);
 assert.equal(combatContext({...v,injuryStatus:[v.injuryStatus[0],v.injuryStatus[0]]}).injuries,null);
 assert.deepEqual(Object.keys(combatContext({...v,opponent:{health:2,distance:3,name:'hidden'}})),['health','injuries','uncertain']);
 for(const flag of ['busy','pending','recoveryRequired'])assert.deepEqual(combatContext(v,{[flag]:true}),{health:null,injuries:null,uncertain:true});
});
test('passive source has no independent action, storage or invented opponent state',()=>{
 const source=readFileSync(new URL('./CombatContext.js',import.meta.url),'utf8');
 for(const token of ['combatContext(view,{busy,pending,recoveryRequired})','accessibilityRole="progressbar"','c.health.ratio*100','Opponent condition and distance unavailable.','Current encounter information awaiting session confirmation.'])assert.ok(source.includes(token),token);
 for(const token of ['Pressable','onPress','sessionRef','setItemSync','Math.random','Image','Animation','ScrollView'])assert.ok(!source.includes(token),token);
});

test('tactical context uses one exact row family, current revision and existing health projection',()=>{
 const rows=['M3_TACTICAL_WITHDRAW','M3_TACTICAL_GUARD','M3_TACTICAL_STRIKE'].map(x=>row(x));
 const next={...v,choices:rows};assert.deepEqual(combatContext(next),combatContext(v));
 assert.ok(combatContext({...next,choices:[rows[0]]}));
 for(const choices of [[row('M3_TACTICAL_ENTER')],[rows[0],row('M3_GUARD')],[row('M3_WITHDRAW'),rows[1]],[rows[1]],[row('M3_TACTICAL_WITHDRAW',6)],[rows[0],rows[0]],[rows[0],row('WAIT')]])assert.equal(combatContext({...next,choices}),null);
 assert.deepEqual(combatContext(next,{pending:true}),{health:null,injuries:null,uncertain:true});
});
