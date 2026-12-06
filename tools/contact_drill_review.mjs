// Inactive staged drill adapter. Trusted coordinator data only, not a public
// command API. No storage, actual contact authority, clock advancement or receipt
// publication. Caller must authenticate immutable definitions and prior history,
// authenticate observations, reject reused command IDs (even zero-credit ones),
// and publish effect/clock/receipt/history atomically through the existing host.
import {createPilotMasteryReview,MAX_REVIEW_TICK} from './pilot_mastery_review.mjs';
import {createContactBiasReview} from './contact_bias_review.mjs';
export const CONTACT_DRILL_ROW='TRAIN_CONTACT_BIAS';
const ROOT='AB-00001-N01', CORE='AB-00001', WINDOW=60000, SLOT=10000, HOLD=5000;
const exact=(o,k)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const check=x=>{if(!x)throw Error('invalid Contact Bias drill review input');};
const scope=['worldId','epochId','actorId','revision'];
export function createContactDrillReview(catalog,policy,daySlice){
  check(typeof daySlice==='function');
  const mastery=createPilotMasteryReview(policy),effect=createContactBiasReview(catalog,policy);
  return Object.freeze({stage(frame,action,observations,history){
    check(exact(frame,[...scope,'nowMs','locationId','clock','inTransit','access','limbUsable','actor']));
    check(scope.slice(0,3).every(k=>id(frame[k]))&&nat(frame.revision)&&nat(frame.nowMs)&&frame.nowMs<=MAX_REVIEW_TICK);
    check(frame.locationId==='LOC-0001'&&frame.clock===true&&frame.inTransit===false&&frame.access===true&&frame.limbUsable===true);
    check(exact(frame.actor,['actorId','coreId','rank','awakenedAtMs'])&&frame.actor.actorId===frame.actorId&&frame.actor.coreId===CORE);
    check(exact(action,[...scope,'commandId','rowId','startMs','endMs','techniqueId','surfaceId']));
    check(scope.every(k=>action[k]===frame[k])&&id(action.commandId)&&id(action.surfaceId)&&action.rowId===CONTACT_DRILL_ROW&&action.techniqueId===ROOT);
    check(action.startMs===frame.nowMs&&nat(action.endMs)&&action.endMs<=MAX_REVIEW_TICK&&action.endMs>action.startMs&&action.endMs-action.startMs<=WINDOW);
    const bounds={awakenedAtMs:frame.actor.awakenedAtMs,asOfMs:action.startMs};
    const before=mastery.replay(CORE,frame.actor.rank,history,bounds);
    check(before.available.includes(ROOT)&&Array.isArray(observations)&&observations.length<=6);
    const next=history.map(s=>({...s})), added=[], effects=[];
    let lastSlot=-1,qualifyingMs=0;
    for(const obs of observations){
      check(exact(obs,['slot','meaningful','contact'])&&nat(obs.slot)&&obs.slot<6&&obs.slot>lastSlot&&typeof obs.meaningful==='boolean');
      const c=obs.contact;
      check(c&&c.surfaceId===action.surfaceId&&c.contactId===action.commandId+'-'+obs.slot);
      const slotStart=action.startMs+obs.slot*SLOT;
      check(c.startMs>=slotStart&&c.endMs<=slotStart+HOLD&&c.endMs<=action.endMs);
      const modifier=effect.reference(frame.actor,ROOT,c,next);
      effects.push({slot:obs.slot,startMs:c.startMs,endMs:c.endMs,modifier});
      // Meaningfulness is an authenticated observation, not decided by this
      // calculator. A caller cannot supply a weight, result or mastery amount.
      if(obs.meaningful){
        qualifyingMs+=c.heldMs;
        let cursor=c.startMs,part=0;
        while(cursor!==null){
          check(part<2);
          const d=daySlice(cursor,c.endMs);
          check(d&&d.start_ms===cursor&&nat(d.end_ms)&&d.end_ms>cursor&&d.end_ms<=c.endMs&&d.next_start_ms===(d.end_ms===c.endMs?null:d.end_ms));
          const s={id:action.commandId+':'+obs.slot+':'+part++,technique:ROOT,dayStart:d.day_start_ms,start:d.start_ms,end:d.end_ms};
          added.push(s);next.push(s);cursor=d.next_start_ms;
        }
      }
      lastSlot=obs.slot;
    }
    check(qualifyingMs<=30000);
    const after=mastery.replay(CORE,frame.actor.rank,next,{...bounds,asOfMs:action.endMs});
    const interrupted=action.endMs-action.startMs<WINDOW;
    const outcome=interrupted?(qualifyingMs?'interrupted_observed':'interrupted_no_qualifying_evidence'):
      qualifyingMs===30000?'completed_observed':qualifyingMs?'completed_partial':'completed_no_qualifying_evidence';
    // These typed result labels are not public receipts or approved prose.
    // The host uses only after successful atomic commit. No mastery effect on retry.
    return {commandId:action.commandId,elapsedMs:action.endMs-action.startMs,qualifyingMs,
      outcome,effects,addedSlices:added,masteryDelta:after.core-before.core,mastery:after,
      newlyAvailable:after.available.filter(x=>!before.available.includes(x))};
  }});
}
