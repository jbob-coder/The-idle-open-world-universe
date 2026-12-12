import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {combatContext} from './combat_context.mjs';
const source=readFileSync(new URL('./index.js',import.meta.url),'utf8');
test('actual App context gate, no separate action or commit authority',()=>{
 const start=source.indexOf(' const encounterFlags='),end=source.indexOf(';',source.indexOf(' const activeEncounter=',start))+1;
 assert.ok(start>=0&&end>start);
 const read=new Function('combatContext','model','busy','actionRecoveryRequired',source.slice(start,end)+'\nreturn {encounterFlags,activeEncounter};');
 const view={revision:3,choices:[{id:'M3_WITHDRAW-3',label:'Withdraw'},{id:'M3_GUARD-3',label:'Guard'}],ownStatus:{health:{current:8,max:10}},injuryStatus:[]};
 const active=read(combatContext,{view},false,false);
 assert.equal(active.activeEncounter,true);
 assert.deepEqual(active.encounterFlags,{busy:false,pending:false,recoveryRequired:false});
 for(const [model,busy,recovery,key] of [[{view},true,false,'busy'],[{view,busy:true},false,false,'busy'],[{view,pending:{}},false,false,'pending'],[{view,recoveryRequired:true},false,false,'recoveryRequired'],[{view},false,true,'recoveryRequired']]){
  const c=read(combatContext,model,busy,recovery);assert.equal(c.activeEncounter,true);assert.equal(c.encounterFlags[key],true);assert.equal(combatContext(view,c.encounterFlags).uncertain,true);
 }
 for(const choices of [[{id:'M3_ENTER-3',label:'Enter'}],[{id:'WAIT-3',label:'Wait'}],[{id:'M3_WITHDRAW-2',label:'Withdraw'}],[]])assert.equal(read(combatContext,{view:{...view,choices}},false,false).activeEncounter,false);
 assert.equal(read(combatContext,null,false,false).activeEncounter,false);
 assert.equal((source.match(/<CombatContext view=/g)||[]).length,1);
 for(const token of ['{activeEncounter?<><Text','<CombatContext view={model?.view} {...encounterFlags}/>','</>:<><Text style={styles.small}>HP','<AssetSlot label=',"key={'current:'+String(latest?.key??'opening')}","{shortcuts.map(c=>","onPress={()=>act('continue')}","label=\"Character\" story","actionTimeLabel(selectedAction)"])assert.ok(source.includes(token),token);
});
