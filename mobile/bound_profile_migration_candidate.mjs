// Review-only entry point. The supplied SQLite connection is the ONLY world
// connection used for legacy recovery and subsequent profile migration.
// The external legacy KV port and actual old-host exclusion remain host duties.
import {openPreviewStore} from './preview_store.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
import {migratePreviewProfileCandidate} from './atomic_profile_migration_candidate.mjs';
export async function migrateBoundPreviewProfileCandidate(db,opts){
 if(!opts||Object.hasOwn(opts,'store')||Object.hasOwn(opts,'gateway'))throw Error('external store or gateway not admitted');
 const {worldMode,digest,fixture,routeCatalog,journal,assertExclusive,retryUncommitted=false}=opts;
 const exclusive=()=>{if(typeof assertExclusive!=='function'||assertExclusive()!==true)throw Error('legacy host exclusivity unavailable');};
 exclusive();
 // Borrow the caller's connection; closing the store must not close the DB.
 // All reads and CAS use this same connection, never a matching byte snapshot.
 const borrowed={exec:s=>db.exec(s),get:(s,...p)=>db.get(s,...p),run:(s,...p)=>db.run(s,...p),inTransaction:()=>db.inTransaction(),close:()=>{}};
 const old=openPreviewStore(borrowed,{mode:'open',worldMode,digest});
 try{
  const store=Object.freeze({
   read:()=>{exclusive();return old.read();},
   compareAndSwap:(expected,next)=>{exclusive();return old.compareAndSwap(expected,next);}
  });
  const gateway=createM1aDemoGateway({store,fixture,routeCatalog,...worldMode==='clock'?{npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED}:{}});
  return await migratePreviewProfileCandidate(db,{worldMode,digest,fixture,routeCatalog,journal,assertExclusive,retryUncommitted,store,gateway});
 }finally{old.close();}
}
