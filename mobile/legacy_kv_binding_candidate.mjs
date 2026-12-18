// P02 review-only: bind the existing KV adapter to Expo SDK 54's actual
// SQLiteStorage database. This is not a host, lock or retirement mechanism.
import {legacyKvPort} from './legacy_kv_port_candidate.mjs';
export function createLegacyKvBinding({sqlite,exists,worldMode,identity,assertExclusive,proveAbsent=null}) {
 const check=(ok,m)=>{if(!ok)throw Error(m)};
 check(sqlite&&typeof sqlite.openDatabaseSync==='function'&&typeof exists==='function'&&typeof assertExclusive==='function','invalid platform ports');
 check(proveAbsent===null||worldMode==='clock'&&typeof proveAbsent==='function'&&identity?.name==='godseed-b2-clock-preview-v1.db'&&identity?.seed==='M1A-FIXTURE-clock-v1'&&identity?.appId===0x47535032,'invalid absent KV policy');
 const directory=sqlite.defaultDatabaseDirectory;
 check(typeof directory==='string'&&directory.startsWith('/')&&!directory.includes('\0')&&!directory.includes('\\')&&!directory.split('/').some(s=>s==='.'||s==='..'),'invalid Android SQLite directory');
 const path=directory.replace(/\/+$/,'')+'/ExpoSQLiteStorage';
 let phase='new',db=null,port=null,lost=false,attempted=false,absent=false;
 function active(){if(!lost){try{lost=assertExclusive()!==true}catch{lost=true}}check(!lost,'legacy writer exclusion unavailable');}
 function admitted(){check(phase==='open','KV binding not admitted');active();}
 function fileExists(name){const result=exists(name);check(typeof result==='boolean','invalid KV file probe');return result;}
 function absentFiles(){return ['', '-journal','-wal','-shm'].every(s=>!fileExists(path+s));}
 function verifyAbsent(requireProof=true){
  if(!absent)return;
  try{admitted();check(absentFiles(),'previously absent KV appeared');if(requireProof)check(proveAbsent()===true,'absent KV not authorized');active();check(absentFiles(),'previously absent KV appeared');}
  catch(e){phase='quarantined';throw e;}
 }
 function dispose(){
  if(db===null){phase='closed';return;}
  phase='closing';port=null;
  // Private connection only. A close acknowledgement may be uncertain;
  // never reopen or reuse this binding after a failed close.
  try{check(!db.isInTransactionSync(),'private KV connection has unresolved transaction');db.closeSync();db=null;phase='closed';}
  catch(e){phase='quarantined';throw e;}
 }
 const journal=Object.freeze({readRaw(){if(absent){verifyAbsent();return null;}admitted();return port.readRaw();},compareAndClear(raw){if(absent){verifyAbsent();throw Error('absent KV cannot clear journal');}admitted();return port.compareAndClear(raw);}});
 return Object.freeze({
  state:()=>phase,
  assertAbsentStable(){verifyAbsent();},
  open(){
   check(phase==='new','KV binding already used');phase='opening';
   try{
    active();
    // Never create a missing or sidecar-only database through openDatabaseSync.
    // Absence is provisional until the trusted fresh/registry proof is checked.
    if(!fileExists(path)){
     check(absentFiles(),'KV sidecars without main file');
     check(proveAbsent!==null,'existing KV file missing');
     active();check(absentFiles(),'KV appeared during absence admission');
     absent=true;phase='open';return journal;
    }
    active();attempted=true;db=sqlite.openDatabaseSync('ExpoSQLiteStorage',{useNewConnection:true});
    check(db&&typeof db.closeSync==='function','invalid private KV connection');
    port=legacyKvPort(db,{worldMode,identity,expectedPath:path,assertExclusive:()=>{active();return true;}});
    // Validate identity, schema, and stored value before exposing any journal.
    port.readRaw();active();
    check(['delete','wal'].includes(db.getFirstSync('PRAGMA journal_mode')?.journal_mode),'unsupported KV journal mode');
    db.execSync('PRAGMA synchronous=EXTRA');
    check(db.getFirstSync('PRAGMA synchronous')?.synchronous===3,'KV durability not established');
    active();phase='open';return journal;
   }catch(e){
    if(lost){phase='quarantined';throw e;}
    if(db===null){phase=attempted?'quarantined':'closed';throw e;}
    try{dispose();}catch(closeError){throw new AggregateError([e,closeError],'KV binding admission and cleanup failed');}throw e;
   }
  },
  close(){check(phase==='open'||phase==='closed','KV binding cannot close in current state');if(phase==='open'){verifyAbsent(false);dispose();}}
 });
}
