import {openDatabaseSync} from 'expo-sqlite';
import {File,Paths} from 'expo-file-system';
import {sha256} from '@noble/hashes/sha256';
import {openPreviewStore,previewIdentity} from './preview_store.mjs';
const file=(name,suffix)=>new File(Paths.document,name+suffix);
export function previewExists(worldMode='legacy'){const {name}=previewIdentity(worldMode);return file(name,'').exists||['-journal','-wal','-shm'].some(s=>file(name,s).exists);}
const digest=bytes=>Array.from(sha256(bytes),b=>b.toString(16).padStart(2,'0')).join('');
export function openNativePreview(mode,profile=null,worldMode='legacy'){
 const {name}=previewIdentity(worldMode);
 if(!['open','create'].includes(mode))throw Error('invalid preview mode');
 if(mode==='create'){
  if(previewExists(worldMode))throw Error('existing preview preserved');
  file(name,'').create({overwrite:false});
 }else if(!file(name,'').exists)throw Error('preview checkpoint missing');
 const db=openDatabaseSync(name,{useNewConnection:true},Paths.document.uri);
 return openPreviewStore({exec:s=>db.execSync(s),get:(s,...p)=>db.getFirstSync(s,...p),
   run:(s,...p)=>db.runSync(s,...p),inTransaction:()=>db.isInTransactionSync(),close:()=>db.closeSync()},{mode,digest,profile,worldMode});
}
