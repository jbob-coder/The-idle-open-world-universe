// Single, isolated B2 preview checkpoint. Inject synchronous SQLite and SHA-256.
// No production slots, reset, migration, rewind, or alternate world authority.
import {canonicalWorldJson} from '../tools/world_persistence_reference.mjs';
import {validatePreviewProfile} from './character_draft.mjs';
const VERSION=2, MAX_CHARS=2999999;
const WORLD='M1A-FIX', FORMAT='m1a-demo-gateway-v1';
// Shared exact checkpoint schema for legacy creation and fresh V4 admission.
export const PREVIEW_CHECKPOINT_SCHEMA=`CREATE TABLE preview_manifest(singleton INTEGER PRIMARY KEY CHECK(singleton=1),world_id TEXT NOT NULL,seed TEXT NOT NULL,initialized INTEGER NOT NULL CHECK(initialized IN(0,1))) STRICT;
     CREATE TABLE preview_record(singleton INTEGER PRIMARY KEY CHECK(singleton=1),revision INTEGER NOT NULL CHECK(revision>=0),bytes TEXT NOT NULL,digest TEXT NOT NULL CHECK(length(digest)=64)) STRICT;
     CREATE TABLE preview_profile(singleton INTEGER PRIMARY KEY CHECK(singleton=1),bytes TEXT NOT NULL,digest TEXT NOT NULL CHECK(length(digest)=64)) STRICT;`;
// Distinct development databases; never infer a mode from existing bytes.
const modes=Object.freeze({
 legacy:Object.freeze({name:'godseed-b2-preview-v1.db',appId:0x47535031,seed:'M1A-FIXTURE-v1'}),
 clock:Object.freeze({name:'godseed-b2-clock-preview-v1.db',appId:0x47535032,seed:'M1A-FIXTURE-clock-v1'})
});
export function previewIdentity(worldMode='legacy'){
 if(typeof worldMode!=='string'||!Object.hasOwn(modes,worldMode))throw Error('invalid preview world mode');
 return modes[worldMode];
}
const ensure=(ok,m)=>{if(!ok)throw Error(m)};
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
export function encodeUtf8(s){
 const out=new Uint8Array(s.length*3);let n=0;
 for(const ch of s){
  const c=ch.codePointAt(0);
  ensure(c<0xd800||c>0xdfff,'invalid Unicode');
  if(c<0x80)out[n++]=c;
  else if(c<0x800){out[n++]=0xc0|(c>>6);out[n++]=0x80|(c&63);}
  else if(c<0x10000){out[n++]=0xe0|(c>>12);out[n++]=0x80|((c>>6)&63);out[n++]=0x80|(c&63);}
  else{out[n++]=0xf0|(c>>18);out[n++]=0x80|((c>>12)&63);out[n++]=0x80|((c>>6)&63);out[n++]=0x80|(c&63);}
 }
 return out.subarray(0,n);
}
export function openPreviewStore(db,{mode,digest,profile=null,worldMode='legacy'}){
 let closed=false,version=null,profileBytes=null;
 let identity;
 try{identity=previewIdentity(worldMode);}catch(e){db.close();throw e;}
 const {appId:APP_ID,seed:SEED}=identity;
 const requireOpen=()=>ensure(!closed,'preview store closed');
 const tx=(begin,fn)=>{requireOpen();db.exec(begin);try{const v=fn();db.exec('COMMIT');return v;}catch(e){if(db.inTransaction())db.exec('ROLLBACK');throw e;}};
 const parse=raw=>{
  ensure(typeof raw==='string'&&raw.length>0&&raw.length<=MAX_CHARS,'invalid checkpoint size');
  const r=JSON.parse(raw);
  ensure(canonicalWorldJson(r)===raw&&exact(r,['format','world_id','seed','revision','world','receipts'])&&r.format===FORMAT&&r.world_id===WORLD&&r.seed===SEED&&Number.isSafeInteger(r.revision)&&r.revision>=0&&r.world?.world_id===WORLD&&r.world?.epoch_id==='E1'&&r.world?.player?.actor_id==='FIX-P'&&r.world?.revision===r.revision&&Array.isArray(r.receipts)&&r.receipts.length===r.revision,'incompatible preview checkpoint');
  if(worldMode==='clock')ensure(r.world.version==='m1a-clock-review-v1'&&r.world.npc_clock?.version==='m1a-npc-clock-v1','incompatible clock checkpoint');
  else ensure(r.world.version!=='m1a-clock-review-v1'&&!Object.hasOwn(r.world,'npc_clock'),'incompatible legacy checkpoint');
  return r;
 };
 const hash=raw=>{const v=digest(encodeUtf8(raw));ensure(typeof v==='string'&&/^[0-9a-f]{64}$/.test(v),'invalid SHA-256 result');return v;};
 function readProfile(initialized){
  if(version===1)return null;
  const row=db.get('SELECT bytes,digest FROM preview_profile WHERE singleton=1');
  if(initialized===0){ensure(!row,'unexpected uncommitted profile');return null;}
  ensure(row&&hash(row.bytes)===row.digest,'preview profile checksum mismatch');
  const p=JSON.parse(row.bytes);
  ensure(canonicalWorldJson(p)===row.bytes&&(p===null||validatePreviewProfile(p)),'invalid preview profile');
  return p;
 }
 function readState(){
  ensure(db.get('PRAGMA application_id')?.application_id===APP_ID&&db.get('PRAGMA user_version')?.user_version===version,'incompatible preview database');
  const m=db.get('SELECT world_id,seed,initialized FROM preview_manifest WHERE singleton=1');
  ensure(m&&m.world_id===WORLD&&m.seed===SEED&&[0,1].includes(m.initialized),'preview identity mismatch');
  const profile=readProfile(m.initialized);
  const row=db.get('SELECT revision,bytes,digest FROM preview_record WHERE singleton=1');
  if(!row){ensure(m.initialized===0,'initialized preview missing');return {raw:null,revision:-1,root:null,profile:null};}
  ensure(m.initialized===1&&hash(row.bytes)===row.digest,'preview checksum mismatch');
  const root=parse(row.bytes);ensure(root.revision===row.revision,'preview revision mismatch');
  return {raw:row.bytes,revision:row.revision,root,profile};
 }
 try{
  ensure(['create','open'].includes(mode)&&typeof digest==='function','explicit preview storage mode required');
  ensure(mode==='create'?(profile===null||validatePreviewProfile(profile)):profile===null,'invalid creation profile for mode');
  if(mode==='create')profileBytes=canonicalWorldJson(profile);
  db.exec('PRAGMA busy_timeout=5000; PRAGMA synchronous=EXTRA;');
  if(mode==='create'){
   ensure(db.get('PRAGMA application_id')?.application_id===0&&db.get('PRAGMA user_version')?.user_version===0&&db.get('SELECT count(*) AS n FROM sqlite_master')?.n===0,'refuse existing database');
   db.exec('PRAGMA journal_mode=DELETE');
   tx('BEGIN IMMEDIATE',()=>{
    db.exec(`PRAGMA application_id=${APP_ID}; PRAGMA user_version=${VERSION}; ${PREVIEW_CHECKPOINT_SCHEMA}`);
    db.run('INSERT INTO preview_manifest VALUES(1,?,?,0)',WORLD,SEED);
   });
  }
  version=db.get('PRAGMA user_version')?.user_version;
  ensure(worldMode==='clock'?version===VERSION:[1,VERSION].includes(version),'incompatible preview database');
  ensure(db.get('PRAGMA journal_mode')?.journal_mode==='delete','unsupported preview journal mode');
  const opened=tx('BEGIN',readState);
  if(mode==='open')ensure(opened.raw!==null,'incomplete preview initialization; preserved');
 }catch(e){db.close();closed=true;throw e;}
 return Object.freeze({
  read:()=>tx('BEGIN',()=>readState().raw),
  readProfile:()=>tx('BEGIN',()=>readState().profile),
  canAttachProfile:()=>tx('BEGIN',()=>{const prior=readState();return version===VERSION&&prior.raw!==null&&prior.profile===null;}),
  attachProfile(chosen){
   ensure(validatePreviewProfile(chosen),'invalid completion profile');
   const bytes=canonicalWorldJson(chosen),checksum=hash(bytes);
   return tx('BEGIN IMMEDIATE',()=>{
    const prior=readState();ensure(version===VERSION&&prior.raw!==null,'profile completion unsupported');
    if(prior.profile!==null){ensure(canonicalWorldJson(prior.profile)===bytes,'existing character profile preserved');return prior.profile;}
    db.run('UPDATE preview_profile SET bytes=?,digest=? WHERE singleton=1',bytes,checksum);
    return readState().profile;
   });
  },
  compareAndSwap(expected,next){
   ensure(expected===null||typeof expected==='string','invalid expected checkpoint');
   const r=parse(next),checksum=hash(next);
   return tx('BEGIN IMMEDIATE',()=>{
    const prior=readState();if(prior.raw!==expected)return false;
    ensure(r.revision===prior.revision+1,'nonsequential preview revision');
    if(prior.root)ensure(canonicalWorldJson(prior.root.receipts)===canonicalWorldJson(r.receipts.slice(0,prior.revision)),'cannot rewrite committed receipt history');
    db.run('INSERT INTO preview_record VALUES(1,?,?,?) ON CONFLICT(singleton) DO UPDATE SET revision=excluded.revision,bytes=excluded.bytes,digest=excluded.digest',r.revision,next,checksum);
    if(prior.revision===-1&&version===VERSION)db.run('INSERT INTO preview_profile VALUES(1,?,?)',profileBytes,hash(profileBytes));
    db.exec('UPDATE preview_manifest SET initialized=1 WHERE singleton=1');
    return true;
   });
  },
  close(){if(!closed){db.close();closed=true;}}
 });
}
