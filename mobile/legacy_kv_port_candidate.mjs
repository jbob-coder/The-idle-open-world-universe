import {assertInspectionSnapshot} from './readonly_snapshot_candidate.mjs';
// Review-only bridge to the existing Expo SQLiteStorage file. No schema writes.
// Caller must privately open the exact SDK default DB with useNewConnection:true
// and hold verified continuous legacy-writer exclusion. No lock acquisition here.
const check=(ok,m)=>{if(!ok)throw Error(m)};
function journalKey(worldMode,identity,expectedPath){
 check(['legacy','clock'].includes(worldMode)&&identity?.name===(worldMode==='legacy'?'godseed-b2-preview-v1.db':'godseed-b2-clock-preview-v1.db')&&identity?.seed===(worldMode==='legacy'?'M1A-FIXTURE-v1':'M1A-FIXTURE-clock-v1')&&identity?.appId===(worldMode==='legacy'?0x47535031:0x47535032),'invalid journal identity');
 check(typeof expectedPath==='string'&&expectedPath.split('/').at(-1)==='ExpoSQLiteStorage','invalid admission');
 return worldMode==='legacy'?'godseed-b2-legacy-pending-v1':`godseed-pending:${identity.name}:${identity.seed}`;
}
function validateSchema(get,all){check(get('PRAGMA user_version')?.user_version===1,'unsupported KV version');const cols=all('PRAGMA table_info(storage)');check(cols.length===2&&cols[0].name==='key'&&cols[0].type==='TEXT'&&cols[0].notnull===1&&cols[0].pk===1&&cols[1].name==='value'&&cols[1].type==='TEXT'&&cols[1].pk===0,'unsupported KV schema');check(get("SELECT count(*) AS n FROM sqlite_master WHERE type='trigger' AND tbl_name='storage'")?.n===0,'unexpected KV trigger');}
const rawValid=raw=>typeof raw==='string'&&raw.length>0&&raw.length<=262144;
function rawValue(row){if(row===null)return null;check(row?.kind==='text'&&rawValid(row.value),'invalid stored journal bytes');return row.value;}
export function readLegacyKvSnapshot(db,{worldMode,identity,expectedPath}){
 const key=journalKey(worldMode,identity,expectedPath);assertInspectionSnapshot(db,expectedPath);check(!db.inTransaction(),'KV snapshot busy');validateSchema(db.get,db.all);const row=db.get('SELECT value, typeof(value) AS kind FROM storage WHERE key COLLATE BINARY=?',key);assertInspectionSnapshot(db,expectedPath);return rawValue(row);
}
export function legacyKvPort(db,{worldMode,identity,expectedPath,assertExclusive}) {
 check(typeof assertExclusive==='function','invalid admission');const key=journalKey(worldMode,identity,expectedPath);
 let lost=false;
 function active(){if(!lost){try{lost=assertExclusive()!==true}catch{lost=true}}check(!lost,'legacy writer exclusion unavailable');}
 function ready(){active();check(!db.isInTransactionSync(),'KV connection already in transaction');check(db.getFirstSync('PRAGMA database_list')?.file===expectedPath,'wrong KV file');validateSchema((s,...p)=>db.getFirstSync(s,...p),(s,...p)=>db.getAllSync(s,...p));active();}
 function observe(fn){try{return fn()}catch(e){try{active()}catch{}throw e;}}
 function readRaw(){return observe(()=>{ready();const row=db.getFirstSync('SELECT value, typeof(value) AS kind FROM storage WHERE key COLLATE BINARY=?',key);active();return rawValue(row);});}
 function compareAndClear(raw){return observe(()=>{check(rawValid(raw),'invalid original journal bytes');ready();const result=db.runSync("DELETE FROM storage WHERE key COLLATE BINARY=? AND typeof(value)='text' AND value COLLATE BINARY=?",key,raw);active();check(result?.changes===0||result?.changes===1,'invalid KV deletion acknowledgement');return result.changes===1;});}
 return Object.freeze({readRaw,compareAndClear});
}
