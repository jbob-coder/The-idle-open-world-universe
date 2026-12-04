// Review-only D3/D5 contract. Never call with authority supplied by the player/UI.
// The trusted host must authenticate the checkpoint, approved policy and evidence
// resolver; this module validates their binding, not the underlying provenance.
export const NATURAL_DEFINITIONS='natural-human-reference-v1';
export const NATURAL_ORIGIN_FORMAT='natural-human-origin-review-v1';
export const NATURAL_ATTRIBUTE_IDS=Object.freeze([
 'strength','agility','endurance','movement_speed','durability','dexterity',
 'flexibility','coordination','balance','recovery',
 'intelligence','perception','willpower','awareness','composure','memory',
 'concentration','reasoning','creativity','adaptability',
 'charisma','persuasion','empathy','leadership','deception','intimidation',
 'negotiation','social_awareness'
]);
const MAX_TICK=315537897599999;
const ID=/^[A-Za-z0-9_-]{1,128}$/;
const DIGEST=/^[a-f0-9]{64}$/;
const id=v=>typeof v==='string'&&ID.test(v);
const integer=v=>Number.isSafeInteger(v)&&v>=0;
const value=v=>Number.isInteger(v)&&v>=0&&v<=20;
// Only ordinary own enumerable data properties, never inherited/accessor fields.
function exact(o,keys){
 if(o===null||typeof o!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(o)))return false;
 const own=Reflect.ownKeys(o);
 return own.length===keys.length&&keys.every(k=>{
  const d=Object.getOwnPropertyDescriptor(o,k);
  return d&&d.enumerable&&Object.hasOwn(d,'value');
 });
}
const binding=['origin_id','world_id','epoch_id','actor_id','revision','now_ms',
 'checkpoint_digest','definitions_version','policy_version'];
const kinds=Object.freeze(['authored_baseline','generated_baseline','validated_non_age_migration']);
function validAnchor(a){
 return exact(a,binding)&&['origin_id','world_id','epoch_id','actor_id','policy_version'].every(k=>id(a[k]))&&
  integer(a.revision)&&integer(a.now_ms)&&a.now_ms<=MAX_TICK&&
  typeof a.checkpoint_digest==='string'&&DIGEST.test(a.checkpoint_digest)&&
  a.definitions_version===NATURAL_DEFINITIONS;
}
export function bindNaturalAttributeOriginCandidate(anchor,origin,resolveEvidence){
 if(!validAnchor(anchor)||!exact(origin,['format',...binding,'attributes'])||
    origin.format!==NATURAL_ORIGIN_FORMAT||
    !binding.every(k=>origin[k]===anchor[k])||
    !exact(origin.attributes,NATURAL_ATTRIBUTE_IDS)||typeof resolveEvidence!=='function')return null;
 // Snapshot caller values before invoking the trusted resolver.
 const scope=Object.freeze(Object.fromEntries(binding.map(k=>[k,anchor[k]])));
 const claims=[];
 const seen=new Set();
 for(const attribute_id of NATURAL_ATTRIBUTE_IDS){
  const entry=origin.attributes[attribute_id];
  if(!exact(entry,['value','evidence_id'])||!value(entry.value)||!id(entry.evidence_id)||
     seen.has(entry.evidence_id))return null;
  seen.add(entry.evidence_id);
  claims.push(Object.freeze({attribute_id,value:entry.value,evidence_id:entry.evidence_id}));
 }
 const evidenceFields=[...binding,'evidence_id','attribute_id','value','source_event_id','source_kind','source_ms'];
 const verified=[];
 for(const claim of claims){
  let record;
  try{record=resolveEvidence(claim.evidence_id);}catch{return null;}
  if(!exact(record,evidenceFields)||!binding.every(k=>record[k]===scope[k])||
     record.evidence_id!==claim.evidence_id||record.attribute_id!==claim.attribute_id||
     record.value!==claim.value||!id(record.source_event_id)||
     !kinds.includes(record.source_kind)||!integer(record.source_ms)||record.source_ms>scope.now_ms)return null;
  verified.push(Object.freeze({attribute_id:claim.attribute_id,evidence_id:claim.evidence_id,
   source_event_id:record.source_event_id,source_kind:record.source_kind,source_ms:record.source_ms}));
 }
 const natural_values=Object.freeze(Object.fromEntries(claims.map(c=>[c.attribute_id,c.value])));
 return Object.freeze({format:NATURAL_ORIGIN_FORMAT,...scope,natural_values,attestations:Object.freeze(verified)});
}
