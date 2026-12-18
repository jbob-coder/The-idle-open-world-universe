// Review-only native UI store. No default KV fallback or gameplay authority.
import {importUiPreferences,UI_SETTINGS_DB,UI_PREF_KEY} from './ui_preferences_import_candidate.mjs';
import {validatePrefs} from './player_preferences.mjs';
import {GUIDE_KEY} from './opening_guide.mjs';
const check=(v,m)=>{if(!v)throw Error(m);};
const suffixes=['-journal','-wal','-shm'];
const known=key=>key===UI_PREF_KEY||key===GUIDE_KEY;
function valid(key,value){if(typeof value!=='string')return false;if(key===GUIDE_KEY)return value==='dismissed';try{return validatePrefs(JSON.parse(value));}catch{return false;}}
const canonical=p=>typeof p==='string'&&p.startsWith('/')&&!p.includes('\\')&&!p.includes('\0')&&!p.split('/').some((s,i)=>i>0&&(!s||s==='.'||s==='..'));
const uriPath=uri=>{check(typeof uri==='string'&&uri.startsWith('file:///'),'invalid native URI');return decodeURIComponent(uri.slice(7));};
// The native caller provides continuous independently verified exclusion during prepare.
// No UI methods are exposed until the imported target is fully verified.
export function createUiPreferencesBootstrap({sqlite,documentUri,fileFor,directoryFor,assertExclusive,assertSourceAbsent}){
 const directory=sqlite?.defaultDatabaseDirectory;
 check(canonical(directory)&&directory.endsWith('/SQLite')&&uriPath(documentUri).replace(/\/+$/,'')===directory.slice(0,-7),'invalid canonical UI database directory');
 check(typeof fileFor==='function'&&typeof directoryFor==='function'&&typeof assertExclusive==='function'&&typeof sqlite.openDatabaseSync==='function'&&typeof sqlite.deserializeDatabaseSync==='function','invalid native settings ports');
 const targetPath=directory+'/'+UI_SETTINGS_DB;
 let phase='new',db=null,initializing=false,opening=false;
 const active=()=>check(assertExclusive()===true,'settings bootstrap authority lost');
 function info(path,isDirectory=false){const f=(isDirectory?directoryFor:fileFor)(path),i=f.info();const p=uriPath(i?.uri);check(typeof i?.exists==='boolean'&&(isDirectory?p.replace(/\/+$/,''):p)===path,'unverified settings file identity');return {f,i};}
 function noSidecars(path){for(const s of suffixes)check(info(path+s).i.exists===false,'settings sidecar present');}
 const port=()=>({exec:s=>db.execSync(s),get:(s,...p)=>db.getFirstSync(s,...p),all:(s,...p)=>db.getAllSync(s,...p),run:(s,...p)=>db.runSync(s,...p),inTransaction:()=>db.isInTransactionSync()});
 function prepare(sourceMode){
  check(phase==='new','settings bootstrap already attempted');
  check(sourceMode==='snapshot'||sourceMode==='absent','invalid settings source mode');
  phase='preparing';
  try{
   active();
   const absent=()=>{active();const p=directory+'/ExpoSQLiteStorage';noSidecars(p);return info(p).i.exists===false&&typeof assertSourceAbsent==='function'&&assertSourceAbsent()===true;};
   if(sourceMode==='absent')check(absent(),'legacy absence not established');
   const dir=info(directory,true);
   if(!dir.i.exists){active();dir.f.create({intermediates:false,idempotent:false,overwrite:false});check(info(directory,true).i.exists,'UI directory creation unconfirmed');}
   active();noSidecars(targetPath);const target=info(targetPath),fresh=!target.i.exists;
   if(fresh){active();target.f.create({overwrite:false,intermediates:false});const created=info(targetPath).i;check(created.exists&&created.size===0,'exclusive UI file creation unconfirmed');}
   else check(Number.isSafeInteger(target.i.size)&&target.i.size>=512,'existing UI database incomplete');
   active();noSidecars(targetPath);check(info(targetPath).i.exists,'UI database disappeared');
   opening=true;db=sqlite.openDatabaseSync(UI_SETTINGS_DB,{useNewConnection:true});opening=false;
   const p=port(),path=p.get('PRAGMA database_list');
   check(path?.name==='main'&&path.file===targetPath&&!p.inTransaction(),'unexpected native UI database');
   check(p.get('PRAGMA journal_mode')?.journal_mode==='delete','unsupported UI journal mode');
   p.exec('PRAGMA synchronous=EXTRA');check(p.get('PRAGMA synchronous')?.synchronous===3,'UI durability unavailable');active();
   if(fresh){
    check(p.get('PRAGMA application_id')?.application_id===0&&p.get('PRAGMA user_version')?.user_version===0&&p.get('SELECT count(*) AS n FROM sqlite_master')?.n===0,'new UI database is not blank');
    initializing=true;p.exec('BEGIN IMMEDIATE');p.exec('CREATE TABLE storage (key TEXT PRIMARY KEY NOT NULL, value TEXT); PRAGMA user_version=1;');active();p.exec('COMMIT');initializing=false;
   }
   importUiPreferences({directory,target:p,assertExclusive,assertSourceAbsent:absent,...(sourceMode==='snapshot'?{snapshotPorts:{fileFor,deserializeDatabaseSync:(...args)=>sqlite.deserializeDatabaseSync(...args)}}:{})});
   active();check(!p.inTransaction(),'UI import transaction unresolved');phase='ready';return true;
  }catch(error){
   phase='blocked';
   // Only undo our own schema initialization. Import owns its transaction cleanup.
   if(db&&!opening){try{if(initializing&&db.isInTransactionSync())db.execSync('ROLLBACK');if(!db.isInTransactionSync()){db.closeSync();db=null;}}catch(cleanup){throw new AggregateError([error,cleanup],'settings bootstrap cleanup unresolved');}}
   throw error;
  }
 }
 const ready=key=>{check(phase==='ready'&&db,'UI settings not ready');check(known(key),'unrecognized UI settings key');};
 function getItemSync(key){ready(key);try{const row=db.getFirstSync('SELECT value,typeof(value) AS kind FROM storage WHERE key COLLATE BINARY=?',key);if(row===null)return null;check(row?.kind==='text'&&valid(key,row.value),'invalid UI setting retained');return row.value;}catch(error){phase='blocked';throw error;}}
 function setItemSync(key,value){ready(key);check(valid(key,value),'invalid UI setting');try{const r=db.runSync('INSERT INTO storage (key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',key,value);check(r?.changes===1,'UI setting write unconfirmed');const row=db.getFirstSync('SELECT value,typeof(value) AS kind FROM storage WHERE key COLLATE BINARY=?',key);check(row?.kind==='text'&&row.value===value,'UI setting readback mismatch');}catch(error){phase='blocked';throw error;}}
 function close(){check(phase==='ready'&&db,'UI settings cannot close safely');phase='closing';try{check(!db.isInTransactionSync(),'UI settings transaction unresolved');db.closeSync();db=null;phase='closed';}catch(error){phase='blocked';throw error;}}
 return Object.freeze({state:()=>phase,prepare,getItemSync,setItemSync,close});
}
