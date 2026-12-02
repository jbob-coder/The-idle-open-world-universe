// Review-only Godseed H1 private replay seam. No game host imports this module.
// Trusted inputs must come from a coordinator; this module does not admit commands or select policy.
const format='godseed-h1-private-replay-review-v1';
const scope=['world_id','epoch_id','actor_id','policy_version'];
const originKeys=[...scope,'initialization_id','activation_ms','current_hp','max_hp'];
const common=[...scope,'event_id','expected_revision','kind'];
const stateKeys=['current_hp','max_hp','through_ms','revision','last_event_id'];
const exact=(o,k)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&
 Object.keys(o).length===k.length&&k.every(p=>Object.hasOwn(o,p));
const need=(b,m)=>{if(!b)throw Error(m);};
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(v);
const equalRecord=(a,b,keys)=>exact(a,keys)&&keys.every(k=>a[k]===b[k]);
const effectKeys=e=>[...common,...(e.kind==='coverage'?['from_ms','to_ms','gain']:['at_ms','loss'])];

export function replayH1PrivateCheckpoint({trustedOrigin,admittedEffects}){
 need(exact(trustedOrigin,originKeys)&&[...scope,'initialization_id'].every(k=>id(trustedOrigin[k]))&&
  integer(trustedOrigin.activation_ms)&&integer(trustedOrigin.current_hp)&&integer(trustedOrigin.max_hp)&&
  trustedOrigin.max_hp>0&&trustedOrigin.current_hp<=trustedOrigin.max_hp,'invalid trusted health origin');
 need(Array.isArray(admittedEffects),'missing coordinator effects');
 const origin=Object.fromEntries(originKeys.map(k=>[k,trustedOrigin[k]]));
 const state={current_hp:origin.current_hp,max_hp:origin.max_hp,through_ms:origin.activation_ms,revision:0,last_event_id:null};
 const private_effects=[],seen=new Set();
 for(const event of admittedEffects){
  need(event&&(event.kind==='coverage'||event.kind==='damage')&&exact(event,effectKeys(event))&&
   scope.every(k=>event[k]===origin[k])&&id(event.event_id)&&!seen.has(event.event_id)&&
   event.expected_revision===state.revision,'invalid or duplicate coordinator effect');
  if(event.kind==='coverage'){
   // Overlaps must already be reduced by the coordinator to the strictly new suffix.
   need(event.from_ms===state.through_ms&&integer(event.to_ms)&&event.to_ms>event.from_ms&&
    integer(event.gain)&&event.gain<=state.max_hp-state.current_hp,'invalid recovery effect');
   state.current_hp+=event.gain;
   state.through_ms=event.to_ms;
  }else{
   need(event.at_ms===state.through_ms&&integer(event.loss)&&event.loss<=state.current_hp,'invalid instantaneous effect');
   state.current_hp-=event.loss;
  }
  ++state.revision;
  state.last_event_id=event.event_id;
  seen.add(event.event_id);
  private_effects.push(Object.fromEntries(effectKeys(event).map(k=>[k,event[k]])));
 }
 return {format,origin,state,private_effects};
}

export function verifyH1PrivateCheckpoint({trustedOrigin,admittedEffects,checkpoint}){
 const expected=replayH1PrivateCheckpoint({trustedOrigin,admittedEffects});
 need(exact(checkpoint,['format','origin','state','private_effects'])&&checkpoint.format===expected.format&&
  equalRecord(checkpoint.origin,expected.origin,originKeys)&&equalRecord(checkpoint.state,expected.state,stateKeys),
 'private health checkpoint diverges from replay');
 need(Array.isArray(checkpoint.private_effects)&&checkpoint.private_effects.length===expected.private_effects.length&&
  expected.private_effects.every((e,i)=>equalRecord(checkpoint.private_effects[i],e,effectKeys(e))),
 'private health history diverges from coordinator effects');
 return expected;
}
