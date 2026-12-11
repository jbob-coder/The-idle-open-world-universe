import assert from 'node:assert/strict';
import test from 'node:test';
import {projectOwnedInventory as project} from '../mobile/owned_inventory_model.mjs';
const v=inventory=>({ownStatus:{inventory}});
const row=(item_id='ECO-SUPPLY',quantity=1)=>({item_id,quantity});
test('unavailable is not empty and purchase history does not grant ownership',()=>{
 assert.equal(project(undefined),null);
 assert.equal(project({ownStatus:{},financeHistory:{purchases:[row()]}}),null);
 assert.equal(project(v(null)),null);
 assert.deepEqual(project(v([])),[]);
});
test('actual items and quantities, unknown catalog IDs remain literal',()=>{
 assert.deepEqual(project(v([row(),row('OTHER_2',3)])),[
  {item_id:'ECO-SUPPLY',label:'Supply item',quantity:1},
  {item_id:'OTHER_2',label:'OTHER_2',quantity:3}
 ]);
 assert.deepEqual(project(v([row('ECO-SUPPLY',Number.MAX_SAFE_INTEGER)]))[0].quantity,Number.MAX_SAFE_INTEGER);
});
test('invalid rows fail closed without partial display',()=>{
 for(const bad of [row(''),row('a/b'),row('x'.repeat(65)),row('X',0),row('X',-1),row('X',1.5),row('X',NaN),row('X',Number.MAX_SAFE_INTEGER+1),row('X','2'),null,[],{item_id:'X'}, {...row('X'),private_cost:3}])
  assert.equal(project(v([row(),bad])),null);
 assert.equal(project(v([row(),row()])),null);
 assert.equal(project(v(Array(1))),null);
 assert.equal(project(v(Array.from({length:257},(_,i)=>row('X'+i)))),null);
});
test('unresolved actions hide inventory and reading never mutates input',()=>{
 const source=Object.freeze([Object.freeze(row())]);
 const view=Object.freeze(v(source));
 assert.equal(project(view,{busy:true}),null);
 assert.equal(project(view,{pending:true}),null);
 const result=project(view);result[0].quantity=99;
 assert.equal(source[0].quantity,1);
 assert.equal(project(view)[0].quantity,1);
});
