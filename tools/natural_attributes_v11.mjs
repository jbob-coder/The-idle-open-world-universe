// Explicit Natural-14 V11 review schema. V10 is retained for historical reads.
import {validNaturalValues as validV10NaturalValues} from './natural_attributes_v10.mjs';
const freeze=Object.freeze;
export const NATURAL_GROUPS=freeze({physical:freeze(['strength','agility','endurance','durability','dexterity','balance','recovery']),mental:freeze(['intelligence','perception','creativity']),social:freeze(['charisma','leadership','deception','intimidation'])});
export const NATURAL_IDS=freeze(Object.values(NATURAL_GROUPS).flat());
export const RETIRED_IDS=freeze(['movement_speed','coordination','flexibility','reasoning','awareness','composure','willpower','memory','concentration','adaptability','persuasion','negotiation','social_awareness','empathy']);
export const NATURAL_SCHEMA=11;
const exact=(x,ids)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Reflect.ownKeys(x).length===ids.length&&ids.every(id=>Object.hasOwn(x,id));
const valid=(v,min)=>Number.isSafeInteger(v)&&v>=min&&v<=20;
export function validNaturalValues(values){return exact(values,NATURAL_IDS)&&NATURAL_IDS.every(id=>valid(values[id],1));}
export function freshNaturalValues(){return freeze(Object.fromEntries(NATURAL_IDS.map(id=>[id,1])));}
export function naturalMaxHp(endurance){if(!valid(endurance,1))throw new RangeError('invalid natural endurance');return 24+4*(endurance-1);}
// Pure preflight, not a save conversion. Preserve source and refuse ambiguous investments.
export function stageLegacyNaturalValues(values){
 const all=[...NATURAL_IDS,...RETIRED_IDS];
 if(!exact(values,all)||!all.every(id=>valid(values[id],0)))throw new TypeError('invalid legacy natural values');
 const legacy=freeze({...values});
 const retainedOutOfRange=freeze(NATURAL_IDS.filter(id=>legacy[id]<1));
 const retiredNonBaseline=freeze(RETIRED_IDS.filter(id=>legacy[id]!==1));
 if(retainedOutOfRange.length||retiredNonBaseline.length)return freeze({ready:false,legacy,retainedOutOfRange,retiredNonBaseline});
 const active=freeze(Object.fromEntries(NATURAL_IDS.map(id=>[id,legacy[id]])));
 return freeze({ready:true,schema:NATURAL_SCHEMA,active,legacy});
}


// Pure V10 -> V11 preflight. Never write or reinterpret a historical save.
export function stageV10NaturalValues(values){
 if(!validV10NaturalValues(values))throw new TypeError('invalid V10 natural values');
 const legacy=freeze({...values});
 // An invested retired attribute needs an explicit policy before save conversion.
 // Do not transfer points or silently discard the original investment.
 const retiredNonBaseline=freeze(legacy.empathy===1?[]:['empathy']);
 if(retiredNonBaseline.length)return freeze({ready:false,legacy,retiredNonBaseline});
 const active=freeze(Object.fromEntries(NATURAL_IDS.map(id=>[id,legacy[id]])));
 return freeze({ready:true,schema:NATURAL_SCHEMA,active,legacy,retiredNonBaseline});
}

// Shared deterministic evaluator; context/availability and commit remain the
// caller's existing authority. Validate every branch before resolution.
export function evaluateNaturalRequirement(values,requirement){
 if(!validNaturalValues(values))throw new TypeError('invalid natural values for requirement');
 let nodes=0;
 function visit(r,depth){
  if(++nodes>128||depth>8||r===null||typeof r!=='object'||Array.isArray(r))throw new TypeError('invalid natural requirement tree');
  if(r.kind==='always'){
   if(!exact(r,['kind']))throw new TypeError('invalid unconditional requirement');
   return true;
  }
  if(r.kind==='minimum'){
   if(!exact(r,['kind','attribute_id','minimum'])||!NATURAL_IDS.includes(r.attribute_id)||!valid(r.minimum,1))throw new TypeError('invalid natural minimum requirement');
   return values[r.attribute_id]>=r.minimum;
  }
  if(!['all','any'].includes(r.kind)||!exact(r,['kind','conditions'])||!Array.isArray(r.conditions)||r.conditions.length<1||r.conditions.length>32||Reflect.ownKeys(r.conditions).length!==r.conditions.length+1||!Array.from({length:r.conditions.length},(_,i)=>Object.hasOwn(r.conditions,i)).every(Boolean))throw new TypeError('invalid natural requirement group');
  const results=r.conditions.map(x=>visit(x,depth+1));
  return r.kind==='all'?results.every(Boolean):results.some(Boolean);
 }
 return visit(requirement,0);
}
// Ordered authored variants, one explicit final fallback. Returns an ID only.
export function selectNaturalOutcome(values,variants){
 if(!validNaturalValues(values)||!Array.isArray(variants)||variants.length<1||variants.length>32||Reflect.ownKeys(variants).length!==variants.length+1)throw new TypeError('invalid natural outcome variants');
 const ids=new Set();
 const results=Array.from({length:variants.length},(_,i)=>{
  if(!Object.hasOwn(variants,i))throw new TypeError('missing natural outcome variant');
  const v=variants[i];
  if(!exact(v,['outcome_id','requirement'])||typeof v.outcome_id!=='string'||!/^[A-Za-z0-9_-]{1,64}$/.test(v.outcome_id)||ids.has(v.outcome_id)||(v.requirement?.kind==='always')!==(i===variants.length-1))throw new TypeError('invalid authored natural outcome');
  ids.add(v.outcome_id);
  return evaluateNaturalRequirement(values,v.requirement);
 });
 return variants[results.indexOf(true)].outcome_id;
}
