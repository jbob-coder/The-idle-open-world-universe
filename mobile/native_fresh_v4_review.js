// Expo native port for the isolated fresh Clock review controller.
// Imported only by the separately packaged V4 Android review candidate. Not production adoption.
import {openDatabaseSync} from 'expo-sqlite';
import {File,Paths} from 'expo-file-system';
import {randomUUID} from 'expo-crypto';
import {sha256} from '@noble/hashes/sha256';
import {HOST_LOCK_FILENAME} from './host_lock_candidate.mjs';
import {FRESH_REVIEW_FILENAME,createFreshV4ReviewController} from './fresh_v4_review_controller.mjs';
const file=(name,suffix='')=>new File(Paths.document,name+suffix);
function exists(name){return file(name).exists||['-journal','-wal','-shm'].some(s=>file(name,s).exists);}
function connection(name){
 const db=openDatabaseSync(name,{useNewConnection:true},Paths.document.uri);
 return {exec:s=>db.execSync(s),get:(s,...p)=>db.getFirstSync(s,...p),run:(s,...p)=>db.runSync(s,...p),inTransaction:()=>db.isInTransactionSync(),close:()=>db.closeSync()};
}
export function createNativeFreshV4Review({fixture,routeCatalog,renderPassage=null}){
 return createFreshV4ReviewController({fixture,routeCatalog,renderPassage,
  digest:b=>Array.from(sha256(b),n=>n.toString(16).padStart(2,'0')).join(''),
  newOwner:()=> 'HOST-'+randomUUID().replace(/-/g,''),newCommandId:()=> 'M-'+randomUUID().replace(/-/g,''),
  files:{
   exists(name){if(name!==FRESH_REVIEW_FILENAME)throw Error('foreign review path');return exists(name);},
   openLock(name){if(name!==HOST_LOCK_FILENAME)throw Error('foreign lock path');return connection(name);},
   openWorld(name,mode){
    if(name!==FRESH_REVIEW_FILENAME)throw Error('foreign review path');
    if(mode==='create'){if(exists(name))throw Error('review file already exists');file(name).create({overwrite:false});}
    else if(mode!=='open'||!file(name).exists)throw Error('review file missing');
    return connection(name);
   }
  }
 });
}
