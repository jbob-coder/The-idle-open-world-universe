// Review-only boundary. The caller must be the authenticated world coordinator.
// revision/now_ms/checkpoint_digest in the origin refer to the PRE-admission head.
import {bindNaturalAttributeOriginCandidate} from './natural_attribute_origin_candidate.mjs';
const FORMAT='natural-origin-admission-review-v1';
const int=n=>Number.isSafeInteger(n)&&n>=0;
const id=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(s);
const hash=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
function exact(o,keys){
 if(o===null||typeof o!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(o)))return false;
 return Reflect.ownKeys(o).length===keys.length&&keys.every(k=>{
  const d=Object.getOwnPropertyDescriptor(o,k);return d&&d.enumerable&&Object.hasOwn(d,'value');
 });
}
// A prepared origin is not admitted. Its deterministic bytes never contain the
// hash of the world record into which those bytes will be committed.
export function prepareNaturalAdmissionCandidate(anchor,origin,resolveEvidence,context,digest){
 if(!exact(context,['admission_id','actor_visible_revision'])||!id(context.admission_id)||
    !int(context.actor_visible_revision)||typeof digest!=='function')return null;
 const {admission_id,actor_visible_revision}=context;
 const bound=bindNaturalAttributeOriginCandidate(anchor,origin,resolveEvidence);
 if(!bound||bound.revision===Number.MAX_SAFE_INTEGER||actor_visible_revision>bound.revision)return null;
 const origin_bytes=JSON.stringify(bound);
 let origin_digest;try{origin_digest=digest(origin_bytes);}catch{return null;}
 if(!hash(origin_digest))return null;
 const receipt=Object.freeze({format:FORMAT,admission_id,origin_id:bound.origin_id,
  world_id:bound.world_id,epoch_id:bound.epoch_id,actor_id:bound.actor_id,
  pre_world_revision:bound.revision,pre_checkpoint_digest:bound.checkpoint_digest,
  committed_world_revision:bound.revision+1,actor_visible_revision,now_ms:bound.now_ms,origin_digest});
 return Object.freeze({origin_bytes,receipt});
}
// The host extracts head, stored origin bytes and receipt from ONE authenticated
// committed snapshot. Revalidate the exact historical evidence, never regenerate
// baseline values. A synthetic head/resolver or a checksum alone is not authority.
export function bindCommittedNaturalAdmissionCandidate(anchor,origin,resolveEvidence,context,committed,digest){
 const prepared=prepareNaturalAdmissionCandidate(anchor,origin,resolveEvidence,context,digest);
 if(!prepared||!exact(committed,['head','origin_bytes','receipt'])||committed.origin_bytes!==prepared.origin_bytes)return null;
 const expected=prepared.receipt,actual=committed.receipt,head=committed.head;
 const fields=Object.keys(expected);
 if(!exact(actual,fields)||!fields.every(k=>actual[k]===expected[k])||
    !exact(head,['world_id','epoch_id','actor_id','world_revision','actor_visible_revision','now_ms','checkpoint_digest'])||
    !['world_id','epoch_id','actor_id','actor_visible_revision','now_ms'].every(k=>head[k]===expected[k])||
    head.world_revision!==expected.committed_world_revision||!hash(head.checkpoint_digest)||
    head.checkpoint_digest===expected.pre_checkpoint_digest)return null;
 // Post digest is external to the hashed world bytes; actor-visible history is
 // unchanged by this private administrative admission, not a gameplay action.
 return Object.freeze({origin_id:expected.origin_id,admission_id:expected.admission_id,
  world_id:expected.world_id,epoch_id:expected.epoch_id,actor_id:expected.actor_id,
  world_revision:head.world_revision,actor_visible_revision:head.actor_visible_revision,
  now_ms:head.now_ms,checkpoint_digest:head.checkpoint_digest,origin_digest:expected.origin_digest,
  natural_values:Object.freeze(JSON.parse(prepared.origin_bytes).natural_values)});
}
