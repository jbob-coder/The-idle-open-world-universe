import {openDatabaseSync} from 'expo-sqlite';
import {File,Paths} from 'expo-file-system';
import {sha256} from '@noble/hashes/sha256';
import {openPreviewStore} from './preview_store.mjs';
const NAME='godseed-b2-preview-v1.db';
const file=suffix=>new File(Paths.document,NAME+suffix);
export function previewExists(){return file('').exists||['-journal','-wal','-shm'].some(s=>file(s).exists);}
const digest=bytes=>Array.from(sha256(bytes),b=>b.toString(16).padStart(2,'0')).join('');
export function openNativePreview(mode,profile=null){
 if(!['open','create'].includes(mode))throw Error('invalid preview mode');
 if(mode==='create'){
  if(previewExists())throw Error('existing preview preserved');
  file('').create({overwrite:false});
 }else if(!file('').exists)throw Error('preview checkpoint missing');
 const db=openDatabaseSync(NAME,{useNewConnection:true},Paths.document.uri);
 return openPreviewStore({exec:s=>db.execSync(s),get:(s,...p)=>db.getFirstSync(s,...p),
   run:(s,...p)=>db.runSync(s,...p),inTransaction:()=>db.isInTransactionSync(),close:()=>db.closeSync()},{mode,digest,profile});
}
