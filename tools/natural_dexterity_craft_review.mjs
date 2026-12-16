// Pure, review-only crafting candidate. The existing Clock must authenticate
// context, scope and inventory and commit the returned delta exactly once.
// No second inventory, clock, random quality, progression or acquisition.
import {evaluateNaturalRequirement,validNaturalValues} from './natural_attributes_v10.mjs';
const exact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Reflect.ownKeys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const id=v=>typeof v==='string'&&/^[A-Z0-9][A-Z0-9_-]{0,63}$/.test(v);
const qty=v=>Number.isSafeInteger(v)&&v>=0;
const row=v=>exact(v,['item_id','quantity'])&&id(v.item_id)&&qty(v.quantity);
const reserved=new Set(['METEORITE-FRAGMENT','METEORITE-INERT']);
const uniqueRows=v=>Array.isArray(v)&&v.every(row)&&new Set(v.map(r=>r.item_id)).size===v.length;
const reject=(m)=>{throw new TypeError(m);};
// A synthetic recipe, not an approved production item or real construction instructions.
export const dexterityRecipe=Object.freeze({
 id:'REVIEW-SIGNAL-GADGET',location_id:'LOC-0010',minimum_dexterity:5,
 inputs:Object.freeze([Object.freeze({item_id:'REVIEW-METAL',quantity:2}),Object.freeze({item_id:'REVIEW-CONNECTOR',quantity:1})]),
 output:Object.freeze({item_id:'REVIEW-SIGNAL-GADGET',quantity:1}),duration_ms:60000
});
function validate(recipe,context){
 if(!exact(recipe,['id','location_id','minimum_dexterity','inputs','output','duration_ms'])||!id(recipe.id)||!id(recipe.location_id)||!Number.isInteger(recipe.minimum_dexterity)||recipe.minimum_dexterity<1||recipe.minimum_dexterity>20||!uniqueRows(recipe.inputs)||recipe.inputs.length===0||recipe.inputs.some(r=>r.quantity===0||reserved.has(r.item_id))||!row(recipe.output)||recipe.output.quantity===0||reserved.has(recipe.output.item_id)||recipe.inputs.some(r=>r.item_id===recipe.output.item_id)||!Number.isSafeInteger(recipe.duration_ms)||recipe.duration_ms<=0||recipe.duration_ms>86400000)reject('invalid trusted recipe');
 if(!exact(context,['values','inventory','known_recipe_ids','location_id','in_transit','can_manipulate'])||!validNaturalValues(context.values)||!uniqueRows(context.inventory)||!Array.isArray(context.known_recipe_ids)||!context.known_recipe_ids.every(id)||new Set(context.known_recipe_ids).size!==context.known_recipe_ids.length||!id(context.location_id)||typeof context.in_transit!=='boolean'||typeof context.can_manipulate!=='boolean')reject('invalid trusted craft context');
}
export function inspectCraft(recipe,context){
 validate(recipe,context);
 const count=new Map(context.inventory.map(r=>[r.item_id,r.quantity]));
 const reasons=[];
 if(!context.known_recipe_ids.includes(recipe.id))reasons.push('unknown_recipe');
 if(context.in_transit||context.location_id!==recipe.location_id)reasons.push('wrong_location');
 if(!context.can_manipulate)reasons.push('cannot_manipulate');
 if(!evaluateNaturalRequirement(context.values,{kind:'minimum',attribute_id:'dexterity',minimum:recipe.minimum_dexterity}))reasons.push('dexterity');
 if(recipe.inputs.some(r=>(count.get(r.item_id)??0)<r.quantity))reasons.push('materials');
 if(!Number.isSafeInteger((count.get(recipe.output.item_id)??0)+recipe.output.quantity))reasons.push('capacity');
 return {available:reasons.length===0,reasons};
}
export function stageCraft(recipe,context){
 const check=inspectCraft(recipe,context);
 if(!check.available)return {status:'unavailable',reasons:check.reasons};
 const count=new Map(context.inventory.map(r=>[r.item_id,r.quantity]));
 for(const r of recipe.inputs)count.set(r.item_id,count.get(r.item_id)-r.quantity);
 count.set(recipe.output.item_id,(count.get(recipe.output.item_id)??0)+recipe.output.quantity);
 return {status:'staged',inventory:Array.from(count,([item_id,quantity])=>({item_id,quantity})),duration_ms:recipe.duration_ms,effect:{kind:'craft',recipe_id:recipe.id,consumed:recipe.inputs.map(r=>({...r})),produced:{...recipe.output}}};
}
