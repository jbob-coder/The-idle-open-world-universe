// P02 review-only: initialize a fresh Clock preview inside an already admitted
// private world connection. No file creation, lease acquisition or old writer.
// P03 still gates actual age-free NPC/world data. Never activate this fixture in production.
import {validateAgeFreeProfile} from './age_free_profile_candidate.mjs';
import {encodeUtf8,previewIdentity} from './preview_store.mjs';
import {PENDING_JOURNAL_SCHEMA} from './fenced_pending_journal_candidate.mjs';
import {readMigratedWorldRows} from './atomic_profile_migration_candidate.mjs';
import {initializeTerminalIndex,readTerminalIndex,TERMINAL_VERSION} from './terminal_rejection_candidate.mjs';
import {canonicalWorldJson as canon} from '../tools/world_persistence_reference.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
import {clockFeatureOptions} from './clock_feature_review_options.mjs';
const check=(v,m)=>{if(!v)throw Error(m);};
const VERSION=3;
export function initializeFreshClockPreviewCandidate(db,{worldMode,profile,digest,fixture,routeCatalog,journal,assertExclusive,expectedEpoch,featureReview=null}){
 let authorityLost=false;
 const active=()=>{
  if(authorityLost)throw Error('fresh Clock authority quarantined');
  try{check(typeof assertExclusive==='function'&&assertExclusive()===true,'fresh Clock authority unavailable');}
  catch(e){authorityLost=true;throw e;}
 };
 const idleLegacy=()=>check(journal&&typeof journal.readRaw==='function'&&journal.readRaw()===null,'legacy pending record preserved');
 const blank=()=>check(db.get('PRAGMA application_id')?.application_id===0&&db.get('PRAGMA user_version')?.user_version===0&&db.get('SELECT count(*) AS n FROM sqlite_master')?.n===0,'existing database preserved');
 const hash=raw=>{const d=digest(encodeUtf8(raw));check(typeof d==='string'&&/^[a-f0-9]{64}$/.test(d),'invalid initialization digest');return d;};
 check(worldMode==='clock','fresh creation is Clock only');
 // Trusted admitted host supplies the reviewed fresh epoch, not the UI or database.
 check(typeof expectedEpoch==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(expectedEpoch)&&expectedEpoch!=='E1','fresh epoch required');
 check(validateAgeFreeProfile(profile),'invalid age-free creation profile');
 check(typeof digest==='function','missing initialization digest');
 active();idleLegacy();check(!db.inTransaction(),'caller transaction preserved');
 blank();check(db.get('PRAGMA journal_mode')?.journal_mode==='delete','unsupported fresh journal mode');
 check(db.get('PRAGMA synchronous')?.synchronous>=2,'insufficient fresh durability');
 const identity=previewIdentity(worldMode),profileBytes=canon(profile),profileHash=hash(profileBytes);
 // Let the existing deterministic gateway construct its own canonical genesis.
 // The detached port admits exactly one revision-zero initialization, no action.
 let genesis=null;
 createM1aDemoGateway({store:{read:()=>genesis,compareAndSwap(expected,next){
  check(genesis===null&&expected===null&&typeof next==='string'&&next.length<3000000,'invalid genesis write');
  const root=JSON.parse(next);
  check(canon(root)===next&&root.revision===0&&root.world?.revision===0&&root.world_id==='M1A-FIX'&&root.seed===identity.seed&&root.world?.epoch_id===expectedEpoch&&root.world.player?.actor_id==='FIX-P'&&Array.isArray(root.receipts)&&root.receipts.length===0,'invalid genesis identity');
  genesis=next;return true;
 }},fixture,routeCatalog,npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED,expectedEpoch,...clockFeatureOptions({worldMode,fixture,expectedEpoch,featureReview})});
 check(genesis!==null,'gateway did not initialize genesis');
 const genesisHash=hash(genesis);
 const opts={worldMode,digest,fixture,routeCatalog,expectedEpoch,featureReview};
 const expected=Object.freeze({epoch:expectedEpoch,worldDigest:genesisHash,profileDigest:profileHash});
 let commitAttempted=false;
 function unresolved(cause){
  const error=new Error('fresh initialization requires retained reconciliation',{cause});
  error.code='FRESH_INIT_UNRESOLVED';error.expected=expected;return error;
 }
 // Caller retains authority across this transaction and subsequent host admission.
 // Any exception after BEGIN/COMMIT must be classified by the outer host; do not retry blindly.
 active();idleLegacy();check(!db.inTransaction(),'caller transaction preserved');
 try{
  db.exec('BEGIN IMMEDIATE');active();idleLegacy();blank();
  db.exec(`PRAGMA application_id=${identity.appId}; PRAGMA user_version=${VERSION};
   CREATE TABLE preview_manifest(singleton INTEGER PRIMARY KEY CHECK(singleton=1),world_id TEXT NOT NULL,seed TEXT NOT NULL,initialized INTEGER NOT NULL CHECK(initialized IN(0,1))) STRICT;
   CREATE TABLE preview_record(singleton INTEGER PRIMARY KEY CHECK(singleton=1),revision INTEGER NOT NULL CHECK(revision>=0),bytes TEXT NOT NULL,digest TEXT NOT NULL CHECK(length(digest)=64)) STRICT;
   CREATE TABLE preview_profile(singleton INTEGER PRIMARY KEY CHECK(singleton=1),bytes TEXT NOT NULL,digest TEXT NOT NULL CHECK(length(digest)=64)) STRICT;`);
  db.run('INSERT INTO preview_manifest VALUES(1,?,?,1)','M1A-FIX',identity.seed);
  db.run('INSERT INTO preview_record VALUES(1,0,?,?)',genesis,genesisHash);
  db.run('INSERT INTO preview_profile VALUES(1,?,?)',profileBytes,profileHash);
  db.exec(PENDING_JOURNAL_SCHEMA);
  const verified=readMigratedWorldRows(db,opts,VERSION);
  const j=db.get('SELECT generation,revision,owner,bytes FROM preview_pending_v3 WHERE singleton=1');
  check(verified.record.revision===0&&verified.record.bytes===genesis&&verified.record.digest===genesisHash&&verified.p.bytes===profileBytes&&verified.p.digest===profileHash&&canon(verified.profile)===profileBytes&&j?.generation===0&&j.revision===0&&j.owner===null&&j.bytes===null,'fresh initialization readback mismatch');
  // Use the existing ledger initializer in this same transaction.
  initializeTerminalIndex(db,opts,verified);
  const durable=readMigratedWorldRows(db,opts,TERMINAL_VERSION),terminal=readTerminalIndex(db,opts,durable);
  const after=db.get('SELECT generation,revision,owner,bytes FROM preview_pending_v3 WHERE singleton=1');
  check(durable.record.bytes===genesis&&durable.record.digest===genesisHash&&durable.p.bytes===profileBytes&&durable.p.digest===profileHash&&canon(durable.profile)===profileBytes&&terminal.row.count===0&&terminal.doc.scope.epoch_id===expectedEpoch&&after?.generation===0&&after.revision===0&&after.owner===null&&after.bytes===null,'fresh V4 initialization readback mismatch');
  active();idleLegacy();active();commitAttempted=true;db.exec('COMMIT');
  check(!db.inTransaction(),'fresh commit not acknowledged');active();idleLegacy();active();
  return Object.freeze({status:'initialized',profile:durable.profile,revision:0});
 }catch(e){
  // Never roll back after observed authority loss. Outer host retains/quarantines the private port.
  try{active();}catch{throw unresolved(e);}
  try{if(db.inTransaction()){db.exec('ROLLBACK');check(!db.inTransaction(),'fresh rollback not acknowledged');}active();}
  catch{throw unresolved(e);}
  if(commitAttempted)throw unresolved(e);
  throw e;
 }
}
