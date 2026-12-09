// Fresh, empty database admission using the existing B2 genesis and V4 validators.
// The caller owns the real exclusive host lock and the borrowed SQLite connection.
// No legacy migration, alternative gameplay engine, age-bearing player profile,
// auto-retry or destruction of an existing database. NPC fixture remains legacy.
import {PREVIEW_CHECKPOINT_SCHEMA,encodeUtf8,previewIdentity} from './preview_store.mjs';
import {validateAgeFreeProfile} from './age_free_profile_candidate.mjs';
import {readMigratedWorldRows} from './atomic_profile_migration_candidate.mjs';
import {PENDING_JOURNAL_SCHEMA} from './fenced_pending_journal_candidate.mjs';
import {initializeTerminalIndex,readTerminalIndex,TERMINAL_VERSION} from './terminal_rejection_candidate.mjs';
import {createM1aDemoGateway} from '../tools/m1a_demo_gateway.mjs';
import {createAtomicMemoryStore,canonicalWorldJson as canon} from '../tools/world_persistence_reference.mjs';
const check=(ok,message)=>{if(!ok)throw Error(message);};
export function initializeFreshAgeFreeV4(db,{worldMode,digest,fixture,routeCatalog,profile,assertExclusive}){
 const id=previewIdentity(worldMode);
 const exclusive=()=>check(typeof assertExclusive==='function'&&assertExclusive()===true,'fresh host exclusivity unavailable');
 exclusive();
 check(db&&['exec','get','run','inTransaction'].every(k=>typeof db[k]==='function')&&!db.inTransaction(),'fresh database connection unavailable');
 check(typeof digest==='function'&&validateAgeFreeProfile(profile),'invalid age-free creation profile');
 const profileBytes=canon(profile),snapshot=JSON.parse(profileBytes);
 check(validateAgeFreeProfile(snapshot),'invalid frozen creation profile');
 const hash=s=>{const h=digest(encodeUtf8(s));check(typeof h==='string'&&/^[a-f0-9]{64}$/.test(h),'invalid fresh digest');return h;};
 // The actual existing gateway authors genesis in memory; not an alternative world.
 const genesis=createAtomicMemoryStore();
 createM1aDemoGateway({store:genesis,fixture,routeCatalog,seed:id.seed,npcClock:worldMode==='clock'});
 const bytes=genesis.read(),root=JSON.parse(bytes);
 check(root.revision===0&&root.receipts.length===0&&root.seed===id.seed,'unexpected genesis checkpoint');
 const worldDigest=hash(bytes),profileDigest=hash(profileBytes);
 const opts={worldMode,digest,fixture,routeCatalog};
 exclusive();
 db.exec('BEGIN IMMEDIATE');
 try{
  exclusive();
  // All writes, including application_id, schema version and terminal ledger,
  // are in one real transaction. Reject any initialized or foreign database.
  check(db.get('PRAGMA application_id')?.application_id===0&&db.get('PRAGMA user_version')?.user_version===0&&db.get('SELECT count(*) AS n FROM sqlite_master')?.n===0,'fresh database must be empty');
  check(db.get('PRAGMA journal_mode')?.journal_mode==='delete','unsupported fresh database journal mode');
  db.exec('PRAGMA application_id='+id.appId+'; PRAGMA user_version=3; '+PREVIEW_CHECKPOINT_SCHEMA);
  check(db.run('INSERT INTO preview_manifest VALUES(1,?,?,1)',root.world_id,id.seed).changes===1,'fresh manifest insert failed');
  check(db.run('INSERT INTO preview_record VALUES(1,0,?,?)',bytes,worldDigest).changes===1,'fresh checkpoint insert failed');
  check(db.run('INSERT INTO preview_profile VALUES(1,?,?)',profileBytes,profileDigest).changes===1,'fresh profile insert failed');
  db.exec(PENDING_JOURNAL_SCHEMA);
  const prior=readMigratedWorldRows(db,opts,3);
  initializeTerminalIndex(db,opts,prior);
  const after=readMigratedWorldRows(db,opts,TERMINAL_VERSION);
  const journal=db.get('SELECT generation,revision,owner,bytes FROM preview_pending_v3 WHERE singleton=1');
  check(canon(after)===canon(prior)&&after.record.bytes===bytes&&after.record.digest===worldDigest&&after.p.bytes===profileBytes&&after.p.digest===profileDigest&&after.record.revision===0,'fresh world readback mismatch');
  check(journal?.generation===0&&journal.revision===0&&journal.owner===null&&journal.bytes===null,'fresh pending journal not empty');
  check(readTerminalIndex(db,opts,after).row.count===0,'fresh terminal ledger not empty');
  exclusive();
  db.exec('COMMIT');
  return Object.freeze({profile:JSON.parse(profileBytes),checkpoint:bytes,revision:0,storageVersion:TERMINAL_VERSION});
 }catch(error){if(db.inTransaction())db.exec('ROLLBACK');throw error;}
}
