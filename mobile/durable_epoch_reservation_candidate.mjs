// Review only. For the canonical, privately owned host lock database.
// Registry installation is opt-in for a never-created Clock world only.
// Production authorization remains the responsibility of the reviewed platform caller.
export const EPOCH_RESERVATION_SCHEMA=`CREATE TABLE clock_epoch_reservation(singleton INTEGER PRIMARY KEY CHECK(singleton=1),epoch TEXT NOT NULL UNIQUE CHECK(length(epoch)=34)) STRICT`;
const ok=(v,m)=>{if(!v)throw Error(m);};
const valid=e=>typeof e==='string'&&/^E-[a-f0-9]{32}$/.test(e);
function lockIdentity(db){
 const r=db.get('PRAGMA database_list');
 ok(r?.name==='main'&&typeof r.file==='string'&&r.file.split('/').at(-1)==='godseed-host-lock.db','wrong lock file');
 ok(db.get('PRAGMA application_id')?.application_id===0x47534c4b&&db.get('PRAGMA user_version')?.user_version===1&&db.get('PRAGMA journal_mode')?.journal_mode==='delete'&&db.get('PRAGMA synchronous')?.synchronous>=2,'invalid lock identity or durability');
 const marker=db.get('SELECT singleton,scope FROM host_lock WHERE singleton=1');
 ok(marker?.singleton===1&&marker.scope==='godseed-preview-host-v1','invalid lock marker');
}
function registrySchema(db){
 const schema=db.get("SELECT type,sql FROM sqlite_master WHERE name='clock_epoch_reservation'");
 if(schema==null)return false;
 ok(schema.type==='table'&&schema.sql===EPOCH_RESERVATION_SCHEMA,'invalid epoch registry schema');return true;
}
function identity(db){lockIdentity(db);ok(registrySchema(db),'reviewed epoch schema not installed');}
function row(db){const r=db.get('SELECT singleton,epoch FROM clock_epoch_reservation');if(r===undefined||r===null)return null;ok(r.singleton===1&&valid(r.epoch),'invalid reserved epoch');return r.epoch;}
// Only for a never-created Clock target. Call before opening its world file.
// If BEGIN/COMMIT outcome is uncertain, retain the connection and do not retry.
export function reserveFreshClockEpoch(db,{assertRetired,targetAbsent,makeEpoch,installRegistry=false}){
 const active=()=>ok(typeof assertRetired==='function'&&assertRetired()===true,'retirement authority unavailable');
 const absent=()=>ok(typeof targetAbsent==='function'&&targetAbsent()===true,'target or sidecars already exist');
 active();ok(!db.inTransaction(),'caller transaction preserved');
 ok(typeof installRegistry==='boolean','invalid registry installation policy');
 lockIdentity(db);ok(registrySchema(db)||installRegistry,'reviewed epoch schema not installed');absent();
 const epoch=makeEpoch();ok(valid(epoch),'invalid fresh epoch');
 let begun=false,commitAttempted=false;
 try{
  begun=true;db.exec('BEGIN IMMEDIATE');active();lockIdentity(db);absent();
 // Commit the exact additive schema and first reservation together, never
 // install separately or replace an existing table.
 if(!registrySchema(db)){ok(installRegistry,'reviewed epoch schema not installed');db.exec(EPOCH_RESERVATION_SCHEMA);}
 active();identity(db);absent();ok(row(db)===null,'existing reservation preserved');
  db.run('INSERT INTO clock_epoch_reservation VALUES(1,?)',epoch);ok(row(db)===epoch,'reservation readback mismatch');
  active();absent();active();commitAttempted=true;db.exec('COMMIT');
  ok(!db.inTransaction(),'reservation commit unconfirmed');active();return Object.freeze({epoch});
 }catch(cause){
  // An uncertain BEGIN, authority loss or COMMIT is never proof of safe disposal.
  if(begun){try{active();if(!commitAttempted&&db.inTransaction()){db.exec('ROLLBACK');ok(!db.inTransaction(),'rollback unconfirmed');}active();}catch{const e=new Error('epoch reservation unresolved',{cause});e.code='EPOCH_RESERVATION_UNRESOLVED';throw e;}}
  if(commitAttempted){const e=new Error('epoch reservation unresolved',{cause});e.code='EPOCH_RESERVATION_UNRESOLVED';throw e;}
  throw cause;
 }
}
// Caller already holds the existing canonical exclusive lock. Never infer an
// epoch from a world record. Missing row is not authorization for fresh or E1.
export function readReservedClockEpoch(db,{assertExclusive,expectedReservation=null}){
 const active=()=>ok(typeof assertExclusive==='function'&&assertExclusive()===true&&db.inTransaction(),'exclusive lock required');
 active();identity(db);const epoch=row(db);ok(epoch!==null,'no durable fresh reservation');
 if(expectedReservation!==null)ok(valid(expectedReservation.epoch)&&expectedReservation.epoch===epoch,'reservation changed');
 active();return epoch;
}

// Existing-world admission only; no allocation, schema creation or repair here.
// Historical E1 is a compatibility candidate, not proof: the existing gateway
// must audit the complete durable checkpoint with the historical fixture.
export function resolveClockAdmissionEpoch(db,{assertExclusive,allowHistoricalClock=false,expectedEpoch,expectedReservation=null}){
 const active=()=>ok(typeof assertExclusive==='function'&&assertExclusive()===true&&db.inTransaction(),'exclusive lock required');
 active();lockIdentity(db);
 const epoch=registrySchema(db)?row(db):null;
 if(epoch===null){
  ok(allowHistoricalClock===true&&expectedReservation===null&&(expectedEpoch===undefined||expectedEpoch==='E1'),'historical Clock admission not established');
  active();return 'E1';
 }
 ok(expectedEpoch===undefined||expectedEpoch===epoch,'caller epoch disagrees with durable reservation');
 if(expectedReservation!==null)ok(valid(expectedReservation.epoch)&&expectedReservation.epoch===epoch,'reservation changed');
 active();return epoch;
}
