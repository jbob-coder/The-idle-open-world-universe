// Review-only native menu bootstrap. Only the dedicated host lock may be opened
// on disk. Existing world/KV SQLite files are inspected through authenticated memory copies.
import {nativeInspectionFileInfo,openInspectionSnapshot} from './readonly_snapshot_candidate.mjs';
import {inspectTrustedV4MenuSlot} from './migrated_v4_slot_inspection_candidate.mjs';
import {readLegacyKvSnapshot} from './legacy_kv_port_candidate.mjs';
import {resolveClockAdmissionEpoch} from './durable_epoch_reservation_candidate.mjs';
const check=(v,m)=>{if(!v)throw Error(m);};
const suffixes=['-journal','-wal','-shm'],LOCK='godseed-host-lock.db';
const unavailable=()=>({legacy:{state:'unavailable',profile:null},clock:{state:'unavailable',profile:null}});
export function createNativeMenuInspection({sqlite,documentUri,fileFor,identityFor,assertLegacyRetired,prepareHostLock,digest,fixture,freshFixture,routeCatalog,allowHistoricalClock=false,platformState,preparePreferences=null,featureReview=null}){
 let busy=false,quarantined=false,retainedLock=null,retainedSnapshots=[],diagnostic=null;
 const authority=()=>{if(!quarantined){try{quarantined=assertLegacyRetired()!==true;}catch{quarantined=true;}}check(!quarantined,'menu retirement authority unavailable');return true;};
 const usable=()=>{check(!busy&&!quarantined,'menu inspection unresolved');};
 return Object.freeze({state:()=>quarantined?'quarantined':busy?'inspecting':'idle',assertUsable:usable,
  diagnostic:()=>diagnostic,
  inspectAll(){
   if(busy||quarantined||platformState()!=='idle')return unavailable();
   busy=true;diagnostic=null;let stage='scope',cleanupStage='snapshot-close',primary=null,cleanup=null;let result=unavailable(),opening=false,preparing=false,beginAttempted=false,cleanupUncertain=false;
   try{
    authority();stage='document-path';check(typeof documentUri==='string'&&documentUri.startsWith('file:///'),'invalid menu document URI');
    const dir=decodeURIComponent(documentUri.slice(7)).replace(/[/]+$/,'');
    stage='database-directory';check(sqlite.defaultDatabaseDirectory?.replace(/[/]+$/,'')===dir+'/SQLite','wrong menu SDK directory');
    const legacy=dir+'/'+identityFor('legacy').name,clock=dir+'/'+identityFor('clock').name,kv=dir+'/SQLite/ExpoSQLiteStorage',lockPath=dir+'/'+LOCK;
    const paths=[legacy,clock,kv];
    const exists=p=>{authority();const value=nativeInspectionFileInfo(fileFor,p).info.exists;authority();return value;};
    const noSidecars=p=>{for(const s of suffixes)check(!exists(p+s),'menu source sidecar present');};
    stage='source-presence';const presence=new Map(paths.map(p=>{noSidecars(p);return [p,exists(p)];}));
    noSidecars(lockPath);const lockExists=exists(lockPath);
    // Missing lock plus an existing world is unresolved historical evidence.
    check(lockExists||!presence.get(legacy)&&!presence.get(clock),'missing historical host lock');
    authority();noSidecars(lockPath);check(exists(lockPath)===lockExists,'menu lock presence changed');
    stage='lock-open';opening=true;retainedLock=sqlite.openDatabaseSync(LOCK,{useNewConnection:true},documentUri);opening=false;
    const raw=retainedLock;
    check(raw&&['execSync','getFirstSync','isInTransactionSync','closeSync'].every(k=>typeof raw[k]==='function')&&!raw.isInTransactionSync(),'unverified menu lock connection');
    stage='lock-file-identity';const lockFile=raw.getFirstSync('PRAGMA database_list');check(lockFile?.name==='main'&&lockFile.file===lockPath,'foreign menu lock file');
    stage='lock-journal-mode';check(raw.getFirstSync('PRAGMA journal_mode')?.journal_mode==='delete','unsupported menu lock journal mode');
    stage='lock-configure';raw.execSync('PRAGMA busy_timeout=0; PRAGMA synchronous=EXTRA');
    const lockDb={exec:s=>raw.execSync(s),get:(s,...p)=>raw.getFirstSync(s,...p),inTransaction:()=>raw.isInTransactionSync()};
    stage='lock-bootstrap';if(!lockExists){preparing=true;prepareHostLock(lockDb);preparing=false;check(!raw.isInTransactionSync(),'menu lock bootstrap unresolved');}
    stage='lock-acquire';authority();beginAttempted=true;raw.execSync('BEGIN IMMEDIATE');
    const exclusive=()=>authority()&&raw.isInTransactionSync();check(exclusive(),'menu lock unavailable');
    // Authenticate the existing dedicated lock and registry before reading any source bytes.
    stage='lock-registry';resolveClockAdmissionEpoch(lockDb,{assertExclusive:exclusive,allowHistoricalClock:true});
    const openSnapshot=(p,maxBytes)=>{const snap=openInspectionSnapshot({path:p,fileFor,deserializeDatabaseSync:(...args)=>sqlite.deserializeDatabaseSync(...args),assertExclusive:exclusive,maxBytes});retainedSnapshots.push(snap);return snap;};
    stage='snapshot-open';const snapshots=new Map(paths.filter(p=>presence.get(p)).map(p=>[p,openSnapshot(p,p===kv?4*1024*1024:16*1024*1024)]));
    const readLegacyRaw=mode=>{const snap=snapshots.get(kv);check(snap,'missing SDK KV must not be opened');return readLegacyKvSnapshot(snap.db,{worldMode:mode,identity:identityFor(mode),expectedPath:kv});};
    stage='slot-inspection';const all=Object.fromEntries(['legacy','clock'].map(mode=>{const p=mode==='legacy'?legacy:clock;return [mode,inspectTrustedV4MenuSlot({lockDb,db:snapshots.get(p)?.db??null,worldMode:mode,exists,readLegacyRaw,assertExclusive:exclusive,digest,fixture,freshFixture,routeCatalog,allowHistoricalClock,legacyKvPath:kv,worldSnapshot:true,featureReview})];}));
    stage='source-stability';for(const snap of retainedSnapshots)snap.verifyStable();
    for(const p of paths){noSidecars(p);check(exists(p)===presence.get(p),'menu source presence changed');}
    check(exclusive(),'menu lock lost');
    stage='settings-bootstrap';// Optional startup UI-only import, still under the exact inspected lock.
    // The trusted caller handles preferences failures separately from world eligibility.
    if(typeof preparePreferences==='function'&&Object.values(all).every(s=>s.state==='absent'||s.state==='ready'&&s.recovery===false)){
     const sourceMode=presence.get(kv)?'snapshot':'absent';
     const assertSourceAbsent=()=>{check(exclusive(),'menu lock lost');for(const p of paths){noSidecars(p);check(exists(p)===presence.get(p),'menu source changed');}return !presence.get(kv);};
     preparePreferences({sourceMode,assertExclusive:exclusive,assertSourceAbsent});
     for(const snap of retainedSnapshots)snap.verifyStable();
     for(const p of paths){noSidecars(p);check(exists(p)===presence.get(p),'menu source changed during UI import');}
    }
    stage='final-authority';check(exclusive(),'menu lock lost');result=all;
   }catch(error){primary=stage;if(opening||preparing||error?.code==='SNAPSHOT_CLEANUP_UNRESOLVED')cleanupUncertain=true;result=unavailable();}
   finally{
    // Memory copies own no persistent transaction. Never release the real lock
    // after loss of authority or an unconfirmed open/close/bootstrap.
    for(const snap of [...retainedSnapshots].reverse()){try{snap.close();retainedSnapshots=retainedSnapshots.filter(x=>x!==snap);}catch{cleanupUncertain=true;cleanup='snapshot-close';}}
    try{
     cleanupStage='retained-resource';if(cleanupUncertain)throw Error('menu cleanup unresolved');
     cleanupStage='cleanup-authority';authority();
     if(retainedLock){if(retainedLock.isInTransactionSync()){check(beginAttempted,'borrowed lock transaction');cleanupStage='lock-release';retainedLock.execSync('ROLLBACK');check(!retainedLock.isInTransactionSync(),'menu lock release unresolved');}cleanupStage='lock-close';retainedLock.closeSync();retainedLock=null;}
     authority();
    }catch{cleanup=cleanup??cleanupStage;quarantined=true;result=unavailable();}
    diagnostic=Object.freeze({primary,cleanup,outcome:quarantined?'quarantined':Object.values(result).every(s=>s.state==='absent'||s.state==='ready')?'classified':'unavailable'});busy=false;
   }
   return result;
  }
 });
}
