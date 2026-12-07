// Test-only experiment for the named M1 capacity blocker.
// Uses the existing deterministic Clock stage, NOT a new scheduler or storage port.
// In-memory and disposable SQLite fixtures; no production storage or admission.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {stageB2NpcArchiveCandidate} from './b2_npc_archive_candidate.mjs';
import {toTick} from './world_calendar.mjs';
import {canonicalWorldJson as canon} from './world_persistence_reference.mjs';
import {openM1aNpc,stageM1aPayment} from './npc_life_m1a.mjs';
import {openNpcClockWindows,stageNpcClockWindows} from './m1a_npc_clock_windows.mjs';
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const t=toTick(fixture.opening_civil),HOUR=3600000,STEP=5000,CHUNK=1800000;
const copy=x=>JSON.parse(canon(x));
function fresh(){
 const npc=openM1aNpc(fixture,{world_id:'M1A-FIX',epoch_id:'E1',region_id:'FIX-REGION',reservation_id:'FIX-RESERVATION',generation_version:'g1',opening_key:fixture.opening_key,opening_ms:t,opening_event_id:'FIX-OPEN-ENDOW'});
 return {npc,cursor:openNpcClockWindows(npc)};
}
// Only this fixed, autonomous, unchanged fixture. External domain changes
// (including payments) would need their own authoritative replay/identity proof.
function advance(state,archive,end,priorArchivedCount=0){
 const prior=canon(state),last=archive.at(-1);
 const count=last?last.first+last.count-1:priorArchivedCount;
 const result=stageB2NpcArchiveCandidate(state,{start_ms:state.cursor.observed_ms,end_ms:end,archived_window_count:count});
 assert.equal(canon(state),prior);
 assert.ok(Object.isFrozen(result)&&Object.isFrozen(result.state)&&Object.isFrozen(result.state.npc.allocations));
 if(result.block)archive.push(copy(result.block));
 return copy(result.state);
}
function reconstruct(state,archive){
 const all={allocations:[],decisions:[],processed:{}};
 let count=0;
 for(const b of archive){
  assert.equal(b.first,count+1);assert.equal(b.count,b.allocations.length+b.decisions.length);
  assert.equal(Object.keys(b.processed).length,b.count);
  for(const [k,v] of Object.entries(b.processed)){
   assert.equal(Object.hasOwn(all.processed,k),false);all.processed[k]=v;
  }
  all.allocations.push(...b.allocations);all.decisions.push(...b.decisions);count+=b.count;
 }
 assert.equal(count,state.npc.revision);assert.equal(count,(state.cursor.closed_ms-t)/STEP);
 assert.equal(canon(all.allocations.filter(x=>x.end_ms>state.cursor.closed_ms-HOUR)),canon(state.npc.allocations));
 return {npc:{...state.npc,...all},cursor:state.cursor};
}
test('archived continuation is byte-identical to actual unpruned clock across two hours and partial boundaries',()=>{
 let compact=fresh(),full=fresh();const archive=[];
 for(const elapsed of [3001,1800000,3600000,3601001,5400000,7200000]){
  const end=t+elapsed;
  full=stageNpcClockWindows(full,{start_ms:full.cursor.observed_ms,end_ms:end});
  compact=advance(compact,archive,end);
  assert.equal(canon(reconstruct(compact,archive)),canon(full));
  // Detached JSON reload at each boundary. No storage or save claim.
  compact=copy(compact);
 }
 assert.equal(compact.cursor.observed_ms,t+2*HOUR);
 assert.equal(compact.npc.revision,1440);
});
test('actual 24h clock stages retain complete archive with bounded rolling continuation',()=>{
 let compact=fresh();const archive=[];let maxChars=canon(compact).length,maxRows=0;
 for(let i=1;i<=48;i++){
  compact=advance(compact,archive,t+i*CHUNK);
  maxChars=Math.max(maxChars,canon(compact).length);
  maxRows=Math.max(maxRows,compact.npc.allocations.length);
  compact=copy(compact);
 }
 const restored=reconstruct(compact,archive),n=restored.npc;
 assert.equal(compact.cursor.closed_ms,t+24*HOUR);
 assert.equal(compact.cursor.observed_ms,t+24*HOUR);
 assert.equal(n.revision,17280);
 assert.equal(n.allocations.length+n.decisions.length,17280);
 assert.equal(Object.keys(n.processed).length,17280);
 assert.equal(archive.length,48);
 assert.ok(canon(n).length>=4147200);
 assert.ok(maxChars<3000000);assert.ok(maxRows<=720);
 assert.equal(n.agreement.paid_minor,0);
 // Exact integer carry and all retained work intervals reconcile cumulative wages.
 const worked=n.allocations.reduce((s,x)=>s+BigInt(x.end_ms-x.start_ms),0n);
 const numerator=worked*BigInt(n.agreement.rate_minor_per_hour);
 assert.equal(n.agreement.earned_minor,Number(numerator/3600000n));
 assert.equal(n.agreement.carry_numerator,Number(numerator%3600000n));
 assert.equal(n.agreement.earned_minor,n.agreement.payable_minor);
 console.log('24h detached archive experiment:',JSON.stringify({windows:n.revision,allocations:n.allocations.length,decisions:n.decisions.length,segments:archive.length,maxRows,maxChars,fullNpcChars:canon(n).length,archiveChars:archive.reduce((s,b)=>s+canon(b).length,0),earnedMinor:n.agreement.earned_minor,carry:n.agreement.carry_numerator}));
});

 
// Disposable SQL composition fixture, not a production storage API/schema.
// Proves atomic publication and global historical identity reservation.
test('file SQLite atomically retains compact head, archive and exact command evidence',()=>{
 const dir=mkdtempSync(join(tmpdir(),'gs-npc-archive-')),path=join(dir,'fixture.db');
 let db,other;
 const hash=x=>createHash('sha256').update(x,'utf8').digest('hex');
 const genesis='0'.repeat(64);
 const open=()=>new DatabaseSync(path);
 const head=d=>d.prepare('SELECT * FROM compact_head WHERE id=1').get();
 const lookup=(d,id)=>d.prepare('SELECT fingerprint FROM event_index WHERE causal_id=?').get(id);
 const snapshot=d=>canon({head:head(d),blocks:d.prepare('SELECT * FROM archive ORDER BY seq').all(),ids:d.prepare('SELECT * FROM event_index ORDER BY causal_id').all(),commands:d.prepare('SELECT * FROM commands ORDER BY revision').all()});
 // Test-only full integrity audit. No production bounded-open or malicious
 // entire-database rewrite protection claimed. Read the same transaction
 // snapshot before exposing any receipt, including old exact retries.
 function verify(d){
  const h=head(d);
  assert.equal(hash(h.bytes),h.digest,'compact digest mismatch');
  const state=JSON.parse(h.bytes);
  assert.equal(canon(state),h.bytes,'noncanonical compact head');
  const blocks=d.prepare('SELECT * FROM archive ORDER BY seq').all(),archive=[],expectedIndex=[];
  let chain=genesis,count=0;
  for(const row of blocks){
   chain=hash(chain+'\n'+row.bytes);
   assert.equal(row.chain,chain,'archive chain mismatch');
   const b=JSON.parse(row.bytes);
   assert.equal(canon(b),row.bytes,'noncanonical archive');
   assert.equal(b.first,count+1,'archive sequence mismatch');
   assert.equal(row.seq,b.first);assert.equal(row.count,b.count);
   for(const [id,fingerprint] of Object.entries(b.processed))expectedIndex.push({causal_id:id,fingerprint,segment:b.first});
   archive.push(b);count+=b.count;
  }
  assert.equal(h.chain,chain,'head chain mismatch');
  const index=d.prepare('SELECT * FROM event_index ORDER BY causal_id').all();
  expectedIndex.sort((a,b)=>a.causal_id<b.causal_id?-1:a.causal_id>b.causal_id?1:0);
  assert.equal(canon(index),canon(expectedIndex),'archive index mismatch');
  const restored=reconstruct(state,archive);
  // Cumulative wage facts must agree with preserved work allocations.
  const worked=restored.npc.allocations.reduce((s,x)=>s+BigInt(x.eligible_elapsed_ms),0n);
  const numerator=worked*BigInt(restored.npc.agreement.rate_minor_per_hour);
  assert.equal(restored.npc.agreement.earned_minor,Number(numerator/3600000n),'archive wage mismatch');
  assert.equal(restored.npc.agreement.carry_numerator,Number(numerator%3600000n),'archive carry mismatch');
  const commands=d.prepare('SELECT * FROM commands ORDER BY revision').all();
  assert.equal(commands.length,h.revision,'command count mismatch');
  let end=t,blockIndex=0,commandChain=genesis,closed=0;
  for(let k=0;k<commands.length;k++){
   const row=commands[k],b=JSON.parse(row.binding),revision=k+1;
   assert.equal(row.revision,revision,'command sequence mismatch');
   assert.equal(canon({expected:k,end:b.end}),row.binding,'command binding mismatch');
   assert.ok(Number.isSafeInteger(b.end)&&b.end>=end&&b.end-end<=CHUNK,'command time mismatch');
   const nextClosed=Math.floor((b.end-t)/STEP);
   if(nextClosed>closed){
    const block=blocks[blockIndex++];
    assert.ok(block&&block.seq===closed+1&&block.count===nextClosed-closed,'command archive binding mismatch');
    commandChain=block.chain;
   }
   assert.equal(row.receipt,canon({id:row.id,revision,end:b.end,chain:commandChain}),'receipt binding mismatch');
   end=b.end;closed=nextClosed;
  }
  assert.equal(blockIndex,blocks.length,'unbound archive block');
  assert.equal(end,state.cursor.observed_ms,'command cursor mismatch');
  assert.equal(closed,count,'command window mismatch');
  return h;
 }
 function commit(d,expected,id,end){
  const binding=canon({expected,end});
  d.exec('BEGIN IMMEDIATE');
  try{
   const h=verify(d);
   const replay=d.prepare('SELECT * FROM commands WHERE id=?').get(id);
   if(replay){
    if(replay.binding!==binding)throw Error('divergent command');
    d.exec('COMMIT');return {status:'replayed',receipt:JSON.parse(replay.receipt)};
   }
   if(h.revision!==expected){d.exec('ROLLBACK');return {status:'stale'};}
   assert.equal(hash(h.bytes),h.digest);
   const current=JSON.parse(h.bytes),last=d.prepare('SELECT seq,count FROM archive ORDER BY seq DESC LIMIT 1').get();
   const archivedCount=last?last.seq+last.count-1:0;
   assert.equal(archivedCount,(current.cursor.closed_ms-t)/STEP);
   const blocks=[],state=advance(current,blocks,end,archivedCount);
   assert.ok(blocks.length<=1);
   let chain=h.chain;
   if(blocks.length){
    const b=blocks[0],bytes=canon(b);
    chain=hash(chain+'\n'+bytes);
    d.prepare('INSERT INTO archive VALUES(?,?,?,?)').run(b.first,b.count,bytes,chain);
    for(const [key,value] of Object.entries(b.processed))d.prepare('INSERT INTO event_index VALUES(?,?,?)').run(key,value,b.first);
   }
   const bytes=canon(state),receipt={id,revision:expected+1,end,chain};
   const changed=d.prepare('UPDATE compact_head SET revision=?,bytes=?,digest=?,chain=? WHERE id=1 AND revision=?').run(expected+1,bytes,hash(bytes),chain,expected);
   assert.equal(changed.changes,1);
   d.prepare('INSERT INTO commands VALUES(?,?,?,?)').run(id,expected+1,binding,canon(receipt));
   d.exec('COMMIT');return {status:'committed',receipt};
  }catch(e){if(d.isTransaction)d.exec('ROLLBACK');throw e;}
 }
 try{
  db=open();db.exec(`PRAGMA journal_mode=DELETE; PRAGMA foreign_keys=ON;
   CREATE TABLE compact_head(id INTEGER PRIMARY KEY CHECK(id=1),revision INTEGER NOT NULL,bytes TEXT NOT NULL,digest TEXT NOT NULL,chain TEXT NOT NULL) STRICT;
   CREATE TABLE archive(seq INTEGER PRIMARY KEY,count INTEGER NOT NULL,bytes TEXT NOT NULL,chain TEXT NOT NULL) STRICT;
   CREATE TABLE event_index(causal_id TEXT PRIMARY KEY,fingerprint TEXT NOT NULL,segment INTEGER NOT NULL REFERENCES archive(seq)) STRICT;
   CREATE TABLE commands(id TEXT PRIMARY KEY,revision INTEGER UNIQUE NOT NULL,binding TEXT NOT NULL,receipt TEXT NOT NULL) STRICT;
   CREATE TRIGGER archive_no_update BEFORE UPDATE ON archive BEGIN SELECT RAISE(ABORT,'immutable archive'); END;
   CREATE TRIGGER archive_no_delete BEFORE DELETE ON archive BEGIN SELECT RAISE(ABORT,'immutable archive'); END;
   CREATE TRIGGER event_no_update BEFORE UPDATE ON event_index BEGIN SELECT RAISE(ABORT,'immutable event'); END;
   CREATE TRIGGER event_no_delete BEFORE DELETE ON event_index BEGIN SELECT RAISE(ABORT,'immutable event'); END;`);
  const initial=canon(fresh());
  db.prepare('INSERT INTO compact_head VALUES(1,0,?,?,?)').run(initial,hash(initial),genesis);
  let full=fresh(),rev=0,firstReceipt;
  const ends=[3001,1800000,3600000,3601001,5400000,7200000];
  for(const elapsed of ends){
   const end=t+elapsed,id='ACTION-'+rev;
   if(rev===1){
    const before=snapshot(db);
    db.exec("CREATE TRIGGER fail_receipt BEFORE INSERT ON commands BEGIN SELECT RAISE(ABORT,'injected receipt failure'); END");
    assert.throws(()=>commit(db,rev,id,end),/injected receipt failure/);
    assert.equal(snapshot(db),before);assert.equal(db.isTransaction,false);
    db.exec('DROP TRIGGER fail_receipt');
   }
   other=open();other.exec('PRAGMA foreign_keys=ON');
   const result=commit(db,rev,id,end);
   assert.equal(result.status,'committed');
   if(rev===0)firstReceipt=result.receipt;
   const committed=snapshot(db);
   assert.deepEqual(commit(other,rev,'STALE-'+rev,end),{status:'stale'});
   assert.equal(snapshot(other),committed);
   assert.deepEqual(commit(other,rev,id,end),{status:'replayed',receipt:result.receipt});
   assert.throws(()=>commit(other,rev,id,end+1),/divergent/);
   assert.equal(snapshot(other),committed);
   other.close();other=null;
   full=stageNpcClockWindows(full,{start_ms:full.cursor.observed_ms,end_ms:end});
   db.close();db=open();db.exec('PRAGMA foreign_keys=ON');
   assert.equal(snapshot(db),committed);
   const h=head(db),stored=db.prepare('SELECT * FROM archive ORDER BY seq').all(),blocks=[];let chain=genesis;
   for(const row of stored){
    chain=hash(chain+'\n'+row.bytes);assert.equal(row.chain,chain);
    const b=JSON.parse(row.bytes);assert.equal(b.first,row.seq);assert.equal(b.count,row.count);blocks.push(b);
    for(const [key,value] of Object.entries(b.processed))assert.equal(lookup(db,key).fingerprint,value);
   }
   assert.equal(h.chain,chain);assert.equal(h.digest,hash(h.bytes));
   assert.equal(canon(reconstruct(JSON.parse(h.bytes),blocks)),canon(full));
   assert.equal(h.revision,++rev);
  }
  const before=snapshot(db),h=head(db),active=JSON.parse(h.bytes);
  // Real reducer sees an empty active processed map. Without the historical
  // index it can accept a conflicting previously committed clock causal ID.
  const n=active.npc,a=n.agreement,lot=n.accounts.employer.lots[0];
  const fact={world_id:n.world_id,epoch_id:n.epoch_id,actor_id:n.actor_id,causal_event_id:'FIX-CLOCK-1',agreement_id:a.id,
   employer_account_id:n.accounts.employer.id,worker_account_id:n.accounts.worker.id,source_lot_id:lot.id,transfer_lot_id:'FIX-TEST-LOT',amount_minor:1,expected_subject_revision:n.revision};
  const detached=stageM1aPayment(n,fact);
  assert.equal(detached.replayed,false);assert.equal(detached.state.agreement.paid_minor,1);
  assert.throws(()=>stageM1aPayment(full.npc,fact),/divergent/);
  assert.ok(lookup(db,fact.causal_event_id));
  // Even if a caller misses the pre-stage lookup, the UNIQUE historical
  // index refuses publication; no new payment is actually committed.
  db.exec('BEGIN IMMEDIATE');
  try{
   assert.throws(()=>db.prepare('INSERT INTO event_index VALUES(?,?,?)').run(fact.causal_event_id,'divergent',1),/UNIQUE|constraint/i);
  }finally{db.exec('ROLLBACK');}
  assert.equal(snapshot(db),before);
  assert.throws(()=>db.exec('UPDATE archive SET count=count+1 WHERE seq=1'),/immutable archive/);
  assert.throws(()=>db.exec("DELETE FROM event_index WHERE causal_id='FIX-CLOCK-1'"),/immutable event/);
  assert.deepEqual(commit(db,0,'ACTION-0',t+3001),{status:'replayed',receipt:firstReceipt});
  assert.equal(snapshot(db),before);
  // Deliberately corrupt disposable rows, then restore original test bytes.
  // Commit/retry must fail closed and leave the corrupt snapshot untouched.
  function rejectsCorrupt(pattern){
   const corrupt=snapshot(db);
   assert.throws(()=>commit(db,0,'ACTION-0',t+3001),pattern);
   assert.equal(snapshot(db),corrupt);
   assert.throws(()=>commit(db,rev,'NEW',t+7200001),pattern);
   assert.equal(snapshot(db),corrupt);
   assert.equal(db.isTransaction,false);
  }
  const old=db.prepare("SELECT receipt FROM commands WHERE id='ACTION-0'").get().receipt;
  db.prepare("UPDATE commands SET receipt=? WHERE id='ACTION-0'").run(canon({...JSON.parse(old),end:t+3002}));
  rejectsCorrupt(/receipt binding mismatch/);
  db.prepare("UPDATE commands SET receipt=? WHERE id='ACTION-0'").run(old);
  db.prepare('UPDATE compact_head SET digest=? WHERE id=1').run(genesis);
  rejectsCorrupt(/compact digest mismatch/);
  db.prepare('UPDATE compact_head SET digest=? WHERE id=1').run(h.digest);
  db.prepare('INSERT INTO event_index VALUES(?,?,?)').run('EXTRA-ID','unbound',1);
  rejectsCorrupt(/archive index mismatch/);
  // Only the disposable fixture may disable the trigger for corruption probes.
  db.exec('DROP TRIGGER event_no_delete');
  db.prepare("DELETE FROM event_index WHERE causal_id='EXTRA-ID'").run();
  const originalEvent=db.prepare("SELECT * FROM event_index WHERE causal_id='FIX-CLOCK-1'").get();
  db.prepare("DELETE FROM event_index WHERE causal_id='FIX-CLOCK-1'").run();
  rejectsCorrupt(/archive index mismatch/);
  db.prepare('INSERT INTO event_index VALUES(?,?,?)').run(originalEvent.causal_id,originalEvent.fingerprint,originalEvent.segment);
  db.exec("CREATE TRIGGER event_no_delete BEFORE DELETE ON event_index BEGIN SELECT RAISE(ABORT,'immutable event'); END");
  assert.equal(snapshot(db),before);
  assert.deepEqual(commit(db,0,'ACTION-0',t+3001),{status:'replayed',receipt:firstReceipt});
  const count=db.prepare('SELECT count(*) n FROM event_index').get().n;
  assert.equal(count,1440);
  console.log('Durable archive fixture:',JSON.stringify({elapsedHours:2,commits:rev,events:count,blocks:db.prepare('SELECT count(*) n FROM archive').get().n,headChars:h.bytes.length,fullNpcChars:canon(full.npc).length}));
 }finally{other?.close();db?.close();rmSync(dir,{recursive:true,force:true});}
});

test('portable archive adapter rejects foreign, stale, paid and invalid rolling input without mutation',()=>{
 const state=fresh(),i={start_ms:t,end_ms:t+60000,archived_window_count:0};
 const first=stageB2NpcArchiveCandidate(state,i);
 assert.equal(first.block.count,12);assert.equal(first.block.first,1);
 assert.ok(Object.isFrozen(first.block)&&Object.isFrozen(first.block.processed)&&Object.isFrozen(first.block.allocations[0]));
 const partial=stageB2NpcArchiveCandidate(state,{...i,end_ms:t+3001});
 assert.equal(partial.block,null);assert.equal(partial.state.cursor.closed_ms,t);
 const completed=stageB2NpcArchiveCandidate(partial.state,{start_ms:t+3001,end_ms:t+5000,archived_window_count:0});
 assert.equal(completed.block.first,1);assert.equal(completed.block.count,1);
 for(const patch of [{archived_window_count:1},{start_ms:t+1},{end_ms:t-1},{end_ms:t+1800001},{extra:true}]){
  assert.throws(()=>stageB2NpcArchiveCandidate(state,{...i,...patch}),/archive/);
 }
 const next={start_ms:t+60000,end_ms:t+65000,archived_window_count:12};
 const cases=[
  [n=>n.cursor.world_id='OTHER',/scope/],
  [n=>n.npc.revision++,/tail/],
  [n=>n.npc.settlements.push({}),/unpaid/],
  [n=>n.npc.agreement.paid_minor=1,/unpaid/],
  [n=>n.npc.processed.OLD='old',/unpaid/],
  [n=>n.npc.decisions.push({}),/unpaid/],
  [n=>n.npc.location_id='OTHER',/authority/],
  [n=>n.npc.allocations[0].causal_event_id='OTHER',/rolling/],
  [n=>n.npc.allocations[0].end_ms++,/rolling/],
  [n=>n.npc.allocations.reverse(),/rolling/]
 ];
 for(const [change,pattern] of cases){
  const bad=copy(first.state);change(bad);const before=canon(bad);
  assert.throws(()=>stageB2NpcArchiveCandidate(bad,next),pattern);
  assert.equal(canon(bad),before);
 }
 assert.equal(canon(state),canon(fresh()));
});
