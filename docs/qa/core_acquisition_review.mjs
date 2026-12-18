// Inactive Node review oracle, not a gameplay writer or admission API.
// Trusted coordinator must authenticate exact definitions, scene/custody facts,
// actor/world scope, current revision, full retained history and clock bounds.
// Commit through the existing host; this stage neither advances time nor writes.
import {canonicalWorldJson} from '../../tools/world_persistence_reference.mjs';
// JSON-only review state: preserve the existing assertions without Node built-ins.
const assert=(condition,message='invalid acquisition review state')=>{if(!condition)throw Error(message);};
assert.deepEqual=(a,b)=>assert(canonicalWorldJson(a)===canonicalWorldJson(b),'acquisition replay mismatch');
const copy=value=>JSON.parse(JSON.stringify(value));
export function createCoreAcquisitionReview(definitions) {
  assert(Array.isArray(definitions)&&definitions.length>0,'empty review registry');
  const registry=new Map();
  for(const entry of definitions){
    assert(entry&&Object.keys(entry).sort().join(',')==='core,potentials'&&typeof entry.core==='string'&&entry.core.length>0&&!registry.has(entry.core),'invalid core registry');
    assert(Array.isArray(entry.potentials)&&entry.potentials.length>0&&Array.from(entry.potentials).every(x=>typeof x==='string'&&x.length>0)&&new Set(entry.potentials).size===entry.potentials.length,'invalid potential registry');
    registry.set(entry.core,new Set(entry.potentials));
  }
  function stage(root,c,p,lateFault=false) {
    assert(c && Object.keys(c).sort().join(',')==='actor,epoch,expected,fragment,id,kind,proof,world');
    assert(typeof c.id==='string' && c.id.length>0 && c.world===root.world && c.epoch===root.epoch);
    const old=root.ops.find(o=>o.cmd.id===c.id);
    if(old){
      assert.deepEqual(c,old.cmd);
      // Fixture-only consistency fence, not complete authoritative replay validation.
      if(old.receipt.effect.kind==='awakened'){
        const e=old.receipt.effect,a=root.actors[c.actor],f=root.fragments[c.fragment];
        assert(a?.core===e.core && a.potential===e.potential && a.basicUnderstanding===true);
        assert.deepEqual(a.acquisition,{fragment:c.fragment,proof:c.proof});
        assert(f?.id===c.fragment && f.inert===true && f.core===e.core && f.potential===e.potential);
      }
      return {next:root,receipt:copy(old.receipt),replayed:true};
    }
    assert(c.expected===root.revision && Object.hasOwn(root.actors,c.actor) && Object.hasOwn(root.fragments,c.fragment));
    assert(p && typeof p.id==='string' && p.id.length>0 && p.id===c.proof && !root.evidence.includes(p.id));
    assert(p.actor===c.actor && p.kind===c.kind && p.fragment===c.fragment && p.eligible===true);
    assert(p.world===c.world && p.epoch===c.epoch && p.expected===c.expected && p.commandId===c.id);
    const n=copy(root),a=n.actors[c.actor],f=n.fragments[c.fragment];
    assert(f.id===c.fragment);
    let effect;
    if(c.kind==='claim'){
      assert(!f.inert && f.custodian===null); f.custodian=c.actor; effect={kind:'claim',fragment:f.id};
    }else if(c.kind==='activate'){
      assert(a.core===null && a.acquisition===null && !f.inert && f.custodian===c.actor);
      // Exact registry supplied by the trusted review coordinator.
      assert(registry.get(f.core)?.has(f.potential),'unregistered core or potential');
      a.core=f.core; a.potential=f.potential; a.basicUnderstanding=true; a.acquisition={fragment:f.id,proof:p.id};
      f.inert=true; effect={kind:'awakened',fragment:f.id,core:a.core,potential:a.potential,basicUnderstanding:true};
    }else throw Error('unsupported action');
    if(lateFault)throw Error('injected late fault');
    n.evidence.push(p.id); n.revision++;
    const receipt={id:c.id,actor:c.actor,revision:n.revision,effect};
    n.ops.push({cmd:copy(c),receipt:copy(receipt)});
    return {next:n,receipt,replayed:false};
  }
  return Object.freeze({stage});
}
