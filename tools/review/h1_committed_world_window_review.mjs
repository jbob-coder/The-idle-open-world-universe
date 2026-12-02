// Review-only proposal: bind one private H1 effect batch to a coordinator-verified world commit.
// The actual world host must still authenticate the source of the window and effect admissions.
import {replayH1PrivateCheckpoint} from './h1_private_replay_review.mjs';

const fields=['world_id','epoch_id','command_id','before_revision','after_revision','start_ms','end_ms'];
const batchFields=['world_id','epoch_id','command_id','before_revision','after_revision','effects'];
const exact=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&
 Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const need=(v,m)=>{if(!v)throw Error(m);};

export function bindH1ToCommittedWorldWindow({verifiedCommit,trustedOrigin,admittedPrefix,admittedBatch}){
 need(exact(verifiedCommit,fields)&&[verifiedCommit.world_id,verifiedCommit.epoch_id,verifiedCommit.command_id].every(id)&&
  [verifiedCommit.before_revision,verifiedCommit.after_revision,verifiedCommit.start_ms,verifiedCommit.end_ms].every(integer)&&
  verifiedCommit.after_revision===verifiedCommit.before_revision+1&&verifiedCommit.end_ms>verifiedCommit.start_ms,
 'invalid verified world commit');
 need(exact(admittedBatch,batchFields)&&batchFields.filter(k=>k!=='effects').every(k=>admittedBatch[k]===verifiedCommit[k])&&
  Array.isArray(admittedBatch.effects),'private batch is not bound to this world commit');
 const before=replayH1PrivateCheckpoint({trustedOrigin,admittedEffects:admittedPrefix});
 need(before.origin.world_id===verifiedCommit.world_id&&before.origin.epoch_id===verifiedCommit.epoch_id&&
  before.state.through_ms===verifiedCommit.start_ms,'private health prefix does not cover world start');
 const checkpoint=replayH1PrivateCheckpoint({trustedOrigin,admittedEffects:[...admittedPrefix,...admittedBatch.effects]});
 // Replay already requires continuity and orders timed effects at the evaluated watermark.
 // Equality at the end also rejects omitted zero-heal spans and out-of-window effects.
 need(checkpoint.state.through_ms===verifiedCommit.end_ms,'private health coverage differs from committed world window');
 return {world_id:verifiedCommit.world_id,epoch_id:verifiedCommit.epoch_id,
  command_id:verifiedCommit.command_id,world_revision:verifiedCommit.after_revision,checkpoint};
}
