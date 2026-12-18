// Review-only Expo platform binding. Owns private connections; does not acquire
// host leases, initialize a world, or prove legacy retirement. Fresh file
// creation is opt-in and uses a trusted, non-overwriting native port.
const LOCK='godseed-host-lock.db';
const check=(v,m)=>{if(!v)throw Error(m);};
const validPath=p=>typeof p==='string'&&p.startsWith('/')&&!p.includes('\0')&&!p.includes('\\')&&!p.split('/').some(s=>s==='.'||s==='..');
export function createNativeHostConnections({sqlite,documentUri,exists,identityFor,assertLegacyRetired,createExclusive=null}){
 check(sqlite&&typeof sqlite.openDatabaseSync==='function'&&typeof exists==='function'&&typeof identityFor==='function'&&typeof assertLegacyRetired==='function','invalid platform ports');
 const sd=sqlite.defaultDatabaseDirectory;
 check(validPath(sd)&&sd.replace(/\/+$/,'').endsWith('/SQLite'),'invalid SDK database directory');
 const dir=sd.replace(/\/+$/,'').slice(0,-'/SQLite'.length);
 check(typeof documentUri==='string'&&documentUri.startsWith('file:///'),'invalid document URI');
 const doc=decodeURIComponent(documentUri.slice('file://'.length)).replace(/\/+$/,'');
 check(validPath(doc)&&doc===dir,'document directory does not match SDK canonical files directory');
 let phase='new',lost=false,world=null,lock=null,uncertainOpen=false,lockPort=null;
 function authority(){if(!lost){try{lost=assertLegacyRetired()!==true;}catch{lost=true;}}check(!lost,'legacy retirement not established');}
 function present(path){const value=exists(path);check(typeof value==='boolean','invalid file probe');return value;}
 function existing(path){if(present(path))return true;check(!['-journal','-wal','-shm'].some(s=>present(path+s)),'orphan database sidecar');return false;}
 function openPrivate(name,assign){
  authority();uncertainOpen=true;
  const db=sqlite.openDatabaseSync(name,{useNewConnection:true},documentUri);
  assign(db);uncertainOpen=false;
  check(db&&['execSync','getFirstSync','runSync','isInTransactionSync','closeSync'].every(k=>typeof db[k]==='function'),'invalid SQLite handle');
  check(!db.isInTransactionSync(),'new connection unexpectedly in transaction');
  const path=db.getFirstSync('PRAGMA database_list');
  check(path?.name==='main'&&path.file===dir+'/'+name,'native database path mismatch');
  authority();check(db.getFirstSync('PRAGMA journal_mode')?.journal_mode==='delete','unsupported private journal mode');
  db.execSync('PRAGMA synchronous=EXTRA');
  check(db.getFirstSync('PRAGMA synchronous')?.synchronous===3,'private durability not established');
  authority();return db;
 }
 function dispose(){
  phase='closing';
  try{
   // Check both before closing either. Never roll back a borrowed transaction.
   const handles=[...new Set([world,lock].filter(db=>db!==null))];
   for(const db of handles)check(!db.isInTransactionSync(),'unresolved private transaction');
   for(const db of handles){db.closeSync();if(world===db)world=null;if(lock===db)lock=null;}
   phase=uncertainOpen?'quarantined':'closed';
  }catch(e){phase='quarantined';throw e;}
 }
 function port(db){
  const use=fn=>{check(db===world||db===lock,'retired native port');check(phase==='open'||((phase==='fresh-lock'||phase==='fresh-creating'||phase==='existing-lock')&&db===lock),'private connection unavailable');authority();try{const result=fn();authority();return result;}catch(e){try{authority();}catch{}throw e;}};
  return Object.freeze({exec:s=>use(()=>db.execSync(s)),get:(s,...p)=>use(()=>db.getFirstSync(s,...p)),run:(s,...p)=>use(()=>db.runSync(s,...p)),inTransaction:()=>use(()=>db.isInTransactionSync())});
 }
 function freshTarget(){
  const id=identityFor('clock');check(id?.name==='godseed-b2-clock-preview-v1.db','unexpected fresh world identity');
  return dir+'/'+id.name;
 }
 function absent(path){return ['', '-journal','-wal','-shm'].every(s=>!present(path+s));}
 return Object.freeze({state:()=>phase,
  openFreshLock(){
   check(phase==='new'&&typeof createExclusive==='function','fresh connection capability unavailable');phase='opening';
   try{
    authority();check(absent(freshTarget()),'fresh target or sidecar exists');existing(dir+'/'+LOCK);
    openPrivate(LOCK,db=>{lock=db;});authority();phase='fresh-lock';lockPort=port(lock);
    return Object.freeze({lockDb:lockPort});
   }catch(e){phase='quarantined';throw e;}
  },
  createFreshClock({expectedEpoch,verifyReservation}){
   check(phase==='fresh-lock'&&typeof verifyReservation==='function'&&typeof expectedEpoch==='string'&&/^E-[a-f0-9]{32}$/.test(expectedEpoch),'invalid fresh connection request');phase='fresh-creating';
   const held=()=>{authority();check(lock&&lock.isInTransactionSync(),'fresh exclusive lock unavailable');check(verifyReservation()===true,'fresh reservation not verified');authority();check(lock.isInTransactionSync(),'fresh exclusive lock lost');};
   try{
    const path=freshTarget();held();check(absent(path),'fresh target or sidecar exists');held();
    // From this call onward, failure is ambiguous. Never delete, retry or dispose.
    check(createExclusive(path)===true,'exclusive file creation unconfirmed');held();
    check(present(path)&&['-journal','-wal','-shm'].every(s=>!present(path+s)),'fresh file or sidecars unverified');
    openPrivate(identityFor('clock').name,db=>{world=db;});held();
    check(world!==lock&&world.getFirstSync('PRAGMA application_id')?.application_id===0&&world.getFirstSync('PRAGMA user_version')?.user_version===0&&world.getFirstSync('SELECT count(*) AS n FROM sqlite_master')?.n===0,'fresh database not blank');
    held();phase='open';return Object.freeze({db:port(world),lockDb:lockPort});
   }catch(e){phase='quarantined';throw e;}
  },
  open(worldMode,acquireExistingLock){
   check(phase==='new','connection binding already used');phase='opening';
   try{
    authority();check(['legacy','clock'].includes(worldMode),'unknown world mode');
    const id=identityFor(worldMode),expected=worldMode==='clock'?'godseed-b2-clock-preview-v1.db':'godseed-b2-preview-v1.db';
    check(id?.name===expected,'unexpected world identity');
    check(existing(dir+'/'+expected),'existing world missing');
    check(typeof acquireExistingLock==='function','existing lock acquisition unavailable');
    check(existing(dir+'/'+LOCK),'existing host lock missing');
    check(['-journal','-wal','-shm'].every(s=>!present(dir+'/'+LOCK+s)),'host lock sidecar present');
    openPrivate(LOCK,db=>{lock=db;});phase='existing-lock';lockPort=port(lock);
    check(acquireExistingLock(lockPort)===true&&lock.isInTransactionSync(),'existing lock not held');
    authority();check(existing(dir+'/'+expected),'existing world disappeared');
    openPrivate(expected,db=>{world=db;});
    check(lock.isInTransactionSync(),'existing lock lost');
    check(world.getFirstSync('PRAGMA application_id')?.application_id===id.appId,'foreign world database');
    check(world!==lock,'world and lock share connection');authority();phase='open';
    return Object.freeze({db:port(world),lockDb:lockPort});
   }catch(e){
    // A confirmed pre-acquisition refusal can dispose only its own idle lock.
    // Any uncertain open, authority loss or held transaction retains evidence.
    if(lost||uncertainOpen||world!==null){phase='quarantined';throw e;}
    try{if(lock&&lock.isInTransactionSync()){phase='quarantined';throw e;}dispose();}catch(cleanup){phase='quarantined';if(cleanup===e)throw e;throw new AggregateError([e,cleanup],'connection admission cleanup failed');}throw e;
   }
  },
  // Called only by the private prepared-host lifecycle before lock release.
  closeWorldWhileLocked(){check(phase==='open'&&world&&lock,'world closure unavailable');
   try{authority();check(lock.isInTransactionSync()&&!world.isInTransactionSync(),'unresolved world transaction or lost lock');world.closeSync();world=null;authority();check(lock.isInTransactionSync(),'lock lost during world closure');}
   catch(e){phase='quarantined';throw e;}
  },
  // The world must already be physically closed under the lock.
  closeAfterHost(hostClosed){check(phase==='open'&&hostClosed===true&&world===null,'confirmed world closure required');try{authority();}catch(e){phase='quarantined';throw e;}dispose();}
 });
}
