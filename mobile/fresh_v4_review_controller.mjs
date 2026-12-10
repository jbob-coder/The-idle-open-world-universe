// Review-only isolated Clock world. No legacy migration or production activation.
// Reuse existing V4 initializer/host; own physical connections and retain the lock
// when gameplay ownership or closure is uncertain. No automatic recovery takeover.
import {HOST_LOCK_FILENAME,acquireHostLockCandidate} from './host_lock_candidate.mjs';
import {initializeFreshAgeFreeV4} from './fresh_age_free_v4_admission.mjs';
import {validateAgeFreeProfile} from './age_free_profile_candidate.mjs';
import {inspectMigratedProfile,readMigratedWorldRows} from './atomic_profile_migration_candidate.mjs';
import {openMigratedGameplayCandidate} from './migrated_gameplay_candidate.mjs';
import {TERMINAL_VERSION,readTerminalIndex} from './terminal_rejection_candidate.mjs';
import {canonicalWorldJson as canon} from '../tools/world_persistence_reference.mjs';
export const FRESH_REVIEW_FILENAME='godseed-ui03-v4-clock-review.db';
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
function pathOf(db,name){
 const r=db.get('PRAGMA database_list');
 check(r?.name==='main'&&typeof r.file==='string'&&r.file.split(/[\\/]/).at(-1)===name,'unexpected review database path');
 return r.file;
}
export function createFreshV4ReviewController({files,digest,fixture,routeCatalog,newOwner,newCommandId,renderPassage=null}){
 check(files&&['exists','openLock','openWorld'].every(k=>typeof files[k]==='function'),'invalid native file port');
 check([digest,newOwner,newCommandId].every(f=>typeof f==='function'),'invalid review dependencies');
 let current=null,blocked=false,closeProof=null;
 function release(r){
  // Never release the shared lock before the world connection is closed.
  if(r.db){check(!r.db.inTransaction(),'world transaction still active');r.db.close();r.db=null;}
  if(r.lease){r.lease.release();r.lease=null;}
  r.lockDb?.close();r.lockDb=null;current=null;
 }
 const state=()=>blocked?'blocked':current?'active':'idle';
 function open(mode,profile=null){
  check(!current&&!blocked,'review host already active or blocked');
  check(mode==='create'?validateAgeFreeProfile(profile):mode==='open'&&profile===null,'invalid fresh review operation');
  const r={db:null,lockDb:null,lease:null,host:null,attempted:false};current=r;
  try{
   r.lockDb=files.openLock(HOST_LOCK_FILENAME);
   const lockPath=pathOf(r.lockDb,HOST_LOCK_FILENAME);
   r.lease=acquireHostLockCandidate(r.lockDb);
   const exists=files.exists(FRESH_REVIEW_FILENAME);
   check(typeof exists==='boolean'&&(mode==='create'?!exists:exists),'review world file admission denied');
   r.db=files.openWorld(FRESH_REVIEW_FILENAME,mode);
   const worldPath=pathOf(r.db,FRESH_REVIEW_FILENAME);
   check(worldPath.slice(0,-FRESH_REVIEW_FILENAME.length)===lockPath.slice(0,-HOST_LOCK_FILENAME.length),'review files must share private directory');
   const opts={worldMode:'clock',digest,fixture,routeCatalog,assertExclusive:()=>!blocked&&current===r&&r.lease?.held()===true};
   if(mode==='create')initializeFreshAgeFreeV4(r.db,{...opts,profile});
   // V4 only: never implicitly migrate a legacy world or incomplete creation.
   check(r.db.get('PRAGMA user_version')?.user_version===TERMINAL_VERSION,'review requires V4 database');
   const saved=inspectMigratedProfile(r.db,opts);
   check(validateAgeFreeProfile(saved.profile),'age-free profile missing');
   const j=r.db.get('SELECT owner,bytes FROM preview_pending_v3 WHERE singleton=1');
   check(j&&j.owner===null&&j.bytes===null,'existing review ownership requires recovery');
   const owner=newOwner();r.owner=owner;
   r.attempted=true; // From here an uncertain claim must keep the lock.
   r.host=openMigratedGameplayCandidate(r.db,{...opts,owner,newCommandId,renderPassage});
   return Object.freeze({profile:saved.profile,session:r.host});
  }catch(error){
   if(r.attempted){blocked=true;throw error;}
   // Before gameplay admission there is no newly claimed owner. Preserve all bytes.
   try{release(r);}catch{blocked=true;}
   throw error;
  }
 }
 // Snapshot only under the continuously retained physical lock. No journal writes.
 // Used to prove an already committed clean close, never to recover a dead process.
 function closeSnapshot(r){
  const held=()=>check(current===r&&r.lease?.held()===true,'close proof requires retained physical lock');
  held();check(r.db&&!r.db.inTransaction(),'close proof database unavailable');
  const opts={worldMode:'clock',digest,fixture,routeCatalog};
  r.db.exec('BEGIN');
  try{
   const rows=readMigratedWorldRows(r.db,opts,TERMINAL_VERSION);
   const terminal=readTerminalIndex(r.db,opts,rows).row;
   const j=r.db.get('SELECT generation,revision,owner,bytes FROM preview_pending_v3 WHERE singleton=1');
   check(j&&Number.isSafeInteger(j.generation)&&j.generation>0&&j.generation<Number.MAX_SAFE_INTEGER&&Number.isSafeInteger(j.revision)&&j.revision>=0&&j.revision<Number.MAX_SAFE_INTEGER&&(j.owner===null||typeof j.owner==='string')&&j.bytes===null,'close proof requires empty valid journal');
   const snapshot=Object.freeze({journal:canon(j),durable:canon({rows,terminal}),next:canon({...j,owner:null,revision:j.revision+1}),owner:j.owner});
   held();r.db.exec('COMMIT');held();return snapshot;
  }catch(error){if(r.db.inTransaction())r.db.exec('ROLLBACK');throw error;}
 }
 function recoverCommittedClose(){
  check(blocked&&current&&closeProof&&closeProof.record===current,'no retained close proof');
  const r=current,proof=closeProof;
  const actual=closeSnapshot(r);
  check(actual.journal===proof.next&&actual.durable===proof.durable,'committed close not proven');
  // Do not retry the journal write. The old host remains fenced by blocked.
  // Retire proof before physical disposal: a disposal failure is not a new close attempt.
  closeProof=null;
  release(r);blocked=false;return true;
 }
 function close(){
  check(current?.host&&!blocked,'review host cannot close safely');
  const r=current;
  let s;try{s=r.host.state();}catch(error){blocked=true;throw error;}
  check(!s.busy&&!s.pending,'review action requires recovery');
  try{
   const prior=closeSnapshot(r);
   check(prior.owner===r.owner,'review close owner changed');
   closeProof=Object.freeze({record:r,next:prior.next,durable:prior.durable});
   r.host.close();
   const after=closeSnapshot(r);
   check(after.journal===prior.next&&after.durable===prior.durable,'review close ownership unresolved');
   closeProof=null;
   release(r);
  }catch(error){blocked=true;throw error;}
 }
 function availability(){
  if(blocked)return 'blocked';
  if(current)return 'active';
  try{const exists=files.exists(FRESH_REVIEW_FILENAME);return exists===true?'present':exists===false?'missing':'unavailable';}
  catch{return 'unavailable';}
 }
 // Existence is not save validation or admission. Continue must still open and validate.
 return Object.freeze({open,close,recoverCommittedClose,state,availability});
}
