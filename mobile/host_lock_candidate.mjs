// Exact lock identity/bootstrap from #290; extracted for fresh-only review admission.
const check=(v,m)=>{if(!v)throw Error(m);};
export const HOST_LOCK_FILENAME='godseed-host-lock.db';
const APP=0x47534c4b;
function file(db){const r=db.get('PRAGMA database_list');check(r?.name==='main'&&typeof r.file==='string'&&r.file.length>0,'host requires file-backed database');return r.file;}
function lockFile(db){check(file(db).split(/[\\/]/).at(-1)===HOST_LOCK_FILENAME,'wrong host lock file');}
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

export function acquireHostLockCandidate(db){
 prepareHostLockCandidate(db);
 db.exec('BEGIN IMMEDIATE');
 try{identity(db);}catch(e){if(db.inTransaction())db.exec('ROLLBACK');throw e;}
 let released=false;
 return Object.freeze({
  held:()=>!released&&db.inTransaction(),
  release(){check(!released&&db.inTransaction(),'host lock unavailable');db.exec('ROLLBACK');released=true;}
 });
}
