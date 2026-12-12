// Review-only actual SQLite migration of PLAYER PROFILE, not NPC state.
// Must not be imported by the app until independent review and real host fencing.
import {candidateAgeFreeProfile,validateAgeFreeProfile} from './age_free_profile_candidate.mjs';
import {validatePreviewProfile} from './character_draft.mjs';
import {encodeUtf8,previewIdentity} from './preview_store.mjs';
import {PENDING_JOURNAL_SCHEMA} from './fenced_pending_journal_candidate.mjs';
import {readTerminalIndex,TERMINAL_VERSION} from './terminal_rejection_candidate.mjs';
import {assertInspectionSnapshot} from './readonly_snapshot_candidate.mjs';
import {recoverLegacyPendingForMigration} from './legacy_recovery_migration_gate.mjs';
import {canonicalWorldJson as canon} from '../tools/world_persistence_reference.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
import {clockFeatureOptions} from './clock_feature_review_options.mjs';
const check=(v,m)=>{if(!v)throw Error(m);};
const VERSION=3;
function tx(db,write,fn){
 check(!db.inTransaction(),'nested profile migration transaction');
 db.exec(write?'BEGIN IMMEDIATE':'BEGIN');
 try{const r=fn();db.exec('COMMIT');return r;}
 catch(e){if(db.inTransaction())db.exec('ROLLBACK');throw e;}
}
function read(db,opts,version,journalMode='delete'){
 const {worldMode,digest,fixture,routeCatalog,expectedEpoch='E1',featureReview=null}=opts,id=previewIdentity(worldMode);
 check(typeof expectedEpoch==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(expectedEpoch)&&(worldMode==='clock'||expectedEpoch==='E1'),'invalid migration epoch');
 check(db.get('PRAGMA application_id')?.application_id===id.appId&&db.get('PRAGMA user_version')?.user_version===version,'incompatible profile migration version or identity');
 check(db.get('PRAGMA journal_mode')?.journal_mode===journalMode,'unsupported migration journal mode');
 const manifest=db.get('SELECT * FROM preview_manifest WHERE singleton=1');
 check(manifest?.world_id==='M1A-FIX'&&manifest.seed===id.seed&&manifest.initialized===1,'invalid initialized manifest');
 const record=db.get('SELECT * FROM preview_record WHERE singleton=1'),p=db.get('SELECT * FROM preview_profile WHERE singleton=1');
 const hashed=row=>row&&typeof row.bytes==='string'&&row.bytes.length>0&&row.bytes.length<3000000&&/^[a-f0-9]{64}$/.test(row.digest)&&digest(encodeUtf8(row.bytes))===row.digest;
 check(hashed(record)&&hashed(p),'migration checksum mismatch');
 const profile=JSON.parse(p.bytes),root=JSON.parse(record.bytes);
 check(canon(profile)===p.bytes&&(profile===null||(version===2?validatePreviewProfile(profile):validateAgeFreeProfile(profile))),'invalid migration profile');
 check(canon(root)===record.bytes&&record.revision===root.revision,'invalid migration checkpoint bytes');
 check(root.world?.epoch_id===expectedEpoch,'foreign migration epoch');
 // Actual gateway constructor validates full legacy root and causal receipt chain.
 // Read-only port deliberately cannot initialize or commit.
 createM1aDemoGateway({store:{read:()=>record.bytes,compareAndSwap:()=>{throw Error('migration audit attempted world mutation');}},fixture,routeCatalog,expectedEpoch,...worldMode==='clock'?{npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED}:{},...clockFeatureOptions({worldMode,fixture,expectedEpoch,featureReview})});
 return {manifest,record,p,profile};
}
function same(a,b){return canon(a)===canon(b);}
// Internal trusted storage port: caller must hold the same connection's transaction.
export function readMigratedWorldRows(db,opts,version=VERSION){check(db.inTransaction()&&[VERSION,TERMINAL_VERSION].includes(version),'migration row reader requires transaction and compatible version');return read(db,opts,version);}
// Only the branded, source-bound read-only memory port may use memory journal mode.
export function readMigratedWorldRowsFromSnapshot(db,opts,sourcePath,version=VERSION){assertInspectionSnapshot(db,sourcePath);check(db.inTransaction()&&version===TERMINAL_VERSION,'snapshot row reader requires V4 transaction');return read(db,opts,version,'memory');}
export function inspectMigratedProfile(db,opts){
 return tx(db,false,()=>{
  const version=db.get('PRAGMA user_version')?.user_version;
  check([VERSION,TERMINAL_VERSION].includes(version),'incompatible profile migration version or identity');
  const s=read(db,opts,version);
  if(version===TERMINAL_VERSION)readTerminalIndex(db,opts,s);
  const journal=db.get('SELECT generation,revision,owner,bytes FROM preview_pending_v3 WHERE singleton=1');
  check(journal&&Number.isSafeInteger(journal.generation)&&journal.generation>=0&&Number.isSafeInteger(journal.revision)&&journal.revision>=0,'missing migrated journal');
  // Inspection does not admit gameplay, claim a journal, or display NPC age data.
  return Object.freeze({profile:s.profile,checkpoint:s.record.bytes,revision:s.record.revision});
 });
}
export async function migratePreviewProfileCandidate(db,opts){
 const {store,gateway,journal,assertExclusive,retryUncommitted=false,digest,worldMode}=opts;
 const exclusive=()=>check(typeof assertExclusive==='function'&&assertExclusive()===true,'legacy host exclusivity unavailable');
 exclusive();
 // Only v2 supported: no implicit migration or synthetic profile for v1.
 const initial=tx(db,false,()=>read(db,opts,2));
 check(store.read()===initial.record.bytes,'legacy store and migration database disagree');
 const recovery=await recoverLegacyPendingForMigration({worldMode,store,gateway,journal,assertExclusive,retryUncommitted});
 if(recovery.status!=='ready')return recovery;
 exclusive();check(journal.readRaw()===null,'legacy journal not empty');
 const next=candidateAgeFreeProfile(initial.profile),bytes=canon(next),checksum=digest(encodeUtf8(bytes));
 check(typeof checksum==='string'&&/^[a-f0-9]{64}$/.test(checksum),'invalid migrated digest');
 return tx(db,true,()=>{
  exclusive();check(journal.readRaw()===null,'legacy journal changed before migration');
  const current=read(db,opts,2);
  check(current.record.bytes===recovery.checkpoint&&same(initial.p,current.p)&&same(initial.manifest,current.manifest),'stale migration checkpoint or profile');
  const result=db.run('UPDATE preview_profile SET bytes=?,digest=? WHERE singleton=1 AND bytes=? AND digest=?',bytes,checksum,initial.p.bytes,initial.p.digest);
  check(result.changes===1,'profile migration CAS failed');
  db.exec(PENDING_JOURNAL_SCHEMA);
  db.exec('PRAGMA user_version=3');
  const verified=read(db,opts,VERSION);
  const j=db.get('SELECT generation,revision,owner,bytes FROM preview_pending_v3 WHERE singleton=1');
  check(same(verified.record,current.record)&&same(verified.manifest,current.manifest)&&verified.p.bytes===bytes&&verified.p.digest===checksum&&j&&j.generation===0&&j.revision===0&&j.owner===null&&j.bytes===null,'migration readback mismatch');
  exclusive();check(journal.readRaw()===null,'legacy journal changed during migration');
  return Object.freeze({status:'migrated',recovered:recovery.recovered,profile:verified.profile,checkpoint:verified.record.bytes,revision:verified.record.revision});
 });
}

// Review-only V3 writer for a migrated slot whose creation profile was absent.
// Caller must supply the admitted checkpoint and real exclusive host authority.
export function completeMigratedProfileCandidate(db,opts){
 const {profile,expectedCheckpoint,assertExclusive,digest}=opts;
 const exclusive=()=>check(typeof assertExclusive==='function'&&assertExclusive()===true,'profile completion exclusivity unavailable');
 check(validateAgeFreeProfile(profile),'invalid age-free profile');
 check(typeof expectedCheckpoint==='string'&&expectedCheckpoint.length>0,'profile completion checkpoint required');
 exclusive();
 return tx(db,true,()=>{
  const before=read(db,opts,VERSION);
  check(before.record.bytes===expectedCheckpoint,'stale profile completion checkpoint');
  check(before.profile===null,'profile already completed');
  const readJournal=()=>db.get('SELECT * FROM preview_pending_v3 WHERE singleton=1');
  const journal=readJournal();
  check(journal&&Number.isSafeInteger(journal.generation)&&journal.generation>=0&&Number.isSafeInteger(journal.revision)&&journal.revision>=0&&journal.owner===null&&journal.bytes===null,'profile completion journal not idle');
  const bytes=canon(profile),checksum=digest(encodeUtf8(bytes));
  check(typeof checksum==='string'&&/^[a-f0-9]{64}$/.test(checksum),'invalid completion digest');
  const written=db.run('UPDATE preview_profile SET bytes=?,digest=? WHERE singleton=1 AND bytes=? AND digest=?',bytes,checksum,before.p.bytes,before.p.digest);
  check(written.changes===1,'profile completion CAS failed');
  const after=read(db,opts,VERSION);
  check(same(after.record,before.record)&&same(after.manifest,before.manifest)&&same(readJournal(),journal)&&after.p.bytes===bytes&&after.p.digest===checksum,'profile completion readback mismatch');
  exclusive();
  return Object.freeze({profile:after.profile,checkpoint:after.record.bytes,revision:after.record.revision});
 });
}

// A review-only host callback: the panel supplies profile data, not a DB/checkpoint.
export function bindMigratedProfileCompletionCandidate(db,opts){
 const {worldMode,digest,fixture,routeCatalog,assertExclusive,expectedEpoch='E1',featureReview=null}=opts;
 const scope={worldMode,digest,fixture,routeCatalog,assertExclusive,expectedEpoch,featureReview};
 check(typeof assertExclusive==='function'&&assertExclusive()===true,'profile completion exclusivity unavailable');
 const admitted=inspectMigratedProfile(db,scope);
 check(admitted.profile===null,'profile already completed');
 let closed=false;
 return Object.freeze({
  submit(profile){
   check(!closed,'profile completion port closed');
   const saved=completeMigratedProfileCandidate(db,{...scope,profile,expectedCheckpoint:admitted.checkpoint});
   closed=true;
   return saved;
  },
  close(){closed=true;}
 });
}
