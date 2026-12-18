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
// Expo SDK 54 does not expose a native read-only SQLite open. For a stable
// rollback-mode file, use a bounded in-memory copy, never open the original.
// Actual path/retirement/exclusion must still be proven by the native caller.
const SNAPSHOT_MAX=4*1024*1024;
function legacySnapshot(directory,ports,active){
 check(typeof ports?.fileFor==='function'&&typeof ports?.deserializeDatabaseSync==='function','invalid snapshot ports');
 const path=directory+'/ExpoSQLiteStorage';
 const info=p=>{active();const file=ports.fileFor(p),i=file.info();check(typeof i?.exists==='boolean'&&typeof i.uri==='string'&&i.uri.startsWith('file:///')&&decodeURIComponent(i.uri.slice(7))===p,'unverified snapshot file identity');active();return {file,i};};
 const stableFiles=()=>{for(const suffix of ['-journal','-wal','-shm'])check(info(path+suffix).i.exists===false,'legacy snapshot sidecar present');};
 const take=()=>{stableFiles();const {file,i}=info(path);check(i.exists&&Number.isSafeInteger(i.size)&&i.size>=512&&i.size<=SNAPSHOT_MAX,'legacy snapshot missing or size unsupported');const bytes=file.bytesSync();check(bytes instanceof Uint8Array&&bytes.length===i.size,'legacy snapshot read incomplete');active();const after=info(path).i;check(after.exists&&after.size===bytes.length,'legacy snapshot size changed');stableFiles();return Uint8Array.from(bytes);};
 const bytes=take(),head=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 check(Array.from(bytes.subarray(0,16)).every((v,i)=>v==='SQLite format 3\0'.charCodeAt(i)),'invalid legacy SQLite header');
 const encoded=head.getUint16(16),page=encoded===1?65536:encoded;
 check(page>=512&&page<=65536&&(page&(page-1))===0&&bytes.length%page===0&&bytes[18]===1&&bytes[19]===1,'unsupported legacy snapshot format');
 check(head.getUint32(24)===head.getUint32(92)&&head.getUint32(28)===bytes.length/page,'unverified legacy snapshot page count');
 const verifyStable=()=>{const current=take();check(current.length===bytes.length&&current.every((v,i)=>v===bytes[i]),'legacy snapshot changed');active();};
 let db=null;const rows=new Map();
 try{
  db=ports.deserializeDatabaseSync(bytes,{useNewConnection:true});
  db.execSync('PRAGMA query_only=ON; PRAGMA trusted_schema=OFF');
  const port={get:(s,...p)=>db.getFirstSync(s,...p),all:(s,...p)=>db.getAllSync(s,...p)};
  verifyDb(port,'',true);check(port.get('PRAGMA trusted_schema')?.trusted_schema===0,'snapshot schema trust not disabled');
  check(port.get('PRAGMA quick_check(1)')?.quick_check==='ok','legacy snapshot integrity check failed');
  for(const key of keys)rows.set(key,read(port,key));
  active();
 }finally{if(db)db.closeSync();}
 verifyStable();
 return {read:key=>rows.get(key)??null,verifyStable};
}
export function importUiPreferences({directory,target,source=null,snapshotPorts=null,assertExclusive,assertSourceAbsent=null}){
 check(typeof directory==='string'&&directory.startsWith('/')&&directory.endsWith('/SQLite')&&!directory.includes('\\')&&!directory.includes('\0')&&!directory.split('/').some(s=>s==='.'||s==='..'),'invalid canonical settings directory');
 check(typeof assertExclusive==='function'&&target&&target!==source&&!(source&&snapshotPorts),'invalid settings import ports');
 const active=()=>{check(assertExclusive()===true,'settings import authority lost');if(source===null&&snapshotPorts===null)check(typeof assertSourceAbsent==='function'&&assertSourceAbsent()===true,'legacy absence not established');};
 active();check(!target.inTransaction()&&(!source||!source.inTransaction()),'borrowed settings transaction');
 let sourceBegun=false,targetBegun=false;
 try{
  targetBegun=true;target.exec('BEGIN IMMEDIATE');
  verifyDb(target,directory+'/'+UI_SETTINGS_DB,false);active();
  const marker=read(target,UI_IMPORT_KEY);
  if(marker!==null){
   check(marker.kind==='text'&&marker.value===COMPLETE,'unknown settings import marker');
   for(const key of keys){active();const current=read(target,key);if(current!==null)check(valid(key,current),'invalid target setting retained');}
   active();target.exec('COMMIT');targetBegun=false;active();return 'already-complete';
  }
  const snapshot=snapshotPorts===null?null:legacySnapshot(directory,snapshotPorts,active);
  if(source){sourceBegun=true;source.exec('BEGIN');verifyDb(source,directory+'/ExpoSQLiteStorage',true);}
  const insert=(key,value)=>{active();const r=target.run('INSERT INTO storage(key,value) VALUES(?,?) ON CONFLICT(key) DO NOTHING',key,value);check(r?.changes===1,'settings import insert unconfirmed');const actual=read(target,key);check(actual?.kind==='text'&&actual.value===value,'settings import readback mismatch');};
  for(const key of keys){
   active();const current=read(target,key);
   if(current!==null){check(valid(key,current),'invalid target setting retained');continue;}
   const previous=source?read(source,key):snapshot?snapshot.read(key):null;
   if(previous===null)continue;
   check(valid(key,previous),'invalid source setting retained');insert(key,previous.value);
  }
  insert(UI_IMPORT_KEY,COMPLETE);active();
  if(sourceBegun){source.exec('COMMIT');sourceBegun=false;}
  if(snapshot)snapshot.verifyStable();
  active();target.exec('COMMIT');targetBegun=false;
  active();return 'complete';
 }catch(error){
  const errors=[error];
  for(const [db,begun] of [[target,targetBegun],[source,sourceBegun]])if(begun){try{if(db.inTransaction())db.exec('ROLLBACK');}catch(e){errors.push(e);}}
  if(errors.length>1)throw new AggregateError(errors,'settings import cleanup unresolved');
  throw error;
 }
}
