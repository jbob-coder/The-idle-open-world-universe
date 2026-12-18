// Review-only V4 fixture. Private rejection evidence in the existing SQLite DB.
// Checksums detect corruption, not authenticated replacement of the entire DB.
import {encodeUtf8,previewIdentity} from './preview_store.mjs';
import {canonicalWorldJson as canon} from '../tools/world_persistence_reference.mjs';
export const TERMINAL_VERSION=4;
const FORMAT='godseed-terminal-rejection-v1',MAX_BYTES=3000000,MAX_ENTRIES=4096;
const check=(v,m)=>{if(!v)throw Error(m);};
const id=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(s);
const num=n=>Number.isSafeInteger(n)&&n>=0;
const hex=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const exact=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const fields=['world_id','epoch_id','actor_id','actor_visible_revision','choice_id','row_id','prepared_ms','command_id'];
const hash=(opts,s)=>{const h=opts.digest(encodeUtf8(s));check(hex(h),'invalid terminal digest');return h;};
const scope=(opts,root)=>({worldMode:opts.worldMode,...previewIdentity(opts.worldMode),world_id:root.world_id,epoch_id:root.world.epoch_id,actor_id:root.world.player.actor_id});
const tickAt=(root,rev)=>rev===root.revision?root.world.now_ms:root.receipts[rev]?.receipt.start_ms;
function validBinding(b,root){
 return exact(b,fields)&&['world_id','epoch_id','actor_id','choice_id','row_id','command_id'].every(k=>id(b[k]))&&num(b.actor_visible_revision)&&num(b.prepared_ms)&&b.choice_id===b.row_id+'-'+b.actor_visible_revision&&b.world_id===root.world_id&&b.epoch_id===root.world.epoch_id&&b.actor_id===root.world.player.actor_id&&b.actor_visible_revision<=root.revision&&tickAt(root,b.actor_visible_revision)===b.prepared_ms;
}
function validateProof(p,root,record,sequence){
 check(exact(p,['sequence','binding','kind','decision_revision','decision_ms','decision_digest','pending_digest','generation','journal_revision','owner'])&&p.sequence===sequence&&validBinding(p.binding,root)&&num(p.decision_revision)&&p.decision_revision>=p.binding.actor_visible_revision&&p.decision_revision<=root.revision&&num(p.decision_ms)&&tickAt(root,p.decision_revision)===p.decision_ms&&hex(p.decision_digest)&&hex(p.pending_digest)&&num(p.generation)&&p.generation>0&&num(p.journal_revision)&&p.journal_revision>0&&id(p.owner),'invalid terminal proof');
 check(p.kind==='same_head_gateway_denial'?p.decision_revision===p.binding.actor_visible_revision:p.kind==='proven_superseded'&&p.decision_revision>p.binding.actor_visible_revision,'invalid terminal decision kind');
 if(p.decision_revision===root.revision)check(p.decision_digest===record.digest,'terminal checkpoint mismatch');
}
export function readTerminalIndex(db,opts,rows){
 check(db.inTransaction()&&db.get('PRAGMA user_version')?.user_version===TERMINAL_VERSION,'incompatible terminal database');
 const record=rows.record,root=JSON.parse(record.bytes);
 const row=db.get('SELECT count,bytes,digest FROM preview_terminal_index WHERE singleton=1');
 check(row&&num(row.count)&&row.count<=MAX_ENTRIES&&typeof row.bytes==='string'&&row.bytes.length<MAX_BYTES&&hex(row.digest)&&hash(opts,row.bytes)===row.digest,'invalid terminal index');
 const doc=JSON.parse(row.bytes);
 check(exact(doc,['format','scope','entries'])&&doc.format===FORMAT&&canon(doc)===row.bytes&&canon(doc.scope)===canon(scope(opts,root))&&Array.isArray(doc.entries)&&doc.entries.length===row.count,'invalid terminal index scope or count');
 const seen=new Set(root.receipts.map(x=>x.command_id)),byId=new Map();
 for(const [i,p] of doc.entries.entries()){
  validateProof(p,root,record,i+1);
  check(!seen.has(p.binding.command_id),'duplicate terminal or committed command');
  seen.add(p.binding.command_id);byId.set(p.binding.command_id,p);
 }
 return {row,doc,byId};
}
export function initializeTerminalIndex(db,opts,rows){
 check(db.inTransaction()&&db.get('PRAGMA user_version')?.user_version===3,'invalid terminal migration origin');
 const root=JSON.parse(rows.record.bytes),bytes=canon({format:FORMAT,scope:scope(opts,root),entries:[]});
 db.exec('CREATE TABLE preview_terminal_index(singleton INTEGER PRIMARY KEY CHECK(singleton=1), count INTEGER NOT NULL CHECK(count>=0), bytes TEXT NOT NULL, digest TEXT NOT NULL CHECK(length(digest)=64)) STRICT;');
 check(db.run('INSERT INTO preview_terminal_index VALUES(1,0,?,?)',bytes,hash(opts,bytes)).changes===1,'terminal index initialization failed');
 db.exec('PRAGMA user_version=4');
 readTerminalIndex(db,opts,rows);
}
export function appendTerminalRejection(db,opts,rows,binding,j,kind){
 const root=JSON.parse(rows.record.bytes),index=readTerminalIndex(db,opts,rows);
 check(index.row.count<MAX_ENTRIES&&!index.byId.has(binding.command_id)&&!root.receipts.some(x=>x.command_id===binding.command_id),'terminal capacity or identity collision');
 const proof={sequence:index.row.count+1,binding,kind,decision_revision:root.revision,decision_ms:root.world.now_ms,decision_digest:rows.record.digest,pending_digest:hash(opts,j.bytes),generation:j.generation,journal_revision:j.revision,owner:j.owner};
 validateProof(proof,root,rows.record,proof.sequence);
 const bytes=canon({...index.doc,entries:[...index.doc.entries,proof]});
 check(bytes.length<MAX_BYTES,'terminal capacity exhausted');
 const digest=hash(opts,bytes);
 check(db.run('UPDATE preview_terminal_index SET count=?,bytes=?,digest=? WHERE singleton=1 AND count=? AND bytes=? AND digest=?',proof.sequence,bytes,digest,index.row.count,index.row.bytes,index.row.digest).changes===1,'terminal index CAS failed');
 const after=readTerminalIndex(db,opts,rows);
 check(after.row.bytes===bytes&&after.row.digest===digest,'terminal index readback mismatch');
 return proof;
}
// Review proposal: reserve a worst-case rejection before a fresh command ID is returned.
const maxToken='X'.repeat(64),maxCounter=Number.MAX_SAFE_INTEGER;
const maxProofChars=canon({sequence:MAX_ENTRIES,binding:{world_id:maxToken,epoch_id:maxToken,actor_id:maxToken,choice_id:maxToken,row_id:maxToken,command_id:maxToken,actor_visible_revision:maxCounter,prepared_ms:maxCounter},kind:'same_head_gateway_denial',decision_revision:maxCounter,decision_ms:maxCounter,decision_digest:maxToken,pending_digest:maxToken,generation:maxCounter,journal_revision:maxCounter,owner:maxToken}).length;
export function assertTerminalHeadroom(index){
 check(index.row.count<MAX_ENTRIES&&index.row.bytes.length+maxProofChars+1<MAX_BYTES,'terminal capacity exhausted before action');
}

export function matchesTerminalProof(opts,proof,binding,previousBytes){
 return !!proof&&canon(proof.binding)===canon(binding)&&(previousBytes===null||proof.pending_digest===hash(opts,previousBytes));
}
