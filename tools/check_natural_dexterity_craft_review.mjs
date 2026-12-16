import test from 'node:test';
import assert from 'node:assert/strict';
import {freshNaturalValues} from './natural_attributes_v10.mjs';
import {dexterityRecipe as r,inspectCraft,stageCraft} from './natural_dexterity_craft_review.mjs';
const context=(dexterity=5)=>({values:{...freshNaturalValues(),dexterity},inventory:[{item_id:'REVIEW-METAL',quantity:2},{item_id:'REVIEW-CONNECTOR',quantity:1},{item_id:'OTHER',quantity:7}],known_recipe_ids:[r.id],location_id:r.location_id,in_transit:false,can_manipulate:true});
test('precision unlocks a known authored assembly at the exact threshold, all other stats unchanged',()=>{
 for(let d=1;d<=20;d++){const c=context(d),before=JSON.stringify(c);assert.equal(inspectCraft(r,c).available,d>=5);const s=stageCraft(r,c);assert.equal(s.status,d>=5?'staged':'unavailable');assert.equal(JSON.stringify(c),before);if(d>=5){assert.deepEqual(s.effect.produced,r.output);assert.equal(s.duration_ms,r.duration_ms);}}
 const c=context(1);c.values={...c.values,strength:20,agility:20,intelligence:20,creativity:20};assert.deepEqual(inspectCraft(r,c).reasons,['dexterity']);
});
test('exact material conservation, no quality multiplier, no reuse after consumption',()=>{
 const c=context(),s=stageCraft(r,c);assert.deepEqual(s.inventory,[{item_id:'REVIEW-METAL',quantity:0},{item_id:'REVIEW-CONNECTOR',quantity:0},{item_id:'OTHER',quantity:7},{item_id:r.output.item_id,quantity:1}]);assert.deepEqual(s.effect.consumed,r.inputs);assert.deepEqual(stageCraft(r,context(20)),s);assert.deepEqual(stageCraft(r,{...c,inventory:s.inventory}),{status:'unavailable',reasons:['materials']});
});
test('discovery, location, travel, hand condition and materials remain independently required',()=>{
 for(const [patch,reason] of [[{known_recipe_ids:[]},'unknown_recipe'],[{location_id:'LOC-0001'},'wrong_location'],[{in_transit:true},'wrong_location'],[{can_manipulate:false},'cannot_manipulate'],[{inventory:[]},'materials']])assert.deepEqual(stageCraft(r,{...context(20),...patch}),{status:'unavailable',reasons:[reason]});
});
test('malformed inventory and recipe rejected, reserved awakening items excluded, overflow blocked',()=>{
 const c=context();assert.throws(()=>stageCraft(r,{...c,inventory:[...c.inventory,c.inventory[0]]}));assert.throws(()=>stageCraft({...r,inputs:[{item_id:'METEORITE-FRAGMENT',quantity:1}]},c));assert.throws(()=>stageCraft({...r,output:{item_id:'METEORITE-INERT',quantity:1}},c));assert.throws(()=>stageCraft({...r,inputs:[r.output]},c));assert.throws(()=>stageCraft({...r,minimum_dexterity:21},c));assert.throws(()=>stageCraft(r,{...c,values:{...c.values,dexterity:0}}));assert.deepEqual(inspectCraft(r,{...c,inventory:[...c.inventory,{item_id:r.output.item_id,quantity:Number.MAX_SAFE_INTEGER}]}).reasons,['capacity']);
});
