// Candidate only. NOT imported by the app. Requires reviewed legacy recovery,
// exclusive old-host retirement, and migration into a compatible world DB.
import {createPendingActionJournal} from './pending_action_journal.mjs';
import {previewIdentity} from './preview_store.mjs';
const FORMAT=3; // proposed version; not an approved production schema
const check=(v,m)=>{if(!v)throw Error(m);};
const counter=n=>Number.isSafeInteger(n)&&n>=0&&n<Number.MAX_SAFE_INTEGER;
const token=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(s);
const exact=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
// Create only inside the reviewed migration transaction, after legacy recovery.
// The caller MUST establish old-host exclusion; SQLite cannot fence the old KV DB.
export const PENDING_JOURNAL_SCHEMA=`CREATE TABLE preview_pending_v3(
 singleton INTEGER PRIMARY KEY CHECK(singleton=1),
 generation INTEGER NOT NULL CHECK(generation>=0),
 revision INTEGER NOT NULL CHECK(revision>=0),
 owner TEXT,
 bytes TEXT
 ) STRICT;
 INSERT INTO preview_pending_v3 VALUES(1,0,0,NULL,NULL);`;
export function openFencedPendingJournal(db,{worldMode,format=FORMAT,assertExclusive=null,expectedEpoch='E1'}){
 check(format===FORMAT||format===4,'invalid journal format');
 check(typeof expectedEpoch==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(expectedEpoch)&&(expectedEpoch==='E1'||(worldMode==='clock'&&format===4)),'invalid journal epoch');
 const identity=previewIdentity(worldMode);
 check(db&&['exec','get','run','inTransaction'].every(k=>typeof db[k]==='function'),'invalid journal database');
 let authorityLost=false;
 function exclusive(){
  if(authorityLost)return false;
  try{if(typeof assertExclusive==='function'&&assertExclusive()===true)return true;}catch{}
  authorityLost=true;return false;
 }
 const authority=()=>check(exclusive(),'exclusive lease unavailable');
 const optionalAuthority=()=>{if(assertExclusive!==null)authority();};
 const observe=()=>{if(assertExclusive!==null)exclusive();};
 function idleTransaction(message){try{check(!db.inTransaction(),message);}catch(e){observe();throw e;}}
 function tx(write,fn){
  optionalAuthority();idleTransaction('nested journal transaction');
  try{
   db.exec(write?'BEGIN IMMEDIATE':'BEGIN');const result=fn();optionalAuthority();db.exec('COMMIT');optionalAuthority();return result;
  }catch(e){try{if(db.inTransaction())db.exec('ROLLBACK');}finally{observe();}throw e;}
 }
 function codec(raw){
  let bytes=raw;
  const journal=createPendingActionJournal({
   getItemSync:()=>bytes,setItemSync:(_,v)=>{bytes=v;},removeItemSync:()=>{bytes=null;}
  },{worldMode,identity,expectedEpoch});
  return {read:()=>journal.read(),encode(snapshot){journal.write(snapshot);return bytes;}};
 }
 function state(){
  check(db.get('PRAGMA application_id')?.application_id===identity.appId&&db.get('PRAGMA user_version')?.user_version===format,'incompatible journal database');
  const m=db.get('SELECT world_id,seed,initialized FROM preview_manifest WHERE singleton=1');
  check(m?.world_id==='M1A-FIX'&&m.seed===identity.seed&&m.initialized===1,'invalid world identity');
  const r=db.get('SELECT generation,revision,owner,bytes FROM preview_pending_v3 WHERE singleton=1');
  check(r&&counter(r.generation)&&counter(r.revision)&&(r.owner===null||token(r.owner))&&(r.bytes===null||typeof r.bytes==='string'),'invalid journal row');
  check(r.owner!==null||r.bytes===null,'orphan pending action');
  codec(r.bytes).read(); // malformed or foreign data fails closed, including release
  return r;
 }
 function put(old,next){
  check(counter(next.generation)&&counter(next.revision),'journal counter exhausted');
  const r=db.run('UPDATE preview_pending_v3 SET generation=?,revision=?,owner=?,bytes=? WHERE singleton=1 AND generation=? AND revision=? AND owner IS ? AND bytes IS ?',next.generation,next.revision,next.owner,next.bytes,old.generation,old.revision,old.owner,old.bytes);
  check(r.changes===1,'journal compare-and-swap failed');
 }
 // Review-only live-process retained lease attempt. No crash takeover.
 // Caller must supply a non-reused owner token bound to continuously retained
 // exclusive authority. A boolean callback is not proof of platform exclusion.
 let retained=null;
 const ordinary=()=>check(retained===null,'lease recovery unresolved');
 class LeaseRefusal extends Error{}
 const refuse=(v,m)=>{if(!v)throw new LeaseRefusal(m);};
 const sameRow=(a,b)=>['generation','revision','owner','bytes'].every(k=>a[k]===b[k]);
 function beginLeaseAttempt(prepare){
  ordinary();authority();
  let phase='READY',attempt=null,result;
  const fail=()=>{phase='CONFLICT';throw Error('lease attempt row changed');};
  const finish=()=>{authority();phase='COMMITTED';retained=null;return Object.freeze({status:phase,result});};
  function resume(){
   check(retained===handle,'inactive lease attempt');authority();
   idleTransaction('unresolved database transaction');
   if(phase==='CONFLICT')throw Error('lease attempt row changed');
   if(phase==='UNCERTAIN'){
    // A successful verification transaction, not just a SELECT, is required.
    let observed;
    try{
     db.exec('BEGIN');observed=state();authority();db.exec('COMMIT');authority();
    }catch(e){try{if(db.inTransaction())db.exec('ROLLBACK');}finally{observe();}throw e;}
    if(sameRow(observed,attempt.next))return finish();
    if(!sameRow(observed,attempt.prior))return fail();
    phase='RETRYABLE';return Object.freeze({status:phase});
   }
   let commitStarted=false;
   try{
    db.exec('BEGIN IMMEDIATE');const prior=state();
    if(attempt===null){
     const prepared=prepare(prior);
     attempt=Object.freeze({prior:Object.freeze({...prior}),next:Object.freeze({...prepared.next})});result=prepared.result;
    }else if(!sameRow(prior,attempt.prior))return fail();
    put(attempt.prior,attempt.next);authority();commitStarted=true;
    db.exec('COMMIT');phase='UNCERTAIN';return finish();
   }catch(e){
    if(phase!=='CONFLICT')phase=commitStarted?'UNCERTAIN':'RETRYABLE';
    try{
     if(db.inTransaction()){
      // Never adopt an identical row after an observed explicit rollback.
      phase=phase==='CONFLICT'?'CONFLICT':'RETRYABLE';db.exec('ROLLBACK');
      if(e instanceof LeaseRefusal&&attempt===null&&!commitStarted&&!db.inTransaction()){
       authority();phase='REJECTED';retained=null;
      }
     }
    }finally{observe();}
    throw e;
   }
  }
  const handle=Object.freeze({status:()=>phase,resume});retained=handle;return handle;
 }
 // E1 retains the existing lease shape; fresh epochs require an explicit scope.
 const epochFields=expectedEpoch==='E1'?[]:['epoch'];
 function leaseFor(owner,generation){return Object.freeze({owner,generation,worldMode,appId:identity.appId,seed:identity.seed,...expectedEpoch==='E1'?{}:{epoch:expectedEpoch}});}
 function owns(r,lease){return exact(lease,['owner','generation','worldMode','appId','seed',...epochFields])&&(expectedEpoch==='E1'||lease.epoch===expectedEpoch)&&lease.worldMode===worldMode&&lease.appId===identity.appId&&lease.seed===identity.seed&&r.owner!==null&&lease.owner===r.owner&&lease.generation===r.generation;}
 function expected(r,e){return exact(e,['revision','bytes'])&&e.revision===r.revision&&e.bytes===r.bytes;}
 function read(lease){return tx(false,()=>{const r=state();check(owns(r,lease),'stale journal owner');return Object.freeze({revision:r.revision,bytes:r.bytes,snapshot:codec(r.bytes).read()});});}
 function change(lease,e,snapshot){
  return tx(true,()=>{
   const r=state();check(owns(r,lease),'stale journal owner');check(expected(r,e),'stale journal revision');
   // Exact expected record is mandatory even for clear; no blind write(null).
   const bytes=codec(r.bytes).encode(snapshot);
   if(bytes===r.bytes)return Object.freeze({revision:r.revision,bytes});
   check(r.bytes===null,'pending snapshot bytes cannot change');
   check(r.revision<=Number.MAX_SAFE_INTEGER-4,'journal action counter headroom exhausted');
   const n={...r,revision:r.revision+1,bytes};put(r,n);
   return Object.freeze({revision:n.revision,bytes});
  });
 }
 return Object.freeze({
  beginClaim(owner,expectedGeneration){
   check(token(owner)&&counter(expectedGeneration),'invalid journal claim');
   return beginLeaseAttempt(r=>{
    refuse(r.owner===null&&r.bytes===null&&r.generation===expectedGeneration,'journal already owned or stale claim');
    refuse(r.revision<=Number.MAX_SAFE_INTEGER-3&&r.generation<=Number.MAX_SAFE_INTEGER-2,'journal claim counter headroom exhausted');
    const next={...r,generation:r.generation+1,revision:r.revision+1,owner};
    return {next,result:leaseFor(owner,next.generation)};
   });
  },
  beginRelease(lease){
   const captured=Object.freeze({...lease});
   return beginLeaseAttempt(r=>{
    refuse(owns(r,captured),'stale journal owner');refuse(r.bytes===null,'pending action must be recovered before release');
    refuse(counter(r.revision+1),'journal release counter exhausted');
    return {next:{...r,revision:r.revision+1,owner:null},result:undefined};
   });
  },
  inspect:()=>{ordinary();return tx(false,()=>{const r=state();return Object.freeze({generation:r.generation,revision:r.revision,occupied:r.owner!==null,hasPending:r.bytes!==null});});},
  claim(owner,expectedGeneration){ordinary();return tx(true,()=>{
   check(token(owner)&&counter(expectedGeneration),'invalid journal claim');
   const r=state();check(r.owner===null&&r.bytes===null&&r.generation===expectedGeneration,'journal already owned or stale claim');
   check(r.revision<=Number.MAX_SAFE_INTEGER-3&&r.generation<=Number.MAX_SAFE_INTEGER-2,'journal claim counter headroom exhausted');
   const n={...r,generation:r.generation+1,revision:r.revision+1,owner};put(r,n);return leaseFor(owner,n.generation);
  });},
  read(lease){ordinary();return read(lease);},
  append(lease,e,snapshot){ordinary();check(snapshot!==null&&snapshot!==undefined,'missing pending snapshot');return change(lease,e,snapshot);},
  clear(lease,e,commandId){ordinary();return tx(true,()=>{
   const r=state();check(owns(r,lease),'stale journal owner');check(expected(r,e),'stale journal revision');
   const snapshot=codec(r.bytes).read();check(snapshot&&snapshot.pending.command_id===commandId,'pending command mismatch');
   const n={...r,revision:r.revision+1,bytes:null};put(r,n);return Object.freeze({revision:n.revision,bytes:null});
  });},
  release(lease){ordinary();return tx(true,()=>{const r=state();check(owns(r,lease),'stale journal owner');check(r.bytes===null,'pending action must be recovered before release');put(r,{...r,revision:r.revision+1,owner:null});});}
 });
}
