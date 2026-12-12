// Internal, gateway-instance-local optimization of deterministic historical NPC replay.
// All receipt, causal, policy, checkpoint and CAS validation remains in the gateway.
// Never use a persisted cache or this helper as an admission or current-action authority.
import {stageNpcClockWindows} from './m1a_npc_clock_windows.mjs';

export function createHistoricalNpcClockReplay({maxEntries=16,maxChars=4_000_000,minIntervalMs=60_000}={}){
 if(!Number.isSafeInteger(maxEntries)||maxEntries<0||maxEntries>16||
    !Number.isSafeInteger(maxChars)||maxChars<0||maxChars>4_000_000||
    !Number.isSafeInteger(minIntervalMs)||minIntervalMs<60_000)throw Error('invalid historical clock cache budget');
 const entries=new Map();
 let chars=0;
 return function replay(snapshot,{start_ms,end_ms}){
  // These snapshots are internal JSON-shaped outputs of the pinned clock reducer.
  // Short/invalid intervals and disabled caches retain the original reducer path.
  if(!maxEntries||!maxChars||!Number.isSafeInteger(start_ms)||!Number.isSafeInteger(end_ms)||
     end_ms-start_ms<minIntervalMs)return stageNpcClockWindows(snapshot,{start_ms,end_ms});
  const key=start_ms+':'+end_ms,input=JSON.stringify(snapshot);
  const prior=entries.get(key);
  if(prior&&prior.input===input){
   entries.delete(key);entries.set(key,prior);
   return JSON.parse(prior.output); // Never expose retained objects.
  }
  // The bytes checked for reuse must be the exact bytes consumed on a miss.
  const result=stageNpcClockWindows(JSON.parse(input),{start_ms,end_ms});
  const output=JSON.stringify(result),size=key.length+input.length+output.length;
  if(size>maxChars)return result;
  if(prior){chars-=prior.size;entries.delete(key);}
  while(entries.size>=maxEntries||chars+size>maxChars){
   const first=entries.keys().next().value,old=entries.get(first);
   chars-=old.size;entries.delete(first);
  }
  entries.set(key,{input,output,size});chars+=size;
  return result; // Fresh reducer output; retained cache is immutable strings only.
 };
}
