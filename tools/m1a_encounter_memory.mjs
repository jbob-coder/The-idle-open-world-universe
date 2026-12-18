// Private review-fixture encounter recall. Only call after authoritative receipt
// validation. Existing atomic receipt journal is the sole persisted evidence.
// One fixed visitor and worker, no general recognition or identity disclosure.
export function rememberM1aGreeting(npc,receipt,prior=null){
 if(!['GREET','GREET_AGAIN'].includes(receipt?.source_row_id)||receipt.world_id!==npc.world_id||
    receipt.epoch_id!==npc.epoch_id||npc.actor_id!=='FIX-W'||receipt.actor_id!=='FIX-P'||
    !Number.isSafeInteger(receipt.end_ms)||receipt.end_ms-receipt.start_ms!==5000||
    receipt.start_ms<npc.opening_ms||typeof receipt.receipt_id!=='string'||
    !['completed','refused','failed_actual'].includes(receipt.outcome)||
    (prior&&(prior.world_id!==npc.world_id||prior.epoch_id!==npc.epoch_id||
      prior.recipient_id!==npc.actor_id||prior.acquired_ms>receipt.start_ms||prior.evidence_id===receipt.receipt_id)))
   throw Error('invalid encounter evidence');
 return Object.freeze({world_id:npc.world_id,epoch_id:npc.epoch_id,recipient_id:npc.actor_id,
   evidence_id:receipt.receipt_id,acquired_ms:npc.opening_ms+Math.floor((receipt.end_ms-npc.opening_ms)/5000)*5000,
   visitor:'LOBBY-VISITOR',heard_action:'greeting',outcome:receipt.outcome,
   spoken_reply:receipt.visible_counterparty_response?.text??null});
}
