// Review-only migrated V4 gameplay candidate. A single actual connection owns both journal
// and world writes; no external gateway/store injection and no crash takeover.
// Legacy NPC fixture retains birth data: NOT an age-free production release.
import {readMigratedWorldRows} from './atomic_profile_migration_candidate.mjs';
import {TERMINAL_VERSION,readTerminalIndex,initializeTerminalIndex,appendTerminalRejection,matchesTerminalProof,assertTerminalHeadroom} from './terminal_rejection_candidate.mjs';
import {openFencedPendingJournal} from './fenced_pending_journal_candidate.mjs';
import {createPendingActionJournal} from './pending_action_journal.mjs';
import {encodeUtf8,previewIdentity} from './preview_store.mjs';
import {createM1aDemoGateway,NPC_CLOCK_FIXTURE_SEED} from '../tools/m1a_demo_gateway.mjs';
import {clockFeatureOptions} from './clock_feature_review_options.mjs';
import {createM1aPlayerSession} from '../tools/m1a_player_session.mjs';
import {validateM1aScopedReceipt} from '../tools/narrative_player_flow.mjs';
import {canonicalWorldJson as canon} from '../tools/world_persistence_reference.mjs';
const check=(v,m)=>{if(!v)throw Error(m);};
const deny=()=>{throw Error('read-only audit');};
export function beginMigratedGameplayAdmission(db,{worldMode,digest,fixture,routeCatalog,owner,newCommandId,assertExclusive,renderPassage=null,expectedEpoch='E1',featureReview=null}){
 check(typeof expectedEpoch==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(expectedEpoch)&&(worldMode==='clock'||expectedEpoch==='E1'),'invalid gameplay epoch');
 const opts={worldMode,digest,fixture,routeCatalog,expectedEpoch,featureReview},identity=previewIdentity(worldMode);
 let closed=false,lease=null,expectedJournal=null,expectedBinding=null,session=null,appendAttempt=null,cleanupAttempt=null;
 let authorityLost=false;
 const exclusive=()=>{if(authorityLost)return false;try{if(typeof assertExclusive==='function'&&assertExclusive()===true)return true;}catch{}authorityLost=true;return false;};
 const active=()=>check(!closed&&exclusive(),'exclusive gameplay host unavailable');
 const tx=(write,fn)=>{
  active();check(!db.inTransaction(),'nested gameplay transaction');db.exec(write?'BEGIN IMMEDIATE':'BEGIN');
  try{const r=fn();active();db.exec('COMMIT');active();return r;}
  catch(e){try{if(db.inTransaction())db.exec('ROLLBACK');}finally{exclusive();}throw e;}
 };
 const gatewayFor=store=>createM1aDemoGateway({store,fixture,routeCatalog,expectedEpoch,...worldMode==='clock'?{npcClock:true,seed:NPC_CLOCK_FIXTURE_SEED}:{},...clockFeatureOptions({worldMode,fixture,expectedEpoch,featureReview})});
 const rows=()=>readMigratedWorldRows(db,opts,TERMINAL_VERSION);
 const terminal=worldRows=>readTerminalIndex(db,opts,worldRows);
 function ownedRow(){
  check(db.get('PRAGMA user_version')?.user_version===TERMINAL_VERSION,'incompatible gameplay database');
  const j=db.get('SELECT generation,revision,owner,bytes FROM preview_pending_v3 WHERE singleton=1');
  check(j&&lease&&j.owner===lease.owner&&j.generation===lease.generation&&lease.worldMode===worldMode&&lease.appId===identity.appId&&lease.seed===identity.seed&&(expectedEpoch==='E1'?!Object.hasOwn(lease,'epoch'):lease.epoch===expectedEpoch)&&Number.isSafeInteger(j.revision)&&j.revision>=0,'stale gameplay lease');
  return j;
 }
 function decode(raw){return createPendingActionJournal({getItemSync:()=>raw,setItemSync:deny,removeItemSync:deny},{worldMode,identity,expectedEpoch}).read();}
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
  read:()=>tx(false,()=>{ownedRow();const s=rows();terminal(s);return s.record.bytes;}),
  compareAndSwap(expected,next){return tx(true,()=>{
   const j=ownedRow(),binding=exactPending(j);
   const s=rows(),prior=s.record;
   check(!terminal(s).byId.has(binding.command_id),'terminal command cannot commit');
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
   const verified=rows().record;
   check(verified.bytes===next&&verified.digest===checksum&&ownedRow().bytes===j.bytes&&ownedRow().revision===j.revision,'gameplay transaction readback mismatch');
   return true;
  });}
 };
 // V3 is an explicit intermediate. Upgrade only an idle unowned journal.
 let journal=null,claimAttempt=null,releaseAttempt=null,admissionError=null,phase='READY';
 function prepareAdmission(){
 active();tx(true,()=>{
  const version=db.get('PRAGMA user_version')?.user_version;
  check(version===3||version===TERMINAL_VERSION,'incompatible gameplay database');
  const s=readMigratedWorldRows(db,opts,version);
  if(version===3){
   const j=db.get('SELECT generation,revision,owner,bytes FROM preview_pending_v3 WHERE singleton=1');
   check(j&&Number.isSafeInteger(j.generation)&&j.generation>=0&&Number.isSafeInteger(j.revision)&&j.revision>=0&&j.owner===null&&j.bytes===null,'migrated host requires recovery before admission');
   initializeTerminalIndex(db,opts,s);
   const after=rows();
   check(canon(after)===canon(s)&&canon(db.get('SELECT generation,revision,owner,bytes FROM preview_pending_v3 WHERE singleton=1'))===canon(j),'terminal migration changed existing state');
  }else terminal(s);
 });

  journal=openFencedPendingJournal(db,{worldMode,format:TERMINAL_VERSION,assertExclusive:exclusive,expectedEpoch});
  const info=journal.inspect();
  check(!info.occupied&&!info.hasPending,'migrated host requires recovery before admission');
  claimAttempt=journal.beginClaim(owner,info.generation);phase='CLAIMING';
 }
 const pendingStore={
  read(){active();const r=journal.read(lease);expectedJournal={revision:r.revision,bytes:r.bytes};expectedBinding=r.snapshot?.pending??null;return r.snapshot;},
  write(snapshot){
   active();check(expectedJournal,'pending store not initialized');
   if(snapshot!==null){
    // Check terminal identity and exact pending bytes within the append transaction.
    const result=tx(true,()=>{
     const j=ownedRow(),s=rows(),root=JSON.parse(s.record.bytes),index=terminal(s),binding=snapshot.pending;
     const proof=index.byId.get(binding.command_id);
     if(proof){
      check(j.bytes===null&&expectedBinding&&matchesTerminalProof(opts,proof,expectedBinding,expectedJournal.bytes)&&canon(binding)===canon(expectedBinding),'terminal command identity reuse');
      return {revision:j.revision,bytes:null};
     }
     check(j.revision===expectedJournal.revision&&j.bytes===expectedJournal.bytes,'pending journal binding changed');
     if(j.bytes!==null){check(canon(decode(j.bytes))===canon(snapshot),'pending snapshot changed');return expectedJournal;}
     check(bindingAtHead(root,binding)&&!root.receipts.some(x=>x.command_id===binding.command_id),'stale or duplicate command allocation');
     check(j.revision<=Number.MAX_SAFE_INTEGER-4,'journal action counter headroom exhausted');
     assertTerminalHeadroom(index);
     let bytes=null;
     createPendingActionJournal({getItemSync:()=>bytes,setItemSync:(_,v)=>{bytes=v;},removeItemSync:()=>{bytes=null;}},{worldMode,identity,expectedEpoch}).write(snapshot);
     check(j.revision<Number.MAX_SAFE_INTEGER-1,'journal counter exhausted');
     appendAttempt=Object.freeze({prior:Object.freeze({revision:j.revision,bytes:j.bytes}),next:Object.freeze({revision:j.revision+1,bytes}),binding:Object.freeze(decode(bytes).pending)});
     const updated=db.run('UPDATE preview_pending_v3 SET revision=?,bytes=? WHERE singleton=1 AND owner=? AND generation=? AND revision=? AND bytes IS NULL',j.revision+1,bytes,j.owner,j.generation,j.revision);
     check(updated.changes===1,'pending append CAS failed');
     const after=ownedRow();check(after.bytes===bytes&&after.revision===j.revision+1,'pending append readback mismatch');
     return {revision:after.revision,bytes:after.bytes};
    });expectedJournal=result;expectedBinding=snapshot.pending;appendAttempt=null;return;
   }
   expectedJournal=tx(true,()=>{
    const j=ownedRow();
    if(j.bytes===null){
     if(j.revision===expectedJournal.revision&&expectedJournal.bytes===null)return expectedJournal;
     check(cleanupAttempt&&expectedJournal.revision===cleanupAttempt.prior.revision&&expectedJournal.bytes===cleanupAttempt.prior.bytes&&j.revision===cleanupAttempt.nextRevision&&j.owner===cleanupAttempt.owner&&j.generation===cleanupAttempt.generation,'journal cleanup stale');
     const binding=decode(cleanupAttempt.prior.bytes).pending,s=rows(),root=JSON.parse(s.record.bytes);
     terminal(s);
     check(canon(binding)===canon(cleanupAttempt.binding)&&validateCommitted(root,binding),'cannot clear unproven pending action');
     return Object.freeze({revision:j.revision,bytes:null});
    }
    const binding=exactPending(j),s=rows(),root=JSON.parse(s.record.bytes);
    terminal(s);
    check(validateCommitted(root,binding),'cannot clear unproven pending action');
    check(j.revision<Number.MAX_SAFE_INTEGER-1,'journal counter exhausted');
    cleanupAttempt=Object.freeze({prior:Object.freeze({...expectedJournal}),nextRevision:j.revision+1,owner:j.owner,generation:j.generation,binding:Object.freeze({...binding})});
    const r=db.run('UPDATE preview_pending_v3 SET revision=?,bytes=NULL WHERE singleton=1 AND owner=? AND generation=? AND revision=? AND bytes=?',j.revision+1,j.owner,j.generation,j.revision,j.bytes);
    check(r.changes===1,'journal cleanup CAS failed');
    const after=ownedRow();check(after.bytes===null&&after.revision===j.revision+1,'journal cleanup readback mismatch');
    return Object.freeze({revision:after.revision,bytes:null});
   });cleanupAttempt=null;
  }
 };
 // Only publish a rejection after durable proof and exact cleanup commit.
 function preflight(command,bindingArgument=null){
  const result=tx(false,()=>{
   const j=ownedRow(),s=rows(),index=terminal(s),proof=index.byId.get(command.command_id);
   if(proof){
    check(j.bytes===null&&expectedBinding&&matchesTerminalProof(opts,proof,expectedBinding,expectedJournal.bytes)&&(!bindingArgument||canon(bindingArgument)===canon(expectedBinding))&&(!command.choice_id||command.choice_id===expectedBinding.choice_id),'terminal command binding mismatch');
    return {rejected:true,revision:j.revision,bytes:null};
   }
   if(j.bytes===null){
    check(expectedJournal.bytes===null&&!bindingArgument&&!command.choice_id,'missing pending command');
    return {rejected:false};
   }
   const attempt=appendAttempt;
   const adopt=attempt!==null&&expectedJournal.revision===attempt.prior.revision&&expectedJournal.bytes===attempt.prior.bytes&&j.revision===attempt.next.revision&&j.bytes===attempt.next.bytes;
   const b=adopt?attempt.binding:exactPending(j);
   check(b.command_id===command.command_id&&(!command.choice_id||command.choice_id===b.choice_id)&&(!bindingArgument||canon(b)===canon(bindingArgument)),'pending command mismatch');
   return {rejected:false,adopt:adopt?attempt:null};
  });
  if(result.adopt){expectedJournal=result.adopt.next;expectedBinding=result.adopt.binding;appendAttempt=null;}
  if(result.rejected)expectedJournal={revision:result.revision,bytes:null};
  return result.rejected;
 }
 function settleRejected(command,bindingArgument=null){
  const next=tx(true,()=>{
   const j=ownedRow(),b=exactPending(j),s=rows(),root=JSON.parse(s.record.bytes);
   check(b.command_id===command.command_id&&(!command.choice_id||command.choice_id===b.choice_id)&&(!bindingArgument||canon(b)===canon(bindingArgument)),'rejection binding mismatch');
   const sameHead=bindingAtHead(root,b);
   const superseded=root.revision>b.actor_visible_revision&&root.receipts[b.actor_visible_revision]?.receipt.start_ms===b.prepared_ms&&root.world_id===b.world_id&&root.world.epoch_id===b.epoch_id&&root.world.player.actor_id===b.actor_id;
   check((sameHead||superseded)&&!root.receipts.some(x=>x.command_id===b.command_id),'unproven terminal rejection');
   appendTerminalRejection(db,opts,s,b,j,sameHead?'same_head_gateway_denial':'proven_superseded');
   check(j.revision<Number.MAX_SAFE_INTEGER-1,'journal counter exhausted');
   const changed=db.run('UPDATE preview_pending_v3 SET revision=?,bytes=NULL WHERE singleton=1 AND owner=? AND generation=? AND revision=? AND bytes=?',j.revision+1,j.owner,j.generation,j.revision,j.bytes);
   check(changed.changes===1,'terminal journal cleanup CAS failed');
   const after=ownedRow();check(after.bytes===null&&after.revision===j.revision+1&&canon(rows())===canon(s),'terminal cleanup changed world or journal');
   terminal(s);return {revision:after.revision,bytes:null};
  });
  expectedJournal=next;return {status:'rejected'};
 }
 const safeId=()=>{
  const id=newCommandId();
  tx(false,()=>{const j=ownedRow(),s=rows(),root=JSON.parse(s.record.bytes),index=terminal(s);
   check(!index.byId.has(id)&&!root.receipts.some(x=>x.command_id===id),'duplicate command identity');
   check(j.bytes===null&&j.revision<=Number.MAX_SAFE_INTEGER-4,'journal action counter headroom exhausted');
   assertTerminalHeadroom(index);
  });
  return id;
 };
 function initializeSession(){
  active();const raw=gatewayFor(store);
  const guarded=async(method,command,binding=null)=>{
   if(preflight(command,binding))return {status:'rejected'};
   const result=await raw[method](binding??command);
   if(result?.status==='rejected'){
    check(Object.keys(result).length===1,'invalid terminal acknowledgement');
    return settleRejected(command,binding);
   }
   return result;
  };
  const gateway={...raw,submit:c=>guarded('submit',c),reconcile:c=>guarded('reconcile',c),reconcilePrepared:b=>guarded('reconcilePrepared',{command_id:b.command_id,choice_id:b.choice_id},b)};
  session=createM1aPlayerSession({gateway,newCommandId:safeId,renderPassage,pendingStore,clockObjectives:worldMode==='clock',expectedEpoch});

 }
 let advancing=false,invoking=0,inFlight=0;
 const guardedLifecycle=fn=>{check(!advancing&&!invoking&&!inFlight,'lease lifecycle busy');advancing=true;try{return fn();}finally{advancing=false;}};
 function resumeLease(attempt,kind){
  try{const result=attempt.resume();active();return result;}
  catch(e){exclusive();const status=attempt.status();if(status==='CONFLICT'||(kind==='release'&&status==='REJECTED'))phase='CONFLICT';else if(kind==='claim'&&status==='REJECTED')phase='REJECTED';throw e;}
 }
 function advanceRelease(){
  active();
  if(!releaseAttempt)releaseAttempt=journal.beginRelease(lease);
  const outcome=resumeLease(releaseAttempt,'release');
  if(outcome.status!=='COMMITTED'){check(outcome.status==='RETRYABLE','invalid lease release result');return Object.freeze({status:'RETRYABLE'});}
  closed=true;
  if(phase==='ADMISSION_CLEANUP'){phase='REJECTED';return Object.freeze({status:phase,error:admissionError});}
  phase='CLOSED';return Object.freeze({status:phase});
 }
 const invoke=(method,...args)=>{
  check(phase==='OPEN'&&!authorityLost,'gameplay host is not open');
  check(!advancing&&!invoking&&(method==='state'||inFlight===0),'lease lifecycle busy');
  invoking++;
  try{
   active();const result=session[method](...args);
   if(result&&typeof result.then==='function'){
    inFlight++;
    return Promise.resolve(result).then(value=>{active();return value;},error=>{exclusive();throw error;}).finally(()=>{inFlight--;});
   }
   active();return result;
  }catch(e){exclusive();throw e;}finally{invoking--;}
 };
 const host=Object.freeze({
  state:()=>invoke('state'),refresh:()=>invoke('refresh'),select:id=>invoke('select',id),cancel:()=>invoke('cancel'),continue:()=>invoke('continue'),move:id=>invoke('move',id),send:id=>invoke('send',id),
  close(){return guardedLifecycle(()=>{
   active();
   if(phase==='OPEN'){const s=session.state();check(!s.busy&&!s.pending,'cannot close unresolved gameplay session');phase='CLOSING_UNRESOLVED';}
   check(phase==='CLOSING_UNRESOLVED','invalid close phase');
   const result=advanceRelease();check(result.status==='CLOSED','lease release retry required');
  });}
 });
 const admission=Object.freeze({status:()=>authorityLost?'QUARANTINED':phase,resume(){return guardedLifecycle(()=>{
  check(['READY','CLAIMING','ADMISSION_CLEANUP'].includes(phase),'inactive admission attempt');active();
  if(phase==='ADMISSION_CLEANUP')return advanceRelease();
  if(phase==='READY')prepareAdmission();
  const outcome=resumeLease(claimAttempt,'claim');
  if(outcome.status!=='COMMITTED'){check(outcome.status==='RETRYABLE','invalid lease claim result');return Object.freeze({status:'RETRYABLE'});}
  lease=outcome.result;
  try{active();initializeSession();active();}
  catch(e){admissionError=e;phase='ADMISSION_CLEANUP';return advanceRelease();}
  phase='OPEN';return Object.freeze({status:phase,host});
 });}});
 return admission;
}

// Compatibility path: callers must retain recovery handle on failure. Prefer begin API.
export function openMigratedGameplayCandidate(db,options){const admission=beginMigratedGameplayAdmission(db,options);try{const result=admission.resume();if(result.status==='OPEN')return result.host;if(result.status==='REJECTED')throw result.error;throw Error('admission retry required');}catch(cause){const error=new Error(cause?.message??String(cause),{cause});Object.defineProperty(error,'admission',{value:admission});throw error;}}
