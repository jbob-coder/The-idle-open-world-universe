// Review-only read-only menu projection. Does not admit gameplay or acquire a lease.
import {readMigratedWorldRows} from './atomic_profile_migration_candidate.mjs';
import {readFencedPendingJournalInfo} from './fenced_pending_journal_candidate.mjs';
const unavailable=()=>Object.freeze({state:'unavailable',name:null,profileMissing:null});
export function inspectMigratedSlotCandidate(db,{worldMode,digest,fixture,routeCatalog}){
 // Never join or roll back someone else's transaction.
 if(db.inTransaction())return unavailable();
 let started=false;
 try{
  db.exec('BEGIN');started=true;
  const {profile}=readMigratedWorldRows(db,{worldMode,digest,fixture,routeCatalog});
  const journal=readFencedPendingJournalInfo(db,{worldMode});
  const result=Object.freeze({state:journal.hasPending?'pending':journal.occupied?'occupied':'ready',
   name:profile?.name??null,profileMissing:profile===null});
  db.exec('COMMIT');started=false;
  return result;
 }catch{
  if(started&&db.inTransaction())db.exec('ROLLBACK');
  return unavailable();
 }
}
