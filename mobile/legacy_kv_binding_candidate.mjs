// P02 review-only: bind the existing KV adapter to Expo SDK 54's actual
// SQLiteStorage database. This is not a host, lock or retirement mechanism.
import {legacyKvPort} from './legacy_kv_port_candidate.mjs';
export function createLegacyKvBinding({sqlite,exists,worldMode,identity,assertExclusive}) {
 const check=(ok,m)=>{if(!ok)throw Error(m)};
 check(sqlite&&typeof sqlite.openDatabaseSync==='function'&&typeof exists==='function'&&typeof assertExclusive==='function','invalid platform ports');
 const directory=sqlite.defaultDatabaseDirectory;
 check(typeof directory==='string'&&directory.startsWith('/')&&!directory.includes('\0')&&!directory.includes('\\')&&!directory.split('/').some(s=>s==='.'||s==='..'),'invalid Android SQLite directory');
 const path=directory.replace(/\/+$/,'')+'/ExpoSQLiteStorage';
 let phase='new',db=null,port=null,lost=false,attempted=false;
 function active(){if(!lost){try{lost=assertExclusive()!==true}catch{lost=true}}check(!lost,'legacy writer exclusion unavailable');}
 function admitted(){check(phase==='open','KV binding not admitted');active();}
 function fileExists(name){const result=exists(name);check(typeof result==='boolean','invalid KV file probe');return result;}
 function dispose(){
  if(db===null){phase='closed';return;}
  phase='closing';port=null;
  // Private connection only. A close acknowledgement may be uncertain;
  // never reopen or reuse this binding after a failed close.
  try{check(!db.isInTransactionSync(),'private KV connection has unresolved transaction');db.closeSync();db=null;phase='closed';}
  catch(e){phase='quarantined';throw e;}
 }
 const journal=Object.freeze({readRaw(){admitted();return port.readRaw();},compareAndClear(raw){admitted();return port.compareAndClear(raw);}});
 return Object.freeze({
  state:()=>phase,
  open(){
   check(phase==='new','KV binding already used');phase='opening';
   try{
    active();
    // Never create a missing or sidecar-only database through openDatabaseSync.
    // The existing application must establish the SDK's real KV file first.
    if(!fileExists(path)){
     const orphan=['-journal','-wal','-shm'].some(s=>fileExists(path+s));
     throw Error(orphan?'KV sidecars without main file':'existing KV file missing');
    }
    active();attempted=true;db=sqlite.openDatabaseSync('ExpoSQLiteStorage',{useNewConnection:true});
    check(db&&typeof db.closeSync==='function','invalid private KV connection');
    port=legacyKvPort(db,{worldMode,identity,expectedPath:path,assertExclusive:()=>{active();return true;}});
    // Validate identity, schema, and stored value before exposing any journal.
    port.readRaw();active();phase='open';return journal;
   }catch(e){
    if(db===null){phase=attempted?'quarantined':'closed';throw e;}
    try{dispose();}catch(closeError){throw new AggregateError([e,closeError],'KV binding admission and cleanup failed');}throw e;
   }
  },
  close(){check(phase==='open'||phase==='closed','KV binding cannot close in current state');if(phase==='open')dispose();}
 });
}
