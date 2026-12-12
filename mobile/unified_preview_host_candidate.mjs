// Review-only V4 adaptation of #290 unified SQLite host. Both connections are borrowed.
// NOT an Android bootstrap: owner must verify old-host retirement and own
// canonical lock/world paths and connections before activation.
// Legacy binaries do not participate: verified old-host retirement is mandatory.
import {migrateBoundPreviewProfileCandidate} from './bound_profile_migration_candidate.mjs';
import {inspectMigratedProfile,bindMigratedProfileCompletionCandidate} from './atomic_profile_migration_candidate.mjs';
import {beginMigratedGameplayAdmission} from './migrated_gameplay_candidate.mjs';
import {previewIdentity} from './preview_store.mjs';
import {inspectMigratedV4SlotCandidate} from './migrated_v4_slot_inspection_candidate.mjs';
import {resolveClockAdmissionEpoch} from './durable_epoch_reservation_candidate.mjs';
import {selectClockFeatureReview} from './clock_feature_review_options.mjs';
import {initializeFreshClockPreviewCandidate} from './fresh_clock_initialization_candidate.mjs';
const check=(v,m)=>{if(!v)throw Error(m);};
export const HOST_LOCK_FILENAME='godseed-host-lock.db';
const APP=0x47534c4b;
function file(db){const r=db.get('PRAGMA database_list');check(r?.name==='main'&&typeof r.file==='string'&&r.file.length>0,'host requires file-backed database');return r.file;}
function lockFile(db){check(file(db).split(/[\\/]/).at(-1)===HOST_LOCK_FILENAME,'wrong host lock file');}
function parentDir(f){const i=Math.max(f.lastIndexOf('/'),f.lastIndexOf(String.fromCharCode(92)));check(i>0,'host requires absolute database path');return f.slice(0,i);}
function identity(db){
 check(db.get('PRAGMA application_id')?.application_id===APP&&db.get('PRAGMA user_version')?.user_version===1&&db.get('PRAGMA journal_mode')?.journal_mode==='delete','invalid host lock identity');
 const row=db.get('SELECT singleton,scope FROM host_lock WHERE singleton=1');
 check(row?.singleton===1&&row.scope==='godseed-preview-host-v1','invalid host lock marker');
}
// Explicit bootstrap of a new/empty dedicated lock file; never reset an existing one.
export function prepareHostLockCandidate(db){
 lockFile(db);check(!db.inTransaction(),'lock connection already in transaction');
 db.exec('PRAGMA busy_timeout=0');
 db.exec('BEGIN IMMEDIATE');
 try{
  const app=db.get('PRAGMA application_id')?.application_id,version=db.get('PRAGMA user_version')?.user_version;
  if(app===0&&version===0&&db.get('SELECT count(*) AS n FROM sqlite_master')?.n===0){
   check(db.get('PRAGMA journal_mode')?.journal_mode==='delete','unsupported host lock journal mode');
   db.exec('PRAGMA application_id='+APP+'; PRAGMA user_version=1; CREATE TABLE host_lock(singleton INTEGER PRIMARY KEY CHECK(singleton=1),scope TEXT NOT NULL) STRICT; INSERT INTO host_lock VALUES(1,\'godseed-preview-host-v1\');');
  }
  identity(db);db.exec('COMMIT');
 }catch(e){if(db.inTransaction())db.exec('ROLLBACK');throw e;}
}
export async function openUnifiedPreviewHostCandidate({db,lockDb,worldMode,digest,fixture,routeCatalog,journal,assertLegacyRetired,owner,newCommandId,renderPassage=null,retryUncommitted=false,expectedEpoch,expectedReservation=null,allowHistoricalClock=false,freshFixture=null,freshAdmission=null,existingAdmission=null,beforeRelease=null,featureReview=null}){
 check(expectedEpoch===undefined||typeof expectedEpoch==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(expectedEpoch)&&(worldMode==='clock'||expectedEpoch==='E1'),'invalid unified epoch');
 check(worldMode==='clock'||expectedReservation===null,'legacy cannot use Clock reservation');
 const modeIdentity=previewIdentity(worldMode);
 lockFile(lockDb);check(db!==lockDb&&file(db)!==file(lockDb),'host requires distinct world and lock files');
 check(parentDir(file(db))===parentDir(file(lockDb)),'host world and lock must share verified directory');
 const creating=freshAdmission!==null,prepared=creating||existingAdmission!==null;
 check(!(creating&&existingAdmission!==null),'ambiguous prepared host admission');
 check(beforeRelease===null||prepared&&typeof beforeRelease==='function','invalid prepared closure port');
 check(!db.inTransaction(),'borrowed world connection already in transaction');
 if(creating){
  check(worldMode==='clock'&&expectedReservation!==null&&typeof freshAdmission?.assertPrepared==='function','invalid fresh host handoff');
  check(file(db)===parentDir(file(lockDb))+'/'+modeIdentity.name,'wrong fresh world path');
  check(lockDb.inTransaction()&&freshAdmission.assertPrepared(db,lockDb,expectedReservation)===true,'prepared fresh lock required');
 }else if(existingAdmission!==null){
  check(typeof existingAdmission.assertPrepared==='function'&&lockDb.inTransaction()&&existingAdmission.assertPrepared(db,lockDb)===true,'prepared existing lock required');
 }else check(!lockDb.inTransaction(),'borrowed connection already in transaction');
 check(typeof assertLegacyRetired==='function'&&assertLegacyRetired()===true,'legacy host retirement not established');
 check(journal&&typeof journal.readRaw==='function'&&typeof journal.compareAndClear==='function','legacy journal port required');
 // Fresh creation already owns the canonical BEGIN IMMEDIATE through the
 // trusted private connection binding; do not release/reacquire that lock.
 if(!prepared){lockDb.exec('PRAGMA busy_timeout=0');lockDb.exec('BEGIN IMMEDIATE');}
 let held=true,completion=null,gameplay=null,admission=null,closed=false;
 let authorityLost=false;
 const exclusive=()=>{if(authorityLost||closed)return false;try{if(held&&lockDb.inTransaction()&&assertLegacyRetired()===true)return true;}catch{}authorityLost=true;return false;};
 const active=()=>check(exclusive(),'exclusive unified host unavailable');
 let releaseAttempted=false;
 const release=()=>{check(!releaseAttempted,'host release unresolved');releaseAttempted=true;if(held){active();if(beforeRelease!==null)check(beforeRelease(db,lockDb)===true,'prepared storage closure unresolved');active();check(lockDb.inTransaction(),'host lock lost');lockDb.exec('ROLLBACK');check(!lockDb.inTransaction(),'host release unconfirmed');held=false;}closed=true;};
 try{
  identity(lockDb);active();
  const admittedEpoch=worldMode==='clock'?resolveClockAdmissionEpoch(lockDb,{assertExclusive:exclusive,allowHistoricalClock,expectedEpoch,expectedReservation}):'E1';
  const admittedFixture=admittedEpoch==='E1'?fixture:freshFixture;
  check(worldMode!=='clock'||admittedFixture?.version===(admittedEpoch==='E1'?'npc-m1a-synthetic-v0.2':'npc-m1a-synthetic-v0.3'),'wrong admitted Clock fixture');
  const opts={worldMode,digest,fixture:admittedFixture,routeCatalog,expectedEpoch:admittedEpoch,assertExclusive:exclusive,featureReview:selectClockFeatureReview(featureReview,worldMode,admittedEpoch)};
  active();
  if(creating){
   check(admittedEpoch!=='E1','fresh reservation required');
   const initialized=initializeFreshClockPreviewCandidate(db,{...opts,worldMode,profile:freshAdmission.profile,journal});
   check(initialized?.status==='initialized'&&initialized.revision===0&&!db.inTransaction()&&db.get('PRAGMA user_version')?.user_version===4,'fresh initialization unconfirmed');
   active();
  }
  check(db.get('PRAGMA application_id')?.application_id===modeIdentity.appId,'foreign host world identity');
  const version=db.get('PRAGMA user_version')?.user_version;
  let recovery='none';
  if(version===2){
   check(admittedEpoch==='E1','legacy migration requires historical epoch');
   const result=await migrateBoundPreviewProfileCandidate(db,{...opts,journal,retryUncommitted});
   if(result.status!=='migrated'){release();return result;}
   recovery=result.recovered;
  }else check(version===3||version===4,'unsupported host world schema');
  active();check(journal.readRaw()===null,'legacy pending record still present');
  let inspected=inspectMigratedProfile(db,opts);
  if(version===4){
   // Real V4 terminal and journal validation must succeed before admission.
   // A crash survivor cannot be automatically reclaimed or erased.
   const slot=inspectMigratedV4SlotCandidate(db,opts);
   check(slot.state==='ready','V4 slot unavailable, occupied or requires recovery');
   check(inspected.profile!==null&&slot.profileMissing===false&&slot.name===inspected.profile.name,'V4 profile requires reviewed recovery');
  }
  // A crashed/abandoned lease stays blocked: this host cannot reclaim it.
  const row=db.get('SELECT owner,bytes FROM preview_pending_v3 WHERE singleton=1');
  check(row&&row.owner===null&&row.bytes===null,'previous gameplay host requires recovery');
  if(inspected.profile===null)completion=bindMigratedProfileCompletionCandidate(db,opts);
  const state=()=>{active();return Object.freeze({status:gameplay?'playing':admission?'admission-unresolved':inspected.profile===null?'needs-profile':'ready',profile:structuredClone(inspected.profile),recovered:recovery});};
  return Object.freeze({
   state,
   completeProfile(profile){active();check(!gameplay&&!admission&&completion,'profile completion unavailable');const saved=completion.submit(profile);completion=null;inspected=inspectMigratedProfile(db,opts);return saved;},
   startGameplay(){active();check(inspected.profile!==null&&!completion,'complete profile before gameplay');check(!gameplay,'gameplay already started');if(!admission)admission=beginMigratedGameplayAdmission(db,{...opts,owner,newCommandId,renderPassage});let result;try{result=admission.resume();}catch(error){if(admission.status()==='REJECTED')admission=null;throw error;}if(result.status==='REJECTED'){admission=null;throw result.error;}check(result.status==='OPEN','gameplay admission retry required');gameplay=result.host;admission=null;return Object.freeze({
     state:()=>{active();return gameplay.state();},refresh:()=>{active();return gameplay.refresh();},select:id=>{active();return gameplay.select(id);},cancel:()=>{active();return gameplay.cancel();},continue:()=>{active();return gameplay.continue();},move:id=>{active();return gameplay.move(id);},send:id=>{active();return gameplay.send(id);}
   });},
   close(){active();check(!admission,'gameplay admission unresolved');if(gameplay)gameplay.close();completion?.close();release();}
  });
 }catch(e){
  // A fresh reservation and possibly created file need explicit reconciliation
  // on any failed admission. Never release/retry based on an exception alone.
  if(!prepared&&!releaseAttempted&&exclusive()&&!db.inTransaction())release();throw e;
 }
}
