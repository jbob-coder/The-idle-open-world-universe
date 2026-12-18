// P02 review-only, V4-specific slot inspection. Never claims a world lease or
// writes to a save. It is not a gameplay host or an Android bootstrap.
import {readMigratedWorldRows,readMigratedWorldRowsFromSnapshot} from './atomic_profile_migration_candidate.mjs';
import {assertInspectionSnapshot} from './readonly_snapshot_candidate.mjs';
import {readTerminalIndex,TERMINAL_VERSION} from './terminal_rejection_candidate.mjs';
import {createPendingActionJournal} from './pending_action_journal.mjs';
import {previewIdentity} from './preview_store.mjs';
import {resolveClockAdmissionEpoch} from './durable_epoch_reservation_candidate.mjs';
import {selectClockFeatureReview} from './clock_feature_review_options.mjs';
import {projectMigratedSlotSummary} from './saved_previews.mjs';
import {createNarrativePlayerFlow} from '../tools/narrative_player_flow.mjs';

const unavailable=()=>Object.freeze({state:'unavailable',name:null,profileMissing:null});
const safeCounter=n=>Number.isSafeInteger(n)&&n>=0;
const journalCounter=n=>safeCounter(n)&&n<Number.MAX_SAFE_INTEGER;
const safeOwner=o=>typeof o==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(o);
const check=(condition,message)=>{if(!condition)throw Error(message);};

export function inspectMigratedV4SlotCandidate(db,{worldMode,digest,fixture,routeCatalog,expectedEpoch='E1',snapshotPath=null,featureReview=null}={}){
 if(!db||['exec','get','inTransaction'].some(k=>typeof db[k]!=='function'))return unavailable();
 if(db.inTransaction())return unavailable(); // Never join, finish or roll back another owner's transaction.
 let begun=false;
 try{
  db.exec('BEGIN');begun=true;
  const opts={worldMode,digest,fixture,routeCatalog,expectedEpoch,featureReview};
  // The validated reader checks DB identity, schema V4, profile, hash,
  // checkpoint and deterministic history. Terminal receipts are verified too.
  const rows=snapshotPath===null?readMigratedWorldRows(db,opts,TERMINAL_VERSION):readMigratedWorldRowsFromSnapshot(db,opts,snapshotPath,TERMINAL_VERSION);
  const terminal=readTerminalIndex(db,opts,rows);
  const j=db.get('SELECT generation,revision,owner,bytes FROM preview_pending_v3 WHERE singleton=1');
  check(j&&journalCounter(j.generation)&&journalCounter(j.revision)&&
    (j.owner===null||safeOwner(j.owner))&&
    (j.bytes===null||typeof j.bytes==='string'),'invalid V4 journal row');
  check(j.owner!==null||j.bytes===null,'orphan pending action');
  if(j.owner!==null)check(j.generation>0&&j.revision>0,'invalid V4 lease');
  let status=j.owner===null?'ready':'occupied';
  if(j.bytes!==null){
   // Decode through the existing legacy-compatible envelope validator, not a
   // parallel parser. The expected record is read, never deleted or changed.
   const identity=previewIdentity(worldMode);
   const snapshot=createPendingActionJournal({
    getItemSync:()=>j.bytes,
    setItemSync:()=>{throw Error('read-only slot inspection');},
    removeItemSync:()=>{throw Error('read-only slot inspection');}
   },{worldMode,identity,expectedEpoch}).read();
   // Reuse the actual restore constructor's saved-presentation validation.
   // No transport, recovery or command allocation is permitted during inspection.
   const deny=()=>{throw Error('read-only slot inspection');};
   createNarrativePlayerFlow({gateway:{readView:deny,submit:deny,reconcile:deny},newCommandId:deny,saved:snapshot});
   const root=JSON.parse(rows.record.bytes),p=snapshot?.pending;
   check(p&&p.world_id===root.world_id&&p.epoch_id===root.world.epoch_id&&
     p.actor_id===root.world.player.actor_id&&safeCounter(p.actor_visible_revision)&&
     p.actor_visible_revision<=root.revision,'foreign or future pending command');
   // Rejection proof and journal cleanup commit atomically. A surviving
   // pending record for that same ID is a contradiction, not recoverable work.
   check(!terminal.byId.has(p.command_id),'terminally rejected command is still pending');
   // Recovery can legitimately find a prepared command from an older world
   // revision. Preserve it, but bind its preparation time to the actual
   // immutable receipt history rather than trusting the pending envelope.
   const preparedAt=p.actor_visible_revision===root.revision?root.world.now_ms:
     root.receipts[p.actor_visible_revision]?.receipt?.start_ms;
   check(safeCounter(p.prepared_ms)&&p.prepared_ms===preparedAt,'pending prepare time not in world history');
   check(p.choice_id===p.row_id+'-'+p.actor_visible_revision,'invalid prepared choice identity');
   const committed=root.receipts.find(e=>e.command_id===p.command_id);
   if(committed)check(committed.choice_id===p.choice_id&&committed.receipt.source_row_id===p.row_id&&committed.receipt.start_ms===p.prepared_ms&&committed.receipt.resulting_public_head.actor_visible_revision===p.actor_visible_revision+1,'committed pending identity mismatch');
   status='pending';
  }
  const name=rows.profile?.name??null;
  check(name===null||typeof name==='string'&&name.length>0&&name.length<=128,'invalid profile name');
  db.exec('COMMIT');begun=false;
  return Object.freeze({state:status,name,profileMissing:rows.profile===null});
 }catch{
  if(begun&&db.inTransaction())try{db.exec('ROLLBACK');}catch{}
  return unavailable(); // Corruption, unsupported schema and access errors fail closed.
 }
}

// Menu inspection only. Caller owns canonical, privately retained host lock
// and read-only world port. No acquisition, release, migration or repair.
// Missing files, sidecars and registry reservations are independently checked.
// Historical V2/V3 admission requires a different reviewed audit boundary.
export function inspectTrustedV4MenuSlot({lockDb,db=null,worldMode,exists,readLegacyRaw,assertExclusive,digest,fixture,freshFixture=null,allowHistoricalClock=false,routeCatalog,legacyKvPath=null,worldSnapshot=false,featureReview=null}={}){
 const unavailable=()=>({state:'unavailable',profile:null});
 let lost=false;
 const active=()=>{if(!lost){try{lost=typeof assertExclusive!=='function'||assertExclusive()!==true||!lockDb.inTransaction();}catch{lost=true;}}check(!lost,'inspection authority unavailable');return true;};
 try{
  active();
  check(['legacy','clock'].includes(worldMode)&&typeof allowHistoricalClock==='boolean'&&typeof exists==='function'&&typeof readLegacyRaw==='function','invalid menu inspection ports');
  const lockFile=lockDb.get('PRAGMA database_list')?.file;
  check(typeof lockFile==='string'&&lockFile.startsWith('/')&&lockFile.endsWith('/godseed-host-lock.db')&&!lockFile.includes('\\')&&!lockFile.split('/').some(s=>s==='.'||s==='..'),'invalid canonical lock path');
  const directory=lockFile.slice(0,-'godseed-host-lock.db'.length);
  check(legacyKvPath===null||legacyKvPath===directory+'SQLite/ExpoSQLiteStorage','invalid verified SDK KV path');
  const identity=previewIdentity(worldMode),worldFile=directory+identity.name;
  const clockEpoch=resolveClockAdmissionEpoch(lockDb,{assertExclusive:active,allowHistoricalClock:true});
  const epoch=worldMode==='clock'?clockEpoch:'E1';
  const present=()=>{active();const p=exists(worldFile);check(typeof p==='boolean','unverified world presence');for(const suffix of ['-journal','-wal','-shm'])check(exists(worldFile+suffix)===false,'world sidecar present or unverified');active();return p;};
  // Explicit, trusted SDK path opt-in. A missing legacy KV is not an empty
  // journal unless both old-writer exclusion and the canonical file scope
  // are proven. A fresh reservation with no target is unresolved, not empty.
  let kvScope=null;
  const probe=path=>{active();const p=exists(path);check(typeof p==='boolean','unverified file presence');active();return p;};
  const noSidecars=path=>['-journal','-wal','-shm'].every(s=>!probe(path+s));
  const cleanLegacy=()=>{
   active();
   if(legacyKvPath===null){check(readLegacyRaw(worldMode)===null,'legacy recovery unavailable');active();return;}
   const absent=!probe(legacyKvPath);
   check(kvScope===null||kvScope.absent===absent,'KV presence changed during inspection');
   if(!absent){
    check(readLegacyRaw(worldMode)===null,'legacy recovery unavailable');active();
    check(probe(legacyKvPath),'KV disappeared during inspection');
    kvScope={absent:false};return;
   }
   const legacyPath=directory+previewIdentity('legacy').name,clockPath=directory+previewIdentity('clock').name;
   check(noSidecars(legacyKvPath)&&!probe(legacyPath)&&noSidecars(legacyPath),'missing KV cannot authorize legacy recovery');
   const clockPresent=probe(clockPath);
   check(noSidecars(clockPath)&&clockPresent===(clockEpoch!=='E1'),'missing KV cannot authorize historical or unresolved Clock recovery');
   check(kvScope===null||kvScope.clockPresent===clockPresent,'Clock presence changed during inspection');
   active();check(!probe(legacyKvPath)&&noSidecars(legacyKvPath)&&!probe(legacyPath)&&noSidecars(legacyPath)&&probe(clockPath)===clockPresent&&noSidecars(clockPath),'absence proof changed');
   kvScope={absent:true,clockPresent};
  };
  cleanLegacy();
  if(!present()){
   check(db===null&&!(worldMode==='clock'&&epoch!=='E1'),'reserved or open missing world');
   cleanLegacy();check(!present(),'target changed during inspection');active();
   return {state:'absent',profile:null};
  }
  check(db&&typeof db.inTransaction==='function'&&!db.inTransaction(),'world connection unavailable or busy');
  check(db.get('PRAGMA query_only')?.query_only===1,'world inspection requires read-only query port');
  const file=db.get('PRAGMA database_list');
  check(typeof worldSnapshot==='boolean','invalid inspection port kind');
  if(worldSnapshot)assertInspectionSnapshot(db,worldFile);
  else check(file?.name==='main'&&file.file===worldFile,'foreign world inspection path');
  check(db.get('PRAGMA application_id')?.application_id===identity.appId&&db.get('PRAGMA user_version')?.user_version===4,'unreviewed slot schema');
  check(worldMode!=='clock'||epoch!=='E1'||allowHistoricalClock===true,'historical Clock inspection not established');
  const selectedFixture=epoch==='E1'?fixture:freshFixture;
  check(worldMode!=='clock'||selectedFixture?.version===(epoch==='E1'?'npc-m1a-synthetic-v0.2':'npc-m1a-synthetic-v0.3'),'wrong inspection fixture');
  const slot=inspectMigratedV4SlotCandidate(db,{worldMode,digest,fixture:selectedFixture,routeCatalog,expectedEpoch:epoch,snapshotPath:worldSnapshot?worldFile:null,featureReview:selectClockFeatureReview(featureReview,worldMode,epoch)});
  active();check(!db.inTransaction()&&db.get('PRAGMA query_only')?.query_only===1,'world inspection cleanup unconfirmed');
  if(worldSnapshot)assertInspectionSnapshot(db,worldFile);
  cleanLegacy();check(present(),'target changed during inspection');active();
  return projectMigratedSlotSummary(slot);
 }catch{return unavailable();}
}
