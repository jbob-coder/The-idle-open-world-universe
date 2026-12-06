// Review-only revision of #100's synthetic acceptance oracle, not gameplay.
// Owner rules: 456ac472 / #287; D5 requires independent 01/02/03/04 review.
import assert from 'node:assert/strict';
import {test} from 'node:test';
const copy = structuredClone;
const actor = () => ({core:null,potential:null,basicUnderstanding:false,acquisition:null});
const fragment = (id,potential) => ({id,core:'fixture-core',potential,custodian:null,inert:false});
const fixture = () => ({world:'W',epoch:1,revision:0,actors:{A:actor(),B:actor()},fragments:{M:fragment('M','fixture-low'),N:fragment('N','fixture-high')},ops:[],evidence:[]});
const command = (s,a,kind,f,id=`op${s.revision}`) => ({world:s.world,epoch:s.epoch,expected:s.revision,id,actor:a,kind,fragment:f,proof:`${a}:${kind}:${f}:${id}`});
// Synthetic trusted evidence, not a production authentication or custody API.
const proof = c => ({id:c.proof,actor:c.actor,kind:c.kind,fragment:c.fragment,world:c.world,epoch:c.epoch,expected:c.expected,commandId:c.id,eligible:true});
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
    // Only the test catalog is registered here; real catalog authority is not implemented.
    assert(f.core==='fixture-core' && ['fixture-low','fixture-high'].includes(f.potential));
    a.core=f.core; a.potential=f.potential; a.basicUnderstanding=true; a.acquisition={fragment:f.id,proof:p.id};
    f.inert=true; effect={kind:'awakened',fragment:f.id,core:a.core,potential:a.potential,basicUnderstanding:true};
  }else throw Error('unsupported action');
  if(lateFault)throw Error('injected late fault');
  n.evidence.push(p.id); n.revision++;
  const receipt={id:c.id,actor:c.actor,revision:n.revision,effect};
  n.ops.push({cmd:copy(c),receipt:copy(receipt)});
  return {next:n,receipt,replayed:false};
}
const apply=(s,a,k,f)=>{const c=command(s,a,k,f);return stage(s,c,proof(c)).next;};
const reject=(s,c,p=proof(c),fault=false)=>{const before=copy(s);assert.throws(()=>stage(s,c,p,fault));assert.deepEqual(s,before);};
const claimed=()=>apply(fixture(),'A','claim','M');
const awakened=()=>apply(claimed(),'A','activate','M');
test('fresh actors have no preselection, age, natural milestone or core',()=>{assert.deepEqual(fixture().actors.A,actor());});
test('possession grants nothing',()=>{const s=claimed();assert.deepEqual(s.actors.A,actor());assert.equal(s.fragments.M.inert,false);});
test('valid activation guarantees exact core, fixed potential and basic understanding',()=>{const s=awakened();assert.deepEqual(s.actors.A,{core:'fixture-core',potential:'fixture-low',basicUnderstanding:true,acquisition:{fragment:'M',proof:'A:activate:M:op1'}});});
test('spent fragment remains inert with stable identity and custody',()=>{const s=awakened();assert.deepEqual(s.fragments.M,{...fragment('M','fixture-low'),custodian:'A',inert:true});});
test('another fragment with the same core may carry different potential',()=>{let s=awakened();s=apply(s,'B','claim','N');s=apply(s,'B','activate','N');assert.equal(s.actors.B.core,s.actors.A.core);assert.equal(s.actors.B.potential,'fixture-high');});
test('unowned fragment cannot activate',()=>{const s=fixture();reject(s,command(s,'A','activate','M'));});
test('foreign custodian cannot activate',()=>{const s=claimed();reject(s,command(s,'B','activate','M'));});
test('ineligible interaction leaves core and fragment unchanged',()=>{const s=claimed(),c=command(s,'A','activate','M');reject(s,c,{...proof(c),eligible:false});});
test('already awakened actor cannot spend second fragment',()=>{const s=apply(awakened(),'A','claim','N');reject(s,command(s,'A','activate','N'));assert.equal(s.fragments.N.inert,false);});
test('inert fragment cannot activate again',()=>{const s=awakened();reject(s,command(s,'A','activate','M'));reject(s,command(s,'B','claim','M'));});
test('same revision claims serialize without duplicate custody',()=>{const s=fixture(),b=command(s,'B','claim','M','other'),n=claimed();reject(n,b);reject(n,command(n,'B','claim','M'));assert.equal(n.fragments.M.custodian,'A');});
test('reverse claim order has no forced player priority',()=>{const s=apply(fixture(),'B','claim','M');reject(s,command(s,'A','claim','M'));});
test('foreign fragment proof rejected',()=>{const s=claimed(),c=command(s,'A','activate','M');reject(s,c,{...proof(c),fragment:'N'});});
test('foreign actor or action proof rejected',()=>{const s=claimed(),c=command(s,'A','activate','M');reject(s,c,{...proof(c),actor:'B'});reject(s,c,{...proof(c),kind:'claim'});});
test('late fault preserves original unawakened actor and unused fragment',()=>{const s=claimed(),c=command(s,'A','activate','M');reject(s,c,proof(c),true);assert.deepEqual(s.actors.A,actor());});
test('exact retry replays same receipt without duplicate evidence',()=>{const s=claimed(),c=command(s,'A','activate','M'),v=stage(s,c,proof(c)),r=stage(copy(v.next),c,null);assert.equal(r.replayed,true);assert.deepEqual(r.next,v.next);assert.deepEqual(r.receipt,v.receipt);});
test('divergent retry cannot change fragment',()=>{const s=claimed(),c=command(s,'A','activate','M'),v=stage(s,c,proof(c));reject(v.next,{...c,fragment:'N'});});
test('foreign world and old epoch rejected before replay',()=>{const s=claimed(),c=command(s,'A','activate','M'),v=stage(s,c,proof(c));reject({...v.next,epoch:2},c);reject({...v.next,world:'other'},c);});
test('no natural or random awakening action',()=>{const s=fixture();reject(s,command(s,'A','natural','M'));});
test('missing fixed potential fails closed',()=>{const s=claimed();s.fragments.M.potential=null;reject(s,command(s,'A','activate','M'));});
test('same proof cannot be consumed under a different command',()=>{const s=claimed(),c=command(s,'A','activate','M');c.proof=s.evidence[0];reject(s,c);});
test('successful stage does not mutate input or grant unrelated actor',()=>{const s=claimed(),before=copy(s),c=command(s,'A','activate','M'),n=stage(s,c,proof(c)).next;assert.deepEqual(s,before);assert.deepEqual(n.actors.B,actor());assert.deepEqual(n.fragments.N,fragment('N','fixture-high'));});
test('foreign world proof cannot authorize an otherwise valid activation',()=>{const s=claimed(),c=command(s,'A','activate','M');reject(s,c,{...proof(c),world:'other'});});
test('old epoch proof cannot authorize an otherwise valid activation',()=>{const s=claimed(),c=command(s,'A','activate','M');reject(s,c,{...proof(c),epoch:0});});
test('stale revision proof cannot authorize an otherwise valid activation',()=>{const s=claimed(),c=command(s,'A','activate','M');reject(s,c,{...proof(c),expected:0});});
test('proof issued for another command cannot authorize activation',()=>{const s=claimed(),c=command(s,'A','activate','M');reject(s,c,{...proof(c),commandId:'other'});});
test('world-adjusted command cannot reuse original proof',()=>{const s=claimed(),c=command(s,'A','activate','M');reject({...s,world:'OTHER'},{...c,world:'OTHER'},proof(c));});
test('epoch-adjusted command cannot reuse original proof',()=>{const s=claimed(),c=command(s,'A','activate','M');reject({...s,epoch:2},{...c,epoch:2},proof(c));});
test('later revision cannot reuse an earlier scene proof',()=>{const s=claimed(),c=command(s,'A','activate','M','old-scene-intent'),later=apply(s,'B','claim','N');reject(later,{...c,expected:later.revision},proof(c));});
test('unknown fixture core or potential cannot be granted',()=>{for(const patch of [{core:'unregistered'},{potential:'INVALID'}]){const s=claimed();Object.assign(s.fragments.M,patch);reject(s,command(s,'A','activate','M'));}});
test('awakening replay refuses corrupt retained actor or fragment',()=>{const s=claimed(),c=command(s,'A','activate','M'),n=stage(s,c,proof(c)).next;for(const mutate of [v=>v.actors.A=actor(),v=>v.fragments.M.inert=false,v=>v.fragments.M.potential='fixture-high']){const corrupt=copy(n);mutate(corrupt);reject(corrupt,c);}});
// No production authority, SQLite/CAS, actual authored choice, rank balance, mastery,
// legal policy, UI, device verification or live game state is exercised by this oracle.
