// Shared natural human attribute definitions and review-only age-free genesis.
// No default policy, no persistence writer, no progression or ability resource.
// Trusted engine caller must pin a reviewed policy and commit state atomically.
export const ATTRIBUTE_CATALOG=Object.freeze([{"group":"Physical","name":"Strength","id":"strength","description":"Physical force; lifting, carrying, pushing and pulling."},{"group":"Physical","name":"Agility","id":"agility","description":"Controlled movement and changes in posture or direction."},{"group":"Physical","name":"Endurance","id":"endurance","description":"Sustained physical exertion."},{"group":"Physical","name":"Movement speed","id":"movement_speed","description":"Straight-line locomotion and pursuit."},{"group":"Physical","name":"Durability","id":"durability","description":"Resistance to physical tissue damage."},{"group":"Physical","name":"Dexterity","id":"dexterity","description":"Precise hand and finger control."},{"group":"Physical","name":"Flexibility","id":"flexibility","description":"Usable joint mobility."},{"group":"Physical","name":"Coordination","id":"coordination","description":"Synchronization of body movements."},{"group":"Physical","name":"Balance","id":"balance","description":"Maintaining a stable posture."},{"group":"Physical","name":"Recovery","id":"recovery","description":"Eligible natural physiological recovery."},{"group":"Mental","name":"Intelligence","id":"intelligence","description":"Understanding complex concepts."},{"group":"Mental","name":"Perception","id":"perception","description":"Detecting accessible sensory information."},{"group":"Mental","name":"Willpower","id":"willpower","description":"Sustaining intentional effort under pressure."},{"group":"Mental","name":"Awareness","id":"awareness","description":"Understanding immediate surroundings."},{"group":"Mental","name":"Composure","id":"composure","description":"Maintaining control under stress."},{"group":"Mental","name":"Memory","id":"memory","description":"Retrieving acquired information."},{"group":"Mental","name":"Concentration","id":"concentration","description":"Sustaining attention."},{"group":"Mental","name":"Reasoning","id":"reasoning","description":"Drawing supported conclusions."},{"group":"Mental","name":"Creativity","id":"creativity","description":"Recognizing alternative approaches."},{"group":"Mental","name":"Adaptability","id":"adaptability","description":"Adjusting to changed circumstances."},{"group":"Social","name":"Charisma","id":"charisma","description":"Interpersonal presentation."},{"group":"Social","name":"Persuasion","id":"persuasion","description":"Communicating reasons for cooperation."},{"group":"Social","name":"Empathy","id":"empathy","description":"Interpreting emotional signals."},{"group":"Social","name":"Leadership","id":"leadership","description":"Organizing willing participants."},{"group":"Social","name":"Deception","id":"deception","description":"Presenting plausible misleading accounts."},{"group":"Social","name":"Intimidation","id":"intimidation","description":"Communicating credible interpersonal pressure."},{"group":"Social","name":"Negotiation","id":"negotiation","description":"Finding mutually acceptable terms."},{"group":"Social","name":"Social awareness","id":"social_awareness","description":"Recognizing social context and roles."}].map(Object.freeze));
export const ATTRIBUTE_STATE_VERSION='actor-natural-attributes-v1';
export const NATURAL_ATTRIBUTE_MAX=20;
const ids=Object.freeze(ATTRIBUTE_CATALOG.map(a=>a.id));
const exact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&
 (Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null)&&
 Reflect.ownKeys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k)&&
 Object.getOwnPropertyDescriptor(v,k).enumerable&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,k),'value'));
const token=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(v)&&!['__proto__','constructor','prototype'].includes(v);
const scopeKeys=['world_id','epoch_id','actor_id'];
const stateKeys=['version',...scopeKeys,'policy_id','values'];
const validScope=s=>exact(s,scopeKeys)&&scopeKeys.every(k=>token(s[k]));
const stat=n=>Number.isSafeInteger(n)&&n>=0&&n<=NATURAL_ATTRIBUTE_MAX;
export function validAttributeValues(v){return exact(v,ids)&&ids.every(k=>stat(v[k]));}
export function validAttributePolicy(p){
 return exact(p,['id','ranges'])&&token(p.id)&&exact(p.ranges,ids)&&
 ids.every(k=>{const r=p.ranges[k];return exact(r,['min','max'])&&stat(r.min)&&stat(r.max)&&r.min<=r.max;});
}
function stableHash(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0;}
export function validateActorAttributes(state,scope,policyId){
 return validScope(scope)&&token(policyId)&&exact(state,stateKeys)&&
 state.version===ATTRIBUTE_STATE_VERSION&&state.policy_id===policyId&&
 scopeKeys.every(k=>state[k]===scope[k])&&validAttributeValues(state.values);
}
// Pure genesis only. Existing durable state must be loaded, never regenerated.
// Ranges are explicit reviewed inputs; min=max supports authored NPC values.
export function initializeActorAttributes({scope,policy,existing}){
 if(existing!==null||!validScope(scope)||!validAttributePolicy(policy))throw Error('attribute genesis denied');
 const values=Object.fromEntries(ids.map(k=>{
  const {min,max}=policy.ranges[k];
  return [k,min+stableHash(JSON.stringify([ATTRIBUTE_STATE_VERSION,scope.world_id,scope.epoch_id,scope.actor_id,policy.id,k]))%(max-min+1)];
 }));
 const state={version:ATTRIBUTE_STATE_VERSION,...scope,policy_id:policy.id,values};
 if(!validateActorAttributes(state,scope,policy.id))throw Error('invalid attribute genesis');
 return Object.freeze({...state,values:Object.freeze(values)});
}
