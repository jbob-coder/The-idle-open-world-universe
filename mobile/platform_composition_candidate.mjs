// P02 review-only composition of existing platform adapters and unified host.
// No new world, storage schema, gameplay engine or legacy retirement mechanism.
import {createNativeHostConnections} from './native_host_connections_candidate.mjs';
import {createLegacyKvBinding} from './legacy_kv_binding_candidate.mjs';
const check=(v,m)=>{if(!v)throw Error(m);};
export function createPlatformComposition({sqlite,documentUri,exists,identityFor,assertLegacyRetired,prepareHostLock,openUnifiedHost,makeOwner,makeCommandId,digest,fixture,freshFixture=null,allowHistoricalClock=false,routeCatalog,renderPassage=null}){
 check([assertLegacyRetired,prepareHostLock,openUnifiedHost,makeOwner,makeCommandId].every(f=>typeof f==='function'),'invalid host ports');
 let phase='idle',lost=false,connections=null,kv=null,host=null,game=null,ports=null,busy=false;
 const usedOwners=new Set();
 function authority(){if(!lost){try{lost=assertLegacyRetired()!==true;}catch{lost=true;}}if(lost){phase='quarantined';throw Error('legacy retirement lost');}return true;}
 function active(){check(phase==='open','platform host unavailable');authority();try{locked();}catch(e){phase='quarantined';throw e;}}
 function idlePorts(){return ports!==null&&!ports.db.inTransaction()&&!ports.lockDb.inTransaction();}
 function locked(){authority();check(ports!==null&&ports.lockDb.inTransaction(),'unified lock not held');}
 function reset(){connections=kv=host=game=ports=null;phase='idle';}
 // Only call when no host was attempted, or an exact terminal result/close
 // confirms the host is retired. Never interpret a thrown error as proof.
 function cleanup(){
  try{
   authority();
   if(ports)check(idlePorts(),'unresolved native transaction');
   if(kv?.state()==='open')kv.close();
   check(!kv||['new','closed'].includes(kv.state()),'KV disposal unconfirmed');
   if(connections?.state()==='open')connections.closeAfterHost(true);
   check(!connections||['new','closed'].includes(connections.state()),'connection disposal unconfirmed');
   reset();
  }catch(e){phase='quarantined';throw e;}
 }
 function failed(e){if(phase!=='quarantined'){try{active();}catch(c){throw new AggregateError([e,c],c.message);}}throw e;}
 function recoverableCall(fn){
  active();check(!busy,'platform operation in progress');busy=true;
  try{const value=fn();if(value&&typeof value.then==='function')return Promise.resolve(value).then(v=>{active();return v;},e=>failed(e)).finally(()=>{busy=false;});active();busy=false;return value;}
  catch(e){busy=false;failed(e);}
 }
 // Allow synchronous read-only state while an action is outstanding, without
 // permitting nested projection, mutation, close or publication after authority loss.
 let polling=false;
 function poll(fn){active();check(!polling,'platform state projection in progress');const wasBusy=busy;busy=true;polling=true;try{const result=fn();check(!result||typeof result.then!=='function','asynchronous state projection');active();return result;}catch(e){failed(e);}finally{polling=false;busy=wasBusy;}}
 function gameplayHandle(session){return Object.freeze(Object.fromEntries(['state','refresh','select','cancel','continue','move','send'].map(method=>[method,(...args)=>{check(game===session,'stale gameplay handle');return (method==='state'?poll:recoverableCall)(()=>session[method](...args));}])));}
 return Object.freeze({state:()=>phase,
  async open(worldMode,{retryUncommitted=false}={}){
   check(phase==='idle','platform admission already retained');check(typeof retryUncommitted==='boolean','invalid recovery request');phase='opening';let attempted=false;
   try{
    authority();check(['legacy','clock'].includes(worldMode),'invalid world mode');
    const owner=makeOwner();check(typeof owner==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(owner)&&!usedOwners.has(owner),'invalid or reused owner token');usedOwners.add(owner);
    connections=createNativeHostConnections({sqlite,documentUri,exists,identityFor,assertLegacyRetired:authority});
    ports=connections.open(worldMode);
    kv=createLegacyKvBinding({sqlite,exists,worldMode,identity:identityFor(worldMode),assertExclusive:authority});
    const raw=kv.open();
    prepareHostLock(ports.lockDb);
    const attemptPorts=ports;const journalLock=()=>{check(ports===attemptPorts,'stale journal handle');locked();};
    const journal=Object.freeze({readRaw(){journalLock();return raw.readRaw();},compareAndClear(value){journalLock();return raw.compareAndClear(value);}});
    attempted=true;
    const admitted=await openUnifiedHost({...ports,worldMode,digest,fixture,freshFixture,allowHistoricalClock,routeCatalog,journal,assertLegacyRetired:authority,owner,newCommandId:makeCommandId,renderPassage,retryUncommitted});
    authority();
    if(admitted?.status==='blocked'&&['explicit-retry-required','terminal-proof-unavailable'].includes(admitted.reason)&&Object.keys(admitted).length===2){attempted=false;cleanup();return admitted;}
    host=admitted;
    check(host&&['state','completeProfile','startGameplay','close'].every(k=>typeof host[k]==='function'),'unrecognized unified admission');locked();phase='open';return Object.freeze({status:'open'});
   }catch(e){
    if(attempted||lost||phase==='quarantined'){phase='quarantined';throw e;}
    try{cleanup();}catch(c){throw new AggregateError([e,c],'platform admission cleanup failed');}throw e;
   }
  },
  hostState:()=>poll(()=>host.state()),
  completeProfile:profile=>recoverableCall(()=>host.completeProfile(profile)),
  startGameplay:()=>recoverableCall(()=>{check(game===null,'gameplay already started');const result=host.startGameplay();check(result&&['state','refresh','select','cancel','continue','move','send'].every(k=>typeof result[k]==='function'),'invalid gameplay handle');game=result;return gameplayHandle(result);}),
  close(){active();check(!busy,'platform operation in progress');busy=true;
   try{host.close();}catch(e){busy=false;failed(e);}
   busy=false;phase='closing';cleanup();
  }
 });
}
