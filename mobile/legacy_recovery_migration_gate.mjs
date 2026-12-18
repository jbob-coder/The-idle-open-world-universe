// Review-only admission before migration. No automatic retries, schema updates,
// legacy-host retirement mechanism, or app import. See task contract.
import {canonicalWorldJson} from '../tools/world_persistence_reference.mjs';
import {createPendingActionJournal} from './pending_action_journal.mjs';
import {previewIdentity} from './preview_store.mjs';
import {createNarrativePlayerFlow,validateM1aScopedReceipt} from '../tools/narrative_player_flow.mjs';
const require=(ok,message)=>{if(!ok)throw Error(message);};
const sameScope=(v,b)=>v.world_id===b.world_id&&v.epoch_id===b.epoch_id&&v.actor_id===b.actor_id;
const noWrite=()=>{throw Error('legacy decoder is read-only');};
export async function recoverLegacyPendingForMigration({worldMode,store,gateway,journal,assertExclusive,retryUncommitted=false}){
 const identity=previewIdentity(worldMode);
 require(typeof assertExclusive==='function'&&typeof retryUncommitted==='boolean','explicit recovery admission required');
 require(store&&typeof store.read==='function'&&gateway&&['readFrame','submit','reconcile','reconcilePrepared'].every(k=>typeof gateway[k]==='function'),'invalid recovery gateway');
 require(journal&&typeof journal.readRaw==='function'&&typeof journal.compareAndClear==='function','atomic legacy journal port required');
 // This is a trusted host obligation, NOT an implementation of cross-process exclusion.
 const exclusive=()=>require(assertExclusive()===true,'legacy host exclusivity unavailable');
 exclusive();
 const original=journal.readRaw();
 const saved=createPendingActionJournal({getItemSync:()=>original,setItemSync:noWrite,removeItemSync:noWrite},{worldMode,identity}).read();
 const binding=saved?.pending??null;
 const unchanged=()=>{exclusive();require(journal.readRaw()===original,'legacy journal changed during recovery');};
 function checkpoint(){
  exclusive();
  const raw=store.read();
  require(typeof raw==='string'&&raw.length>0,'missing legacy checkpoint');
  const r=JSON.parse(raw);
  require(r.format==='m1a-demo-gateway-v1'&&r.world_id==='M1A-FIX'&&r.seed===identity.seed&&r.world?.epoch_id==='E1'&&r.world?.player?.actor_id==='FIX-P'&&Number.isSafeInteger(r.revision)&&r.revision>=0,'foreign recovery checkpoint');
  require(Array.isArray(r.receipts)&&r.receipts.length===r.revision,'invalid durable recovery history');
  return {raw,revision:r.revision,receipts:r.receipts.map(x=>x.receipt),now:r.world.now_ms};
 }
 let lastFrame=null,lastRaw=null;
 const wrapped={...gateway,readFrame:async()=>{
  unchanged();const prior=checkpoint(),frame=await gateway.readFrame();unchanged();
  require(checkpoint().raw===prior.raw,'world changed during recovery read');
  require(frame?.view&&frame.view.actor_visible_revision===prior.revision&&sameScope(frame.view,{world_id:'M1A-FIX',epoch_id:'E1',actor_id:'FIX-P'}),'foreign recovery frame');
  require(Array.isArray(frame.receipts)&&canonicalWorldJson(frame.receipts)===canonicalWorldJson(prior.receipts)&&frame.view.now_ms===prior.now,'recovery frame does not match durable checkpoint');
  if(binding)require(sameScope(frame.view,binding)&&frame.view.actor_visible_revision>=binding.actor_visible_revision,'invalid recovery scope or head');
  lastFrame=frame;lastRaw=prior.raw;return frame;
 },submit:async command=>{
  unchanged();
  require(retryUncommitted&&binding&&command.command_id===binding.command_id&&command.choice_id===binding.choice_id,'new or automatic recovery submission refused');
  return gateway.submit(command);
 }};
 const flow=createNarrativePlayerFlow({gateway:wrapped,newCommandId:noWrite,saved});
 await flow.refresh(); // actual controller validates historical receipts and cached prepared binding
 if(!binding){
  unchanged();require(checkpoint().raw===lastRaw,'world changed before migration admission');
  return Object.freeze({status:'ready',recovered:'none',checkpoint:lastRaw});
 }
 const proof=async()=>{
  unchanged();const before=checkpoint();
  const result=await gateway.reconcilePrepared(binding);
  unchanged();require(checkpoint().raw===before.raw,'world changed during terminal proof');
  require(result&&['committed','rejected','pending'].includes(result.status),'invalid recovery proof');
  if(result.status==='committed'){
   const receipt=validateM1aScopedReceipt(result.receipt,binding);
   require(before.receipts.some(r=>r.command_id===binding.command_id&&canonicalWorldJson(r)===canonicalWorldJson(receipt)),'terminal proof does not match durable receipt');
   require(receipt.start_ms===binding.prepared_ms&&receipt.resulting_public_head.actor_visible_revision===binding.actor_visible_revision+1,'invalid terminal receipt binding');
  }else require(result.receipt===undefined,'receipt without terminal commit');
  if(result.status==='rejected')require(before.revision>binding.actor_visible_revision&&!before.receipts.some(r=>r.command_id===binding.command_id)&&before.receipts[binding.actor_visible_revision]?.start_ms===binding.prepared_ms,'unproven terminal rejection');
  return result;
 };
 let result=await proof();
 if(result.status==='pending'){
  if(!retryUncommitted)return Object.freeze({status:'blocked',reason:'explicit-retry-required'});
  // Controller permits only the original binding and rejects a stale frame.
  // Gateway CAS remains the sole authoritative world mutation.
  await flow.retryPending();
  result=await proof();
  if(result.status==='pending')return Object.freeze({status:'blocked',reason:'terminal-proof-unavailable'});
 }
 await flow.refresh(); // full authoritative replay again, never regenerate history
 if(result.status==='committed'){
  require(!flow.state().pending&&lastFrame.receipts.some(r=>r.command_id===binding.command_id&&r.receipt_id===result.receipt.receipt_id),'committed recovery not present in frame');
 }else{
  require(lastFrame.view.actor_visible_revision>binding.actor_visible_revision&&!lastFrame.receipts.some(r=>r.command_id===binding.command_id),'superseded recovery not proven');
 }
 unchanged();require(checkpoint().raw===lastRaw,'world changed before journal cleanup');
 // SQL compare-and-delete is mandatory; no blind legacy write(null).
 require(journal.compareAndClear(original)===true,'legacy journal compare-and-clear failed');
 exclusive();require(journal.readRaw()===null,'legacy journal no longer empty');
 require(checkpoint().raw===lastRaw,'world changed after journal cleanup');
 return Object.freeze({status:'ready',recovered:result.status==='committed'?'committed':'superseded',checkpoint:lastRaw});
}
