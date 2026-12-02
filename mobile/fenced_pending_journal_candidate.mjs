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
function validatedJournalRow(db,worldMode,identity){
 check(db.inTransaction(),'journal row reader requires transaction');
  check(db.get('PRAGMA application_id')?.application_id===identity.appId&&db.get('PRAGMA user_version')?.user_version===FORMAT,'incompatible journal database');
  const m=db.get('SELECT world_id,seed,initialized FROM preview_manifest WHERE singleton=1');
  check(m?.world_id==='M1A-FIX'&&m.seed===identity.seed&&m.initialized===1,'invalid world identity');
  const r=db.get('SELECT generation,revision,owner,bytes FROM preview_pending_v3 WHERE singleton=1');
  check(r&&counter(r.generation)&&counter(r.revision)&&(r.owner===null||token(r.owner))&&(r.bytes===null||typeof r.bytes==='string'),'invalid journal row');
  check(r.owner!==null||r.bytes===null,'orphan pending action');
  createPendingActionJournal({getItemSync:()=>r.bytes,setItemSync:()=>{throw Error('read-only journal');},removeItemSync:()=>{throw Error('read-only journal');}},{worldMode,identity}).read(); // validate scoped bytes without writing
  return r;
 }
// Internal read-only summary port: use the caller's existing transaction so
// world and journal inspection describe one consistent SQLite snapshot.
export function readFencedPendingJournalInfo(db,{worldMode}){
 const r=validatedJournalRow(db,worldMode,previewIdentity(worldMode));
 return Object.freeze({generation:r.generation,revision:r.revision,occupied:r.owner!==null,hasPending:r.bytes!==null});
}
export function openFencedPendingJournal(db,{worldMode}){
 const identity=previewIdentity(worldMode);
 check(db&&['exec','get','run','inTransaction'].every(k=>typeof db[k]==='function'),'invalid journal database');
 function tx(write,fn){
  check(!db.inTransaction(),'nested journal transaction');
  db.exec(write?'BEGIN IMMEDIATE':'BEGIN');
  try{const result=fn();db.exec('COMMIT');return result;}
  catch(e){if(db.inTransaction())db.exec('ROLLBACK');throw e;}
 }
 function codec(raw){
  let bytes=raw;
  const journal=createPendingActionJournal({
   getItemSync:()=>bytes,setItemSync:(_,v)=>{bytes=v;},removeItemSync:()=>{bytes=null;}
  },{worldMode,identity});
  return {read:()=>journal.read(),encode(snapshot){journal.write(snapshot);return bytes;}};
 }
 function state(){return validatedJournalRow(db,worldMode,identity);}
 function put(old,next){
  check(counter(next.generation)&&counter(next.revision),'journal counter exhausted');
  const r=db.run('UPDATE preview_pending_v3 SET generation=?,revision=?,owner=?,bytes=? WHERE singleton=1 AND generation=? AND revision=? AND owner IS ? AND bytes IS ?',next.generation,next.revision,next.owner,next.bytes,old.generation,old.revision,old.owner,old.bytes);
  check(r.changes===1,'journal compare-and-swap failed');
 }
 function owns(r,lease){return exact(lease,['owner','generation','worldMode','appId','seed'])&&lease.worldMode===worldMode&&lease.appId===identity.appId&&lease.seed===identity.seed&&r.owner!==null&&lease.owner===r.owner&&lease.generation===r.generation;}
 function expected(r,e){return exact(e,['revision','bytes'])&&e.revision===r.revision&&e.bytes===r.bytes;}
 function read(lease){return tx(false,()=>{const r=state();check(owns(r,lease),'stale journal owner');return Object.freeze({revision:r.revision,bytes:r.bytes,snapshot:codec(r.bytes).read()});});}
 function change(lease,e,snapshot){
  return tx(true,()=>{
   const r=state();check(owns(r,lease),'stale journal owner');check(expected(r,e),'stale journal revision');
   // Exact expected record is mandatory even for clear; no blind write(null).
   const bytes=codec(r.bytes).encode(snapshot);
   if(bytes===r.bytes)return Object.freeze({revision:r.revision,bytes});
   check(r.bytes===null,'pending snapshot bytes cannot change');
   const n={...r,revision:r.revision+1,bytes};put(r,n);
   return Object.freeze({revision:n.revision,bytes});
  });
 }
 return Object.freeze({
  inspect:()=>tx(false,()=>{const r=state();return Object.freeze({generation:r.generation,revision:r.revision,occupied:r.owner!==null,hasPending:r.bytes!==null});}),
  claim(owner,expectedGeneration){return tx(true,()=>{
   check(token(owner)&&counter(expectedGeneration),'invalid journal claim');
   const r=state();check(r.owner===null&&r.bytes===null&&r.generation===expectedGeneration,'journal already owned or stale claim');
   const n={...r,generation:r.generation+1,revision:r.revision+1,owner};put(r,n);return Object.freeze({owner,generation:n.generation,worldMode,appId:identity.appId,seed:identity.seed});
  });},
  read,
  append(lease,e,snapshot){check(snapshot!==null&&snapshot!==undefined,'missing pending snapshot');return change(lease,e,snapshot);},
  clear(lease,e,commandId){return tx(true,()=>{
   const r=state();check(owns(r,lease),'stale journal owner');check(expected(r,e),'stale journal revision');
   const snapshot=codec(r.bytes).read();check(snapshot&&snapshot.pending.command_id===commandId,'pending command mismatch');
   const n={...r,revision:r.revision+1,bytes:null};put(r,n);return Object.freeze({revision:n.revision,bytes:null});
  });},
  release(lease){return tx(true,()=>{const r=state();check(owns(r,lease),'stale journal owner');check(r.bytes===null,'pending action must be recovered before release');put(r,{...r,revision:r.revision+1,owner:null});});}
 });
}
