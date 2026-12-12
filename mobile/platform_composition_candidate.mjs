// P02 review-only composition of existing platform adapters and unified host.
// No new world, storage schema, gameplay engine or legacy retirement mechanism.
import {createNativeHostConnections} from './native_host_connections_candidate.mjs';
import {createLegacyKvBinding} from './legacy_kv_binding_candidate.mjs';
import {reserveFreshClockEpoch,readReservedClockEpoch,resolveClockAdmissionEpoch} from './durable_epoch_reservation_candidate.mjs';
import {validateAgeFreeProfile} from './age_free_profile_candidate.mjs';
const check=(v,m)=>{if(!v)throw Error(m);};
export function createPlatformComposition({sqlite,documentUri,exists,identityFor,assertLegacyRetired,prepareHostLock,openUnifiedHost,makeOwner,makeCommandId,digest,fixture,freshFixture=null,allowHistoricalClock=false,routeCatalog,renderPassage=null,freshNative=null,makeEpoch=null,featureReview=null}){
 check([assertLegacyRetired,prepareHostLock,openUnifiedHost,makeOwner,makeCommandId].every(f=>typeof f==='function'),'invalid host ports');
 let phase='idle',lost=false,connections=null,kv=null,host=null,game=null,ports=null,busy=false,storageClosed=false;
 const usedOwners=new Set();
 function authority(){if(!lost){try{lost=assertLegacyRetired()!==true;}catch{lost=true;}}if(lost){phase='quarantined';throw Error('legacy retirement lost');}return true;}
 function active(){check(phase==='open','platform host unavailable');authority();try{locked();}catch(e){phase='quarantined';throw e;}}
 function locked(){authority();check(ports!==null&&ports.lockDb.inTransaction(),'unified lock not held');kv?.assertAbsentStable?.();}
 function legacyWorldAbsent(lockDb){
  authority();const lockFile=lockDb.get('PRAGMA database_list');
  check(lockFile?.name==='main'&&typeof lockFile.file==='string'&&lockFile.file.endsWith('/godseed-host-lock.db'),'wrong legacy absence lock path');
  const id=identityFor('legacy');check(id?.name==='godseed-b2-preview-v1.db','unexpected legacy world identity');
  const path=lockFile.file.slice(0,-'godseed-host-lock.db'.length)+id.name;
  for(const suffix of ['', '-journal','-wal','-shm']){const present=exists(path+suffix);check(typeof present==='boolean','invalid legacy target probe');if(present)return false;}return true;
 }
 function reset(){connections=kv=host=game=ports=null;storageClosed=false;phase='idle';}
 function closePreparedStorage(db,lock){
  try{authority();check(ports&&db===ports.db&&lock===ports.lockDb&&!storageClosed&&lock.inTransaction()&&!db.inTransaction(),'invalid prepared storage closure');
   check(kv?.state()==='open','KV closure unavailable');kv.close();check(kv.state()==='closed'&&lock.inTransaction(),'KV close or lock unresolved');
   authority();connections.closeWorldWhileLocked();authority();check(lock.inTransaction(),'lock lost during physical close');storageClosed=true;return true;
  }catch(e){phase='quarantined';throw e;}
 }
 // Only call when no host was attempted, or an exact terminal result/close
 // confirms the host is retired. Never interpret a thrown error as proof.
 function cleanup(){
  try{
   authority();
   if(ports)check(storageClosed&&!ports.lockDb.inTransaction(),'unresolved native transaction or physical closure');
   check(kv?.state()!=='open','KV still open after host release');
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
  // Trusted bootstrap factory only; never supplied by UI. openFreshLock()
  // returns {lockDb}; createFreshClock() returns {db,lockDb} with the SAME
  // lock port and uninterrupted caller-owned BEGIN IMMEDIATE. Opt-in only.
  async createFreshClock(profile){
   check(phase==='idle','platform admission already retained');
   check(typeof freshNative==='function'&&typeof makeEpoch==='function','fresh native creation unavailable');
   check(validateAgeFreeProfile(profile)&&freshFixture?.version==='npc-m1a-synthetic-v0.3','invalid fresh creation profile or fixture');
   const detached=structuredClone(profile);check(validateAgeFreeProfile(detached),'invalid detached profile');
   phase='opening';
   try{
    authority();const owner=makeOwner();check(typeof owner==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(owner)&&!usedOwners.has(owner),'invalid or reused owner token');usedOwners.add(owner);
    const id=identityFor('clock');check(id?.name==='godseed-b2-clock-preview-v1.db','unexpected fresh world identity');
    connections=freshNative({sqlite,documentUri,exists,identityFor,assertLegacyRetired:authority});
    check(connections&&['openFreshLock','createFreshClock','state','closeWorldWhileLocked','closeAfterHost'].every(k=>typeof connections[k]==='function'),'fresh native contract unavailable');
    const prepared=connections.openFreshLock();const lockDb=prepared?.lockDb;
    check(lockDb&&['exec','get','run','inTransaction'].every(k=>typeof lockDb[k]==='function')&&!lockDb.inTransaction(),'fresh lock port unavailable');
    const lockFile=lockDb.get('PRAGMA database_list');check(lockFile?.name==='main'&&typeof lockFile.file==='string'&&lockFile.file.endsWith('/godseed-host-lock.db'),'wrong fresh lock path');
    const target=lockFile.file.slice(0,-'godseed-host-lock.db'.length)+id.name;
    const absent=()=>{authority();for(const suffix of ['','-journal','-wal','-shm']){const present=exists(target+suffix);check(typeof present==='boolean','invalid fresh target probe');if(present)return false;}return true;};
    check(absent(),'fresh target or sidecar exists');
    prepareHostLock(lockDb);authority();
    // Read/close the writable SDK journal only under exclusion. No KV handle
    // survives the reservation transaction or the subsequent lock acquisition gap.
    const kvPath=lockFile.file.slice(0,-'godseed-host-lock.db'.length)+'SQLite/ExpoSQLiteStorage';
    const presence=()=>{const p=exists(kvPath);check(typeof p==='boolean','invalid KV file probe');return p;};
    const exclusive=()=>{authority();check(lockDb.inTransaction(),'fresh lifetime lock not held');return true;};
    lockDb.exec('PRAGMA busy_timeout=0');lockDb.exec('BEGIN IMMEDIATE');exclusive();
    const initiallyPresent=presence();
    kv=createLegacyKvBinding({sqlite,exists,worldMode:'clock',identity:id,assertExclusive:exclusive,proveAbsent:()=>absent()&&legacyWorldAbsent(lockDb)});
    const preflight=kv.open();check(preflight.readRaw()===null,'legacy pending record preserved');kv.close();check(kv.state()==='closed','fresh KV preflight closure unresolved');exclusive();
    check(presence()===initiallyPresent,'fresh KV presence changed');lockDb.exec('ROLLBACK');check(!lockDb.inTransaction(),'fresh preflight release unresolved');authority();
    const reservation=reserveFreshClockEpoch(lockDb,{assertRetired:authority,targetAbsent:absent,makeEpoch,installRegistry:true});
    authority();check(!lockDb.inTransaction(),'reservation commit unconfirmed');
    lockDb.exec('PRAGMA busy_timeout=0');lockDb.exec('BEGIN IMMEDIATE');
    const verify=()=>{exclusive();check(readReservedClockEpoch(lockDb,{assertExclusive:exclusive,expectedReservation:reservation})===reservation.epoch,'fresh reservation mismatch');return true;};
    verify();check(absent(),'fresh target appeared');check(presence()===initiallyPresent,'fresh KV presence changed after reservation');
    kv=createLegacyKvBinding({sqlite,exists,worldMode:'clock',identity:id,assertExclusive:exclusive,proveAbsent:()=>verify()&&legacyWorldAbsent(lockDb)});const raw=kv.open();
    check(raw.readRaw()===null,'legacy pending record preserved');verify();
    ports=connections.createFreshClock({expectedEpoch:reservation.epoch,verifyReservation:verify});
    check(ports?.lockDb===lockDb&&ports.db&&ports.db!==lockDb&&!ports.db.inTransaction(),'fresh private ports mismatch');verify();
    const attemptPorts=ports;const journalLock=()=>{check(ports===attemptPorts,'stale fresh journal handle');verify();};
    const journal=Object.freeze({readRaw(){journalLock();return raw.readRaw();},compareAndClear(){throw Error('fresh creation cannot clear legacy journal');}});
    const freshAdmission=Object.freeze({profile:detached,assertPrepared(db,lock,res){check(ports===attemptPorts&&db===attemptPorts.db&&lock===lockDb&&res===reservation,'foreign prepared fresh ports');return verify();}});
    const admitted=await openUnifiedHost({...ports,worldMode:'clock',digest,fixture,freshFixture,allowHistoricalClock:false,routeCatalog,journal,assertLegacyRetired:authority,owner,newCommandId:makeCommandId,renderPassage,featureReview,expectedReservation:reservation,freshAdmission,beforeRelease:closePreparedStorage});
    verify();check(admitted&&['state','completeProfile','startGameplay','close'].every(k=>typeof admitted[k]==='function'),'fresh admission unresolved');
    host=admitted;locked();phase='open';return Object.freeze({status:'open'});
   }catch(e){
    // A lock open, registry allocation or file creation may have succeeded
    // despite a thrown acknowledgement. Retain all handles; never auto-retry.
    phase='quarantined';throw e;
   }
  },
  async open(worldMode,{retryUncommitted=false}={}){
   check(phase==='idle','platform admission already retained');check(typeof retryUncommitted==='boolean','invalid recovery request');phase='opening';let attempted=false;
   try{
    authority();check(['legacy','clock'].includes(worldMode),'invalid world mode');
    const owner=makeOwner();check(typeof owner==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(owner)&&!usedOwners.has(owner),'invalid or reused owner token');usedOwners.add(owner);
    connections=createNativeHostConnections({sqlite,documentUri,exists,identityFor,assertLegacyRetired:authority});
    ports=connections.open(worldMode,lockDb=>{
     authority();lockDb.exec('PRAGMA busy_timeout=0');lockDb.exec('BEGIN IMMEDIATE');
     const exclusive=()=>{authority();return lockDb.inTransaction();};
     resolveClockAdmissionEpoch(lockDb,{assertExclusive:exclusive,allowHistoricalClock:worldMode==='legacy'||allowHistoricalClock});
     authority();return lockDb.inTransaction();
    });
    // A missing legacy KV is only admissible for an authenticated fresh V4
    // Clock world under the actual lifetime lock. Never use this for E1.
    const proveAbsent=worldMode==='clock'?()=>{
     const exclusive=()=>{authority();return ports.lockDb.inTransaction();};
     return exclusive()&&ports.db.get('PRAGMA user_version')?.user_version===4&&legacyWorldAbsent(ports.lockDb)&&typeof readReservedClockEpoch(ports.lockDb,{assertExclusive:exclusive})==='string';
    }:null;
    kv=createLegacyKvBinding({sqlite,exists,worldMode,identity:identityFor(worldMode),assertExclusive:()=>{authority();return ports.lockDb.inTransaction();},proveAbsent});
    const raw=kv.open();
    locked();
    const attemptPorts=ports;const journalLock=()=>{check(ports===attemptPorts,'stale journal handle');locked();};
    const journal=Object.freeze({readRaw(){journalLock();return raw.readRaw();},compareAndClear(value){journalLock();return raw.compareAndClear(value);}});
    attempted=true;
    const admitted=await openUnifiedHost({...ports,worldMode,digest,fixture,freshFixture,allowHistoricalClock,routeCatalog,journal,assertLegacyRetired:authority,owner,newCommandId:makeCommandId,renderPassage,featureReview,retryUncommitted,existingAdmission:Object.freeze({assertPrepared(db,lock){check(ports===attemptPorts&&db===ports.db&&lock===ports.lockDb,'foreign existing ports');locked();return true;}}),beforeRelease:closePreparedStorage});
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
