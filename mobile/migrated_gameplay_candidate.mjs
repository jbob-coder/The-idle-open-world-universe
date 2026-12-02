// Review-only v3 gameplay host. A single actual connection owns both journal
// and world writes; no external gateway/store injection and no crash takeover.
// Legacy NPC fixture retains birth data: NOT an age-free production release.
import {readMigratedWorldRows,inspectMigratedProfile} from './atomic_profile_migration_candidate.mjs';
import {openFencedPendingJournal} from './fenced_pending_journal_candidate.mjs';
import {createPendingActionJournal} from './pending_action_journal.mjs';
import {encodeUtf8,previewIdentity} from './preview_store.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
import {createM1aPlayerSession} from '../tools/m1a_player_session.mjs';
import {validateM1aScopedReceipt} from '../tools/narrative_player_flow.mjs';
import {canonicalWorldJson as canon} from '../tools/world_persistence_reference.mjs';
const check=(v,m)=>{if(!v)throw Error(m);};
const deny=()=>{throw Error('read-only audit');};
export function openMigratedGameplayCandidate(db,{worldMode,digest,fixture,routeCatalog,owner,newCommandId,assertExclusive,renderPassage=null}){
 const opts={worldMode,digest,fixture,routeCatalog},identity=previewIdentity(worldMode);
 let closed=false,lease=null,expectedJournal=null,session=null;
 const active=()=>check(!closed&&typeof assertExclusive==='function'&&assertExclusive()===true,'exclusive gameplay host unavailable');
 const tx=(write,fn)=>{
  active();check(!db.inTransaction(),'nested gameplay transaction');db.exec(write?'BEGIN IMMEDIATE':'BEGIN');
  try{const r=fn();active();db.exec('COMMIT');return r;}
  catch(e){if(db.inTransaction())db.exec('ROLLBACK');throw e;}
 };
 const gatewayFor=store=>createM1aDemoGateway({store,fixture,routeCatalog,...worldMode==='clock'?{npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED}:{}});
 function ownedRow(){
  const j=db.get('SELECT generation,revision,owner,bytes FROM preview_pending_v3 WHERE singleton=1');
  check(j&&lease&&j.owner===lease.owner&&j.generation===lease.generation&&lease.worldMode===worldMode&&lease.appId===identity.appId&&lease.seed===identity.seed&&Number.isSafeInteger(j.revision)&&j.revision>=0,'stale gameplay lease');
  return j;
 }
 function decode(raw){return createPendingActionJournal({getItemSync:()=>raw,setItemSync:deny,removeItemSync:deny},{worldMode,identity}).read();}
 function exactPending(j){
  check(expectedJournal&&j.revision===expectedJournal.revision&&j.bytes===expectedJournal.bytes&&j.bytes!==null,'pending journal binding changed');
  const saved=decode(j.bytes);check(saved?.pending,'missing pending command');return saved.pending;
 }
 function validateCommitted(root,binding){
  const entry=root.receipts.find(x=>x.command_id===binding.command_id);
  if(!entry)return false;
  check(entry.choice_id===binding.choice_id,'durable command choice mismatch');
  const receipt=validateM1aScopedReceipt(entry.receipt,binding);
  check(receipt.start_ms===binding.prepared_ms&&receipt.resulting_public_head.actor_visible_revision===binding.actor_visible_revision+1,'invalid durable command binding');
  return true;
 }
 function bindingAtHead(root,binding){
  return root.world_id===binding.world_id&&root.world.epoch_id===binding.epoch_id&&root.world.player.actor_id===binding.actor_id&&root.revision===binding.actor_visible_revision&&root.world.now_ms===binding.prepared_ms;
 }
 const store={
  read:()=>tx(false,()=>{ownedRow();return readMigratedWorldRows(db,opts).record.bytes;}),
  compareAndSwap(expected,next){return tx(true,()=>{
   const j=ownedRow(),binding=exactPending(j);
   const prior=readMigratedWorldRows(db,opts).record;
   if(prior.bytes!==expected)return false;
   const root=JSON.parse(prior.bytes),candidate=JSON.parse(next);
   check(typeof next==='string'&&next.length<3000000&&canon(candidate)===next,'invalid proposed gameplay checkpoint');
   check(bindingAtHead(root,binding)&&!root.receipts.some(x=>x.command_id===binding.command_id),'stale prepared command');
   check(candidate.revision===root.revision+1&&candidate.receipts.length===candidate.revision&&canon(candidate.receipts.slice(0,root.revision))===canon(root.receipts),'gameplay history rewrite');
   check(candidate.receipts.at(-1).command_id===binding.command_id&&validateCommitted(candidate,binding),'world commit not bound to journal');
   // Revalidate proposed world against actual deterministic gateway replay.
   gatewayFor({read:()=>next,compareAndSwap:deny});
   const checksum=digest(encodeUtf8(next));
   check(typeof checksum==='string'&&/^[a-f0-9]{64}$/.test(checksum),'invalid gameplay digest');
   const changed=db.run('UPDATE preview_record SET revision=?,bytes=?,digest=? WHERE singleton=1 AND revision=? AND bytes=? AND digest=?',candidate.revision,next,checksum,prior.revision,prior.bytes,prior.digest);
   check(changed.changes===1,'gameplay world CAS failed');
   const verified=readMigratedWorldRows(db,opts).record;
   check(verified.bytes===next&&verified.digest===checksum&&ownedRow().bytes===j.bytes&&ownedRow().revision===j.revision,'gameplay transaction readback mismatch');
   return true;
  });}
 };
 active();inspectMigratedProfile(db,opts);
 const journal=openFencedPendingJournal(db,{worldMode});
 const info=journal.inspect();
 check(!info.occupied&&!info.hasPending,'migrated host requires recovery before admission');
 lease=journal.claim(owner,info.generation);
 const pendingStore={
  read(){active();const r=journal.read(lease);expectedJournal={revision:r.revision,bytes:r.bytes};return r.snapshot;},
  write(snapshot){
   active();check(expectedJournal,'pending store not initialized');
   if(snapshot!==null){
    // The pending record is durable before the gateway is allowed to submit.
    expectedJournal=journal.append(lease,expectedJournal,snapshot);return;
   }
   expectedJournal=tx(true,()=>{
    const j=ownedRow();
    if(j.bytes===null){check(j.revision===expectedJournal.revision&&expectedJournal.bytes===null,'journal cleanup stale');return expectedJournal;}
    const binding=exactPending(j),root=JSON.parse(readMigratedWorldRows(db,opts).record.bytes);
    const committed=validateCommitted(root,binding);
    const superseded=!root.receipts.some(x=>x.command_id===binding.command_id)&&root.revision>binding.actor_visible_revision&&root.receipts[binding.actor_visible_revision]?.receipt.start_ms===binding.prepared_ms&&root.world_id===binding.world_id&&root.world.epoch_id===binding.epoch_id&&root.world.player.actor_id===binding.actor_id;
    check(committed||superseded,'cannot clear unproven pending action');
    check(j.revision<Number.MAX_SAFE_INTEGER-1,'journal counter exhausted');
    const r=db.run('UPDATE preview_pending_v3 SET revision=?,bytes=NULL WHERE singleton=1 AND owner=? AND generation=? AND revision=? AND bytes=?',j.revision+1,j.owner,j.generation,j.revision,j.bytes);
    check(r.changes===1,'journal cleanup CAS failed');
    const after=ownedRow();check(after.bytes===null&&after.revision===j.revision+1,'journal cleanup readback mismatch');
    return Object.freeze({revision:after.revision,bytes:null});
   });
  }
 };
 try{
  active();session=createM1aPlayerSession({gateway:gatewayFor(store),newCommandId,renderPassage,pendingStore,clockObjectives:worldMode==='clock'});
 }catch(e){
  // Admission cannot have committed an action. Release only if still owned/empty.
  try{journal.release(lease)}catch{}throw e;
 }
 const invoke=(method,...args)=>{active();return session[method](...args);};
 return Object.freeze({
  state:()=>invoke('state'),refresh:()=>invoke('refresh'),select:id=>invoke('select',id),cancel:()=>invoke('cancel'),continue:()=>invoke('continue'),move:id=>invoke('move',id),send:id=>invoke('send',id),
  close(){active();const s=session.state();check(!s.busy&&!s.pending,'cannot close unresolved gameplay session');journal.release(lease);closed=true;}
 });
}
