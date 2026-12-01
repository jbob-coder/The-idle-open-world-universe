import test from 'node:test';
import assert from 'node:assert/strict';
import {auditB2Occupancy as audit} from './b2_occupancy_audit.mjs';
// Deliberately small synthetic diagnostic input; not a valid full save or proof
// of admitted consent. Actual gateway integration is a separate verification.
function fixture(){
 const scope={world_id:'M1A-FIX',epoch_id:'E1'};
 const rows=[['TRAVEL',0,3000,'interrupted'],['RESUME',3000,6000,'completed'],['WAIT',6000,11000,'completed'],['TALK',11000,20000,'completed'],['TALK',20000,25000,'refused']];
 const receipts=rows.map(([source_row_id,start_ms,end_ms,outcome],i)=>({command_id:'C-'+i,receipt:{...scope,actor_id:'FIX-P',receipt_id:'RCPT-C-'+i,source_row_id,start_ms,end_ms,outcome,resulting_public_head:{actor_visible_revision:i+1}}}));
 const work=(key,start_ms,end_ms)=>({causal_event_id:key,activity_id:'ACT-WORK-1',agreement_id:'AGR',start_ms,end_ms,eligible_elapsed_ms:end_ms-start_ms});
 return {format:'m1a-demo-gateway-v1',seed:'M1A-FIXTURE-clock-v1',world_id:scope.world_id,revision:5,receipts,world:{...scope,version:'m1a-clock-review-v1',revision:5,now_ms:25000,
 player:{actor_id:'FIX-P'},npc:{...scope,actor_id:'FIX-W',opening_ms:0,agreement:{id:'AGR'},allocations:[work('FIX-CLOCK-1',0,5000),work('FIX-CLOCK-2',5000,10000),work('FIX-CLOCK-3',10000,15000),work('FIX-CLOCK-5',20000,25000)]},
 npc_clock:{actor_id:'FIX-W',observed_ms:25000,closed_ms:25000}}};
}
test('work/travel coexist, TALK prelude not exclusive, refusal not mutual occupancy',()=>{
 const root=fixture(),before=JSON.stringify(root),p=audit(root);
 assert.equal(p.intervals.length,7);
 const talk=p.intervals.filter(a=>a.kind==='conversation');
 assert.deepEqual(talk,[{kind:'conversation',start_ms:15000,end_ms:20000,actors:['FIX-P','FIX-W'],source_id:'RCPT-C-3'}]);
 assert.equal(p.intervals.filter(a=>a.kind==='work').length,4);
 assert.equal(p.intervals.filter(a=>a.kind==='travel').length,2);
 assert.equal(JSON.stringify(root),before);
 assert.equal(Object.isFrozen(p.intervals),true);
 assert.equal(Object.hasOwn(talk[0],'participants'),false);
});
test('paid work overlapping the accepted conversation is rejected',()=>{
 const root=fixture(),a=root.world.npc.allocations[0];
 root.world.npc.allocations.push({...a,causal_event_id:'FIX-CLOCK-4',start_ms:15000,end_ms:20000});
 assert.throws(()=>audit(root),/overlapping exclusive/);
});
test('reused job ID is fine but duplicate allocation causal event is not',()=>{
 const root=fixture();
 assert.equal(audit(root).intervals.filter(a=>a.kind==='work').length,4);
 root.world.npc.allocations[1].causal_event_id=root.world.npc.allocations[0].causal_event_id;
 assert.throws(()=>audit(root),/duplicate diagnostic/);
});
test('inconsistent head, foreign receipt, unsupported new action and bad interval reject',()=>{
 for(const change of [r=>r.world.now_ms++,r=>r.receipts[0].receipt.epoch_id='E2',r=>r.receipts[2].receipt.source_row_id='UNKNOWN',r=>r.receipts[3].receipt.end_ms--,r=>r.receipts[1].receipt.start_ms++,r=>r.world.npc.allocations[0].eligible_elapsed_ms--]){
  const root=fixture();change(root);assert.throws(()=>audit(root),/invalid|unsupported/);
 }
});
test('legacy and unknown modes are not inferred as clock activity histories',()=>{
 const root=fixture();root.seed='M1A-FIXTURE-v1';assert.throws(()=>audit(root),/clock occupancy/);
});
