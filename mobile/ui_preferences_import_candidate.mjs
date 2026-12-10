// Review candidate: UI-only migration, never opens or creates legacy storage.
// Caller supplies canonical, independently verified ports and continuous authority.
import {validatePrefs} from './player_preferences.mjs';
import {GUIDE_KEY} from './opening_guide.mjs';
export const UI_SETTINGS_DB='godseed-ui-preferences-v2.db';
export const UI_PREF_KEY='godseed-ui-preferences-v1';
export const UI_IMPORT_KEY='godseed-ui-preferences-import-v1';
const COMPLETE='complete-v1';
const check=(v,m)=>{if(!v)throw Error(m);};
const keys=[UI_PREF_KEY,GUIDE_KEY];
function valid(key,row){
 if(row?.kind!=='text'||typeof row.value!=='string')return false;
 if(key===GUIDE_KEY)return row.value==='dismissed';
 try{return validatePrefs(JSON.parse(row.value));}catch{return false;}
}
function read(db,key){return db.get('SELECT value,typeof(value) AS kind FROM storage WHERE key COLLATE BINARY=?',key)??null;}
function verifyDb(db,path,readOnly){
 const file=db.get('PRAGMA database_list');
 check(file?.name==='main'&&file.file===path,'unexpected settings database path');
 check(db.get('PRAGMA query_only')?.query_only===(readOnly?1:0),'unexpected settings access mode');
 check(db.get('PRAGMA user_version')?.user_version===1,'unsupported settings schema version');
 const cols=db.all('PRAGMA table_info(storage)');
 check(cols.length===2&&cols[0].name==='key'&&cols[0].type==='TEXT'&&cols[0].notnull===1&&cols[0].pk===1&&cols[1].name==='value'&&cols[1].type==='TEXT'&&cols[1].pk===0,'unsupported settings schema');
 check(db.get("SELECT count(*) AS n FROM sqlite_master WHERE type='trigger' AND tbl_name='storage'")?.n===0,'unexpected settings trigger');
}
export function importUiPreferences({directory,target,source=null,assertExclusive,assertSourceAbsent=null}){
 check(typeof directory==='string'&&directory.startsWith('/')&&directory.endsWith('/SQLite')&&!directory.includes('\\')&&!directory.includes('\0')&&!directory.split('/').some(s=>s==='.'||s==='..'),'invalid canonical settings directory');
 check(typeof assertExclusive==='function'&&target&&target!==source,'invalid settings import ports');
 const active=()=>{check(assertExclusive()===true,'settings import authority lost');if(source===null)check(typeof assertSourceAbsent==='function'&&assertSourceAbsent()===true,'legacy absence not established');};
 active();check(!target.inTransaction()&&(!source||!source.inTransaction()),'borrowed settings transaction');
 let sourceBegun=false,targetBegun=false;
 try{
  targetBegun=true;target.exec('BEGIN IMMEDIATE');
  verifyDb(target,directory+'/'+UI_SETTINGS_DB,false);active();
  const marker=read(target,UI_IMPORT_KEY);
  if(marker!==null){
   check(marker.kind==='text'&&marker.value===COMPLETE,'unknown settings import marker');
   active();target.exec('COMMIT');targetBegun=false;active();return 'already-complete';
  }
  if(source){sourceBegun=true;source.exec('BEGIN');verifyDb(source,directory+'/ExpoSQLiteStorage',true);}
  const insert=(key,value)=>{active();const r=target.run('INSERT INTO storage(key,value) VALUES(?,?) ON CONFLICT(key) DO NOTHING',key,value);check(r?.changes===1,'settings import insert unconfirmed');const actual=read(target,key);check(actual?.kind==='text'&&actual.value===value,'settings import readback mismatch');};
  for(const key of keys){
   active();const current=read(target,key);
   if(current!==null){check(valid(key,current),'invalid target setting retained');continue;}
   const previous=source?read(source,key):null;
   if(previous===null)continue;
   check(valid(key,previous),'invalid source setting retained');insert(key,previous.value);
  }
  insert(UI_IMPORT_KEY,COMPLETE);active();
  if(sourceBegun){source.exec('COMMIT');sourceBegun=false;}
  active();target.exec('COMMIT');targetBegun=false;
  active();return 'complete';
 }catch(error){
  const errors=[error];
  for(const [db,begun] of [[target,targetBegun],[source,sourceBegun]])if(begun){try{if(db.inTransaction())db.exec('ROLLBACK');}catch(e){errors.push(e);}}
  if(errors.length>1)throw new AggregateError(errors,'settings import cleanup unresolved');
  throw error;
 }
}
