import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
// Review-only: exact AB-GATE-22 and peer lease correction, then limited known-rollback guard.
// GODSEED_P01_SOURCE_DIR=/pinned/291/mobile node --test docs/qa/check_p01_lease_ownership_review.mjs
// Tests characterize overlap after a rollback; they do not grant permission for multiple hosts.
const source=process.env.GODSEED_P01_SOURCE_DIR;
assert(source,'missing pinned source directory');
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const dir=mkdtempSync(join(tmpdir(),'godseed-lease-ownership-source-'));
function pinned(name,sha){const b=readFileSync(join(source,name));assert.equal(hash(b),sha);return b;}
function write(name,b,sha){const data=Buffer.from(b);assert.equal(hash(data),sha);writeFileSync(join(dir,name),data);}
function apply(s,edits){for(const [old,next] of edits){assert.equal(s.split(old).length,2);s=s.replace(old,next);}return s;}
try{
 const orig=pinned('fenced_pending_journal_candidate.mjs','c0215c9fb8196ad3a29b858a3e0808fd338d4847').toString();
 write('pending_action_journal.mjs',pinned('pending_action_journal.mjs','bf97a93d32c23c5f74851c387d75a6989490fb45'),'bf97a93d32c23c5f74851c387d75a6989490fb45');
 let identity=readFileSync(join(source,'preview_store.mjs'));
 if(hash(identity)==='53baa004f44da5402ed0c42888fa9ec5496ff4ab'){const s=identity.toString();identity=Buffer.from(s.slice(s.indexOf('const modes=Object.freeze('),s.indexOf('const ensure=')));}
 write('preview_store.mjs',identity,'c01744b4127a7e34bb96d1ed568fcb3bfcc62de3');
 const stages=[[["   const n={...r,revision:r.revision+1,bytes};put(r,n);\n","   check(r.revision<=Number.MAX_SAFE_INTEGER-4,'journal action counter headroom exhausted');\n   const n={...r,revision:r.revision+1,bytes};put(r,n);\n"],["   const n={...r,generation:r.generation+1,revision:r.revision+1,owner};put(r,n);return Object.freeze({owner,generation:n.generation,worldMode,appId:identity.appId,seed:identity.seed});\n","   check(r.revision<=Number.MAX_SAFE_INTEGER-3&&r.generation<=Number.MAX_SAFE_INTEGER-2,'journal claim counter headroom exhausted');\n   const n={...r,generation:r.generation+1,revision:r.revision+1,owner};put(r,n);return Object.freeze({owner,generation:n.generation,worldMode,appId:identity.appId,seed:identity.seed});\n"]],[[" function owns(r,lease){return exact(lease,['owner','generation','worldMode','appId','seed'])&&lease.worldMode===worldMode&&lease.appId===identity.appId&&lease.seed===identity.seed&&r.owner!==null&&lease.owner===r.owner&&lease.generation===r.generation;}\n"," // Local review proposal: recover only an exact acknowledged CAS attempt.\n // A failed readback is not proof of success. Never adopt another owner's row.\n function sameRow(a,b){return ['generation','revision','owner','bytes'].every(k=>a[k]===b[k]);}\n function leaseTransition(prepare){\n  let attempt=null;\n  try{return tx(true,()=>{\n   const prior=state(),{next,result}=prepare(prior);\n   put(prior,next);\n   attempt=Object.freeze({prior:Object.freeze({...prior}),next:Object.freeze({...next}),result});\n   return result;\n  });}catch(error){\n   if(attempt===null||db.inTransaction())throw error;\n   // Verification transactions are read-only. Retry once if their acknowledgement is lost.\n   for(let i=0;i<2;i++){\n    let observed;\n    try{observed=tx(false,()=>state());}catch(e){if(db.inTransaction())throw error;continue;}\n    if(sameRow(observed,attempt.next))return attempt.result;\n    throw error;\n   }\n   throw error; // unresolved; host must retain explicit recovery state for further attempts\n  }\n }\n function owns(r,lease){return exact(lease,['owner','generation','worldMode','appId','seed'])&&lease.worldMode===worldMode&&lease.appId===identity.appId&&lease.seed===identity.seed&&r.owner!==null&&lease.owner===r.owner&&lease.generation===r.generation;}\n"],["  claim(owner,expectedGeneration){return tx(true,()=>{\n","  claim(owner,expectedGeneration){return leaseTransition(r=>{\n"],["   const r=state();check(r.owner===null&&r.bytes===null&&r.generation===expectedGeneration,'journal already owned or stale claim');\n","   check(r.owner===null&&r.bytes===null&&r.generation===expectedGeneration,'journal already owned or stale claim');\n"],["   const n={...r,generation:r.generation+1,revision:r.revision+1,owner};put(r,n);return Object.freeze({owner,generation:n.generation,worldMode,appId:identity.appId,seed:identity.seed});\n","   const n={...r,generation:r.generation+1,revision:r.revision+1,owner};return {next:n,result:Object.freeze({owner,generation:n.generation,worldMode,appId:identity.appId,seed:identity.seed})};\n"],["  release(lease){return tx(true,()=>{const r=state();check(owns(r,lease),'stale journal owner');check(r.bytes===null,'pending action must be recovered before release');put(r,{...r,revision:r.revision+1,owner:null});});}\n","  release(lease){return leaseTransition(r=>{check(owns(r,lease),'stale journal owner');check(r.bytes===null,'pending action must be recovered before release');return {next:{...r,revision:r.revision+1,owner:null},result:undefined};});}\n"]],[[" function tx(write,fn){\n"," function tx(write,fn,onRollback=()=>{}){\n"],["  catch(e){if(db.inTransaction())db.exec('ROLLBACK');throw e;}\n","  catch(e){if(db.inTransaction()){onRollback();db.exec('ROLLBACK');}throw e;}\n"],["  let attempt=null;\n","  let attempt=null,knownRollback=false;\n"],["  });}catch(error){\n   if(attempt===null||db.inTransaction())throw error;\n","  },()=>{knownRollback=true;});}catch(error){\n   if(knownRollback||attempt===null||db.inTransaction())throw error;\n"]]];
 const c=apply(orig,stages[0]),p=apply(c,stages[1]),g=apply(p,stages[2]);
 write('combined.mjs',c,'1969532c940114daca971997c85367f3cd8166d1');
 write('peer.mjs',p,'dfe10dd5dc1ec56b76f9e4aefbf19eeeee7a0265');
 write('guarded.mjs',g,'ba6511428deb328296a4428fee8cb7e404fe7707');
 const load=name=>import(pathToFileURL(join(dir,name)));
 const {previewIdentity}=await load('preview_store.mjs'),base=await load('combined.mjs'),peer=await load('peer.mjs'),guarded=await load('guarded.mjs');
function fixture(t,mode,api,kind){
 const dir=mkdtempSync(join(tmpdir(),'godseed-lease-ownership-'));
 const path=join(dir,'fixture.db'),a=new DatabaseSync(path),b=new DatabaseSync(path);
 const id=previewIdentity(mode);a.exec(`PRAGMA application_id=${id.appId}; PRAGMA user_version=4; CREATE TABLE preview_manifest(singleton INTEGER PRIMARY KEY,world_id TEXT,seed TEXT,initialized INTEGER); ${api.PENDING_JOURNAL_SCHEMA}`);
 a.prepare('INSERT INTO preview_manifest VALUES(1,?,?,1)').run('M1A-FIX',id.seed);
 const port=db=>({exec:q=>db.exec(q),get:(q,...p)=>db.prepare(q).get(...p),run:(q,...p)=>db.prepare(q).run(...p),inTransaction:()=>db.isTransaction});
 const other=api.openFencedPendingJournal(port(b),{worldMode:mode,format:4});
 let injected=false,otherLease=null,ap=port(a);
 const wrapped={...ap,exec(q){if(q==='COMMIT'&&!injected&&kind!=='normal'){
   injected=true;if(kind==='committed'){ap.exec(q);throw Error('lost acknowledgement');}throw Error('before commit');
 } if(q==='ROLLBACK'&&injected&&kind.startsWith('rollback')){
   ap.exec(q);otherLease=other.claim(kind==='rollback-same'?'OWNER':'DIFFERENT',0);return;
 }ap.exec(q);}};
 const first=api.openFencedPendingJournal(wrapped,{worldMode:mode,format:4});
 t.after(()=>{a.close();b.close();rmSync(dir,{recursive:true,force:true});});
 return {first,other,otherLease:()=>otherLease,row:()=>({...b.prepare('SELECT generation,revision,owner,bytes FROM preview_pending_v3').get()})};
}
for(const mode of ['legacy','clock'])for(const [label,api] of [['base',base],['peer',peer],['guarded',guarded]])for(const kind of ['normal','committed','rollback-same','rollback-different'])test(`${mode} ${label} ${kind}`,t=>{
 const f=fixture(t,mode,api,kind);let lease=null,err=null;
 try{lease=f.first.claim('OWNER',0);}catch(e){err=e;}
 const expected=kind==='normal'||(kind==='committed'&&label!=='base')||(kind==='rollback-same'&&label==='peer');
 assert.equal(lease!==null,expected);
 if(expected)assert.equal(err,null);else assert.match(err.message,/lost acknowledgement|before commit/);
 assert.deepEqual(f.row(),{generation:1,revision:1,owner:kind==='rollback-different'?'DIFFERENT':'OWNER',bytes:null});
 if(kind.startsWith('rollback')){
   const actual=f.otherLease();assert(actual);assert.equal(f.other.read(actual).revision,1);
   if(lease){assert.deepEqual(lease,actual);assert.equal(f.first.read(lease).revision,1);}
   f.other.release(actual);
 }else if(lease)f.first.release(lease);
 assert.equal(f.row().owner,kind==='committed'&&label==='base'?'OWNER':null);
});
}finally{rmSync(dir,{recursive:true,force:true});}
