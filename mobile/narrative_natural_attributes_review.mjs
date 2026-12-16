// Explicit, trusted review composition; never infer stats from biography or UI.
import {validateAgeFreeProfile} from './age_free_profile_candidate.mjs';
import {NATURAL_ATTRIBUTE_IDS,validNaturalBalancePolicy} from '../tools/b2_training.mjs';
import {freshNaturalValues} from '../tools/natural_attributes_v10.mjs';
const backgrounds=Object.freeze(['machinery','hardship','family','healthcare','moving','custom']);
const exact=(x,k)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Reflect.ownKeys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
const copy=x=>JSON.parse(JSON.stringify(x));
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const ok=(v,m)=>{if(!v)throw Error(m);};
// Equal-budget, small adjustments are a constraint of this *review fixture*,
// not an approved universal character rule or a claim of lived experience.
// Current owner rule: all natural attributes start at one, independently of
// biography. Keep V1 below only for explicitly pinned historical review worlds.
export function createStartingAttributeReview(basePolicy){
 ok([8,9,10].includes(basePolicy?.version)&&validNaturalBalancePolicy(basePolicy),'valid explicit natural calibration required');
 const p=copy(basePolicy);
 p.initial_values=p.version===10?freshNaturalValues():Object.fromEntries(NATURAL_ATTRIBUTE_IDS.map(id=>[id,1]));
 if(p.version!==10)p.initial_value=1;
 ok(validNaturalBalancePolicy(p),'invalid starting attribute policy');
 return freeze(p);
}
export function createBackgroundNaturalReview(config){
 if(config?.version===2){
  ok(exact(config,['version','policy_id','base_policy'])&&config.policy_id==='A02-ALL-ATTRIBUTES-ONE','explicit all-one starting policy required');
  const policy=createStartingAttributeReview(config.base_policy);
  return Object.freeze({resolve(profile){
   ok(arguments.length===1&&validateAgeFreeProfile(profile)&&backgrounds.includes(profile.background),'validated age-free profile required');
   return policy;
  }});
 }
 ok(exact(config,['version','policy_id','base_policy','adjustments'])&&config.version===1&&config.policy_id==='A02-BACKGROUND-NATURAL-REVIEW','explicit background attribute mapping required');
 ok(config.base_policy?.version===8&&validNaturalBalancePolicy(config.base_policy),'valid V8 baseline required');
 ok(exact(config.adjustments,backgrounds),'complete reviewed background mapping required');
 const policies={};
 for(const background of backgrounds){
  const changes=config.adjustments[background];
  ok(changes&&typeof changes==='object'&&!Array.isArray(changes),'invalid background adjustments');
  const keys=Reflect.ownKeys(changes);
  ok(keys.every(k=>NATURAL_ATTRIBUTE_IDS.includes(k)&&Number.isInteger(changes[k])&&changes[k]!==0&&Math.abs(changes[k])<=2),'invalid reviewed attribute adjustment');
  ok(keys.reduce((sum,k)=>sum+changes[k],0)===0&&(background==='custom'?keys.length===0:keys.length>0),'review budget or custom background mismatch');
  const p=copy(config.base_policy);
  for(const k of keys)p.initial_values[k]+=changes[k];
  p.initial_value=p.initial_values.balance;
  ok(validNaturalBalancePolicy(p),'background attribute bounds violated');
  policies[background]=freeze(p);
 }
 return Object.freeze({resolve(profile){
  ok(arguments.length===1&&validateAgeFreeProfile(profile)&&Object.hasOwn(policies,profile.background),'validated age-free profile required');
  return policies[profile.background];
 }});
}
