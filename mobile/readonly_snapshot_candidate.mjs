// Review-only non-mutating SQLite inspection. Original files are never opened by SQLite.
// Source path/bytes are independently checked; the in-memory database keeps its real identity.
const proofs=new WeakMap(),check=(v,m)=>{if(!v)throw Error(m);};
const suffixes=['-journal','-wal','-shm'];
const canonical=p=>typeof p==='string'&&p.startsWith('/')&&!p.includes('\\')&&!p.includes('\0')&&!p.split('/').slice(1).some(s=>!s||s==='.'||s==='..');
export function nativeInspectionFileInfo(fileFor,path){
 check(canonical(path)&&typeof fileFor==='function','invalid inspection source path');
 const file=fileFor(path),info=file.info();
 check(typeof info?.exists==='boolean','unverified native file presence');
 check(typeof info.uri==='string'&&info.uri.startsWith('file:///')&&decodeURIComponent(info.uri.slice(7))===path,'unverified native file identity');
 return {file,info};
}
export function assertInspectionSnapshot(db,expectedPath){
 const p=proofs.get(db);
 check(p&&p.path===expectedPath&&!p.closed,'unverified inspection snapshot');
 p.active();
 check(db.get('PRAGMA database_list')?.name==='main'&&db.get('PRAGMA database_list')?.file===''&&db.get('PRAGMA query_only')?.query_only===1&&db.get('PRAGMA trusted_schema')?.trusted_schema===0&&db.get('PRAGMA journal_mode')?.journal_mode==='memory','invalid memory inspection identity');
 p.active();return true;
}
export function openInspectionSnapshot({path,fileFor,deserializeDatabaseSync,assertExclusive,maxBytes}){
 check(canonical(path)&&typeof deserializeDatabaseSync==='function'&&typeof assertExclusive==='function'&&Number.isSafeInteger(maxBytes)&&maxBytes>=512&&maxBytes<=16*1024*1024,'invalid snapshot ports or limit');
 let lost=false;
 const active=()=>{if(!lost){try{lost=assertExclusive()!==true;}catch{lost=true;}}check(!lost,'snapshot authority lost');return true;};
 const info=p=>{active();const value=nativeInspectionFileInfo(fileFor,p);active();return value;};
 const sidecars=()=>{for(const s of suffixes)check(info(path+s).info.exists===false,'snapshot sidecar present');};
 const take=()=>{sidecars();const {file,info:before}=info(path);check(before.exists&&Number.isSafeInteger(before.size)&&before.size>=512&&before.size<=maxBytes,'snapshot missing or size unsupported');
  const bytes=file.bytesSync();check(bytes instanceof Uint8Array&&bytes.length===before.size,'snapshot read incomplete');active();
  const after=info(path).info;check(after.exists&&after.size===bytes.length,'snapshot size changed');sidecars();return Uint8Array.from(bytes);};
 const bytes=take(),head=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 check(Array.from(bytes.subarray(0,16)).every((v,i)=>v==='SQLite format 3\0'.charCodeAt(i)),'invalid SQLite snapshot header');
 const encoded=head.getUint16(16),page=encoded===1?65536:encoded;
 check(page>=512&&page<=65536&&(page&(page-1))===0&&bytes.length%page===0&&bytes[18]===1&&bytes[19]===1,'unsupported snapshot format');
 check(head.getUint32(24)===head.getUint32(92)&&head.getUint32(28)===bytes.length/page,'unverified snapshot page count');
 let raw=null,proof=null,opening=true;
 try{
  raw=deserializeDatabaseSync(Uint8Array.from(bytes),{useNewConnection:true});opening=false;
  check(raw&&['execSync','getFirstSync','getAllSync','isInTransactionSync','closeSync'].every(k=>typeof raw[k]==='function')&&!raw.isInTransactionSync(),'invalid memory snapshot connection');
  raw.execSync('PRAGMA query_only=ON; PRAGMA trusted_schema=OFF');
  proof={path,active,closed:false};
  const use=fn=>{check(!proof.closed,'snapshot closed');active();const v=fn();active();return v;};
  const db=Object.freeze({get:(s,...p)=>use(()=>raw.getFirstSync(s,...p)),all:(s,...p)=>use(()=>raw.getAllSync(s,...p)),
   exec:s=>{check(['BEGIN','COMMIT','ROLLBACK'].includes(s),'snapshot mutation refused');return use(()=>raw.execSync(s));},
   inTransaction:()=>use(()=>raw.isInTransactionSync())});
  proofs.set(db,proof);assertInspectionSnapshot(db,path);
  check(db.get('PRAGMA quick_check(1)')?.quick_check==='ok','snapshot integrity check failed');
  const verifyStable=()=>{assertInspectionSnapshot(db,path);check(!db.inTransaction(),'snapshot transaction unresolved');const current=take();check(current.length===bytes.length&&current.every((v,i)=>v===bytes[i]),'snapshot source changed');active();return true;};
  const close=()=>{check(!proof.closed,'snapshot already closed');check(!raw.isInTransactionSync(),'snapshot transaction unresolved');raw.closeSync();proof.closed=true;proofs.delete(db);};
  return Object.freeze({db,verifyStable,close});
 }catch(error){
  if(proof)proof.closed=true;
  if(raw!==null){try{check(!raw.isInTransactionSync(),'snapshot transaction unresolved');raw.closeSync();}catch(cleanup){const e=new AggregateError([error,cleanup],'snapshot cleanup unresolved');e.code='SNAPSHOT_CLEANUP_UNRESOLVED';throw e;}}
  else if(opening){const e=new Error('snapshot open unresolved',{cause:error});e.code='SNAPSHOT_CLEANUP_UNRESOLVED';throw e;}
  throw error;
 }
}
