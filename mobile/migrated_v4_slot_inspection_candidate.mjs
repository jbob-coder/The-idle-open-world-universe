// P02 review-only, V4-specific slot inspection. Never claims a world lease or
// writes to a save. It is not a gameplay host or an Android bootstrap.
import {readMigratedWorldRows} from './atomic_profile_migration_candidate.mjs';
import {readTerminalIndex,TERMINAL_VERSION} from './terminal_rejection_candidate.mjs';
import {createPendingActionJournal} from './pending_action_journal.mjs';
import {previewIdentity} from './preview_store.mjs';
import {createNarrativePlayerFlow} from '../tools/narrative_player_flow.mjs';

const unavailable=()=>Object.freeze({state:'unavailable',name:null,profileMissing:null});
const safeCounter=n=>Number.isSafeInteger(n)&&n>=0;
const journalCounter=n=>safeCounter(n)&&n<Number.MAX_SAFE_INTEGER;
const safeOwner=o=>typeof o==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(o);
const check=(condition,message)=>{if(!condition)throw Error(message);};

export function inspectMigratedV4SlotCandidate(db,{worldMode,digest,fixture,routeCatalog,expectedEpoch='E1'}={}){
 if(!db||['exec','get','inTransaction'].some(k=>typeof db[k]!=='function'))return unavailable();
 if(db.inTransaction())return unavailable(); // Never join, finish or roll back another owner's transaction.
 let begun=false;
 try{
  db.exec('BEGIN');begun=true;
  const opts={worldMode,digest,fixture,routeCatalog,expectedEpoch};
  // The validated reader checks DB identity, schema V4, profile, hash,
  // checkpoint and deterministic history. Terminal receipts are verified too.
  const rows=readMigratedWorldRows(db,opts,TERMINAL_VERSION);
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
