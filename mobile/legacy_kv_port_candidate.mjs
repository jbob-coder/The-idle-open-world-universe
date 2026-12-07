// Review-only bridge to the existing Expo SQLiteStorage file. No schema writes.
// Caller must privately open the exact SDK default DB with useNewConnection:true
// and hold verified continuous legacy-writer exclusion. No lock acquisition here.
export function legacyKvPort(db,{worldMode,identity,expectedPath,assertExclusive}) {
 const check=(ok,m)=>{if(!ok)throw Error(m)};
 check(['legacy','clock'].includes(worldMode)&&identity?.name===(worldMode==='legacy'?'godseed-b2-preview-v1.db':'godseed-b2-clock-preview-v1.db')&&identity?.seed===(worldMode==='legacy'?'M1A-FIXTURE-v1':'M1A-FIXTURE-clock-v1')&&identity?.appId===(worldMode==='legacy'?0x47535031:0x47535032),'invalid journal identity');
 check(typeof expectedPath==='string'&&expectedPath.split('/').at(-1)==='ExpoSQLiteStorage'&&typeof assertExclusive==='function','invalid admission');
 const key=worldMode==='legacy'?'godseed-b2-legacy-pending-v1':`godseed-pending:${identity.name}:${identity.seed}`;
 let lost=false;
 function active(){if(!lost){try{lost=assertExclusive()!==true}catch{lost=true}}check(!lost,'legacy writer exclusion unavailable');}
 function ready(){active();check(!db.isInTransactionSync(),'KV connection already in transaction');check(db.getFirstSync('PRAGMA database_list')?.file===expectedPath,'wrong KV file');check(db.getFirstSync('PRAGMA user_version')?.user_version===1,'unsupported KV version');const cols=db.getAllSync('PRAGMA table_info(storage)');check(cols.length===2&&cols[0].name==='key'&&cols[0].type==='TEXT'&&cols[0].notnull===1&&cols[0].pk===1&&cols[1].name==='value'&&cols[1].type==='TEXT'&&cols[1].pk===0,'unsupported KV schema');check(db.getFirstSync("SELECT count(*) AS n FROM sqlite_master WHERE type='trigger' AND tbl_name='storage'")?.n===0,'unexpected KV trigger');active();}
 function rawValid(raw){return typeof raw==='string'&&raw.length>0&&raw.length<=262144;}
 function observe(fn){try{return fn()}catch(e){try{active()}catch{}throw e;}}
 function readRaw(){return observe(()=>{ready();const row=db.getFirstSync('SELECT value, typeof(value) AS kind FROM storage WHERE key COLLATE BINARY=?',key);active();if(row===null)return null;check(row?.kind==='text'&&rawValid(row.value),'invalid stored journal bytes');return row.value;});}
 function compareAndClear(raw){return observe(()=>{check(rawValid(raw),'invalid original journal bytes');ready();const result=db.runSync("DELETE FROM storage WHERE key COLLATE BINARY=? AND typeof(value)='text' AND value COLLATE BINARY=?",key,raw);active();check(result?.changes===0||result?.changes===1,'invalid KV deletion acknowledgement');return result.changes===1;});}
 return Object.freeze({readRaw,compareAndClear});
}
