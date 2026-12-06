// Test-only M1 economy composition using the existing reference SQLite store.
// Not the active mobile host, a new persistence format, or an approved pay schedule.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openDurableWorldStore} from './durable_world_store.mjs';
import {openM1aNpc,stageM1aWork,stageM1aPayment} from './npc_life_m1a.mjs';
import {stageM1aPurchaseCandidate as buy,projectM1aOwnBalanceCandidate as own,stageM1aPurchaseWithOwnEffectCandidate as stageEffect} from './m1a_purchase_stage_candidate.mjs';
const pins={
  'tools/m1a_purchase_stage_candidate.mjs':'844a966d094a334f993f4f99849517261005ef36',
  'tools/durable_world_store.mjs':'0e1d09c8ecc9a293725544f16abeccc58c1c1389',
  'tools/npc_life_m1a.mjs':'e43a8b3ee18beb79639627a0e54bd164d10f8606',
  'data/npcs/m1a_synthetic.json':'b26c80dc296bbb6821b511a49d97a2e076ad08e5'
};
for(const [path,sha] of Object.entries(pins)){
  const b=readFileSync(new URL('../'+path,import.meta.url));
  assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,path);
}
const fixture=JSON.parse(readFileSync(new URL('../data/npcs/m1a_synthetic.json',import.meta.url),'utf8'));
const opening=63924365100000;
const identity={world_id:'M1A-FIX',seed:'economy-durable-test-only'};
const fresh=()=>openM1aNpc(fixture,{world_id:identity.world_id,epoch_id:'E1',region_id:'FIX-REGION',reservation_id:'FIX-RESERVATION',generation_version:'g1',opening_key:fixture.opening_key,opening_ms:opening,opening_event_id:'FIX-OPEN-ENDOW'});
// Outer revision counts committed test records, not domain events. Both facts
// are staged on copies and published together using the existing CAS primitive.
const record=(revision,npc)=>JSON.stringify({format:'world-reference-v1',...identity,revision,npc});
const work=(s,event,start,end)=>({world_id:s.world_id,epoch_id:s.epoch_id,causal_event_id:event,activity_id:'ACT-WORK-1',actor_id:s.actor_id,agreement_id:s.agreement.id,agreement_version:s.agreement.version,employer_entity_id:s.agreement.employer_entity_id,employer_account_id:s.agreement.employer_account_id,worksite_id:s.agreement.worksite_id,start_ms:start,end_ms:end,eligible_elapsed_ms:end-start,authorization_evidence_id:s.agreement.accepted_event_id,task_evidence_id:s.agreement.task_id,expected_subject_revision:s.revision});
const pay=(s,event,amount)=>({world_id:s.world_id,epoch_id:s.epoch_id,causal_event_id:event,actor_id:s.actor_id,agreement_id:s.agreement.id,employer_account_id:s.accounts.employer.id,worker_account_id:s.accounts.worker.id,source_lot_id:'FIX-LOT-ORG-OPEN',transfer_lot_id:'LOT-'+event,amount_minor:amount,expected_subject_revision:s.revision});
const balance=s=>s.accounts.worker.lots.reduce((n,l)=>n+l.amount_minor,0);
function stage(s,start,end,event,limit){
  const wf=work(s,'WORK-'+event,start,end),earned=stageM1aWork(s,wf).state;
  const amount=Math.min(earned.agreement.payable_minor,earned.accounts.employer.lots[0].amount_minor,limit);
  const pf=amount?pay(earned,'PAY-'+event,amount):null;
  return {state:pf?stageM1aPayment(earned,pf).state:earned,wf,pf};
}
function setup(t){
  const dir=mkdtempSync(join(tmpdir(),'godseed-economy-candidate-')),path=join(dir,'world.db');
  const handles=[];
  t.after(()=>{for(const h of handles)h.close();rmSync(dir,{recursive:true,force:true});});
  const open=(mode='open')=>{const h=openDurableWorldStore(path,{mode,identity});handles.push(h);return h;};
  const s=open('create'),initial=record(0,fresh());assert.equal(s.compareAndSwap(null,initial),true);
  return {s,open,initial};
}
const committed=(s,expected,revision,state)=>{const next=record(revision,state);assert.equal(s.compareAndSwap(expected,next),true);return next;};
const reconcile=s=>{assert.equal(s.agreement.earned_minor,s.agreement.paid_minor+s.agreement.payable_minor);assert.equal(balance(s)+s.accounts.employer.lots[0].amount_minor,100);};
test('same CAS publishes work and salary, survives normal close/reopen',t=>{
  const {s,open,initial}=setup(t),p=stage(fresh(),opening,opening+60000,'1',20);
  assert.equal(s.read(),initial);const bytes=committed(s,initial,1,p.state);s.close();const r=open();
  assert.equal(r.read(),bytes);const n=JSON.parse(r.read()).npc;assert.equal(n.revision,2);assert.equal(balance(n),20);assert.equal(n.agreement.payable_minor,10);reconcile(n);
  assert.equal(n.accounts.worker.lots[0].source_lot_id,'FIX-LOT-ORG-OPEN');assert.equal(n.accounts.worker.lots[0].origin_event_id,'FIX-OPEN-ENDOW');
});
test('second connection cannot publish competing payroll from stale bytes',t=>{
  const {s,open,initial}=setup(t),other=open();assert.equal(other.read(),initial);
  const a=stage(fresh(),opening,opening+60000,'A',20),b=stage(fresh(),opening,opening+60000,'B',30);
  const bytes=committed(s,initial,1,a.state);assert.equal(other.compareAndSwap(initial,record(1,b.state)),false);
  assert.equal(other.read(),bytes);assert.equal(JSON.parse(other.read()).npc.settlements.length,1);
});
test('staged work plus invalid payment never publishes half a transaction',t=>{
  const {s,initial}=setup(t),earned=stageM1aWork(fresh(),work(fresh(),'WORK-1',opening,opening+60000)).state;
  assert.throws(()=>stageM1aPayment(earned,pay(earned,'PAY-1',31)),/settlement authority/);
  assert.equal(s.read(),initial);assert.equal(JSON.parse(s.read()).npc.allocations.length,0);
});
test('nonsequential CAS rolls back both domain effects',t=>{
  const {s,initial}=setup(t),p=stage(fresh(),opening,opening+60000,'1',20);
  assert.throws(()=>s.compareAndSwap(initial,record(2,p.state)),/nonsequential/);
  assert.equal(s.read(),initial);committed(s,initial,1,p.state);
});
test('committed but unacknowledged test command recovers without duplicate payment',t=>{
  const {s,open,initial}=setup(t),p=stage(fresh(),opening,opening+60000,'1',20);
  const bytes=committed(s,initial,1,p.state);s.close();const r=open(),recovered=JSON.parse(r.read()).npc;
  // Simulate a caller that did not observe the successful commit result.
  const w=stageM1aWork(recovered,p.wf),payment=stageM1aPayment(w.state,p.pf);
  assert.equal(w.replayed,true);assert.equal(payment.replayed,true);assert.deepEqual(payment.state,recovered);assert.equal(r.read(),bytes);
  assert.throws(()=>stageM1aPayment(recovered,{...p.pf,amount_minor:21}),/divergent/);assert.equal(r.read(),bytes);
});
test('reopen with exhausted payroll retains debt and no invented money',t=>{
  const {s,open,initial}=setup(t),a=stage(fresh(),opening,opening+240000,'1',100);
  const bytes=committed(s,initial,1,a.state);s.close();const r=open(),n=JSON.parse(r.read()).npc;
  const b=stage(n,opening+240000,opening+300000,'2',100);assert.equal(b.pf,null);committed(r,bytes,2,b.state);
  r.close();const final=JSON.parse(open().read()).npc;assert.equal(final.agreement.earned_minor,150);assert.equal(final.agreement.paid_minor,100);assert.equal(final.agreement.payable_minor,50);assert.equal(final.settlements.length,1);reconcile(final);
});
test('split work with fractional carry matches continuous work after reopening',t=>{
  const {s,open,initial}=setup(t),a=stage(fresh(),opening,opening+3000,'1',0),bytes=committed(s,initial,1,a.state);
  s.close();const r=open(),b=stage(JSON.parse(r.read()).npc,opening+3000,opening+9000,'2',100);
  committed(r,bytes,2,b.state);const n=JSON.parse(r.read()).npc,c=stage(fresh(),opening,opening+9000,'C',100).state;
  for(const k of ['earned_minor','paid_minor','payable_minor','carry_numerator'])assert.equal(n.agreement[k],c.agreement[k]);reconcile(n);
});
// A disposable composition fixture, not a world-account registry or a save format.
// Keep only the NPC's worker account in the record; the shop buyer is a projection.
test('two real wage deposits fund one durable purchase and historical evidence survives later wages',t=>{
  const {s,open,initial}=setup(t);
  const a=stage(fresh(),opening,opening+60000,'1',100),first=committed(s,initial,1,a.state);
  s.close();const r=open();
  const b=stage(JSON.parse(r.read()).npc,opening+60000,opening+120000,'2',100),second=committed(r,first,2,b.state);
  const n=JSON.parse(r.read()).npc;assert.equal(balance(n),60);
  const shop={version:'m1a-purchase-stage-review-v3',world_id:n.world_id,epoch_id:n.epoch_id,revision:0,now_ms:opening+120000,
    buyer:n.accounts.worker,seller:{id:'FIX-SELLER',owner_id:'FIX-SHOP',lots:[]},buyer_location_id:n.location_id,buyer_in_transit:false,
    offer:{id:'FIX-OFFER',version:1,seller_account_id:'FIX-SELLER',location_id:n.location_id,item_id:'FIX-ITEM',unit_price_minor:40,currency:'CR',expires_ms:opening+600000,stock:3,open:true},inventory:[],processed:{}};
  const fact={world_id:n.world_id,epoch_id:n.epoch_id,causal_event_id:'BUY-1',actor_id:n.actor_id,buyer_account_id:n.accounts.worker.id,seller_account_id:shop.seller.id,offer_id:shop.offer.id,offer_version:1,item_id:shop.offer.item_id,quantity:1,quote_unit_price_minor:40,quote_currency:'CR',quote_expires_ms:shop.offer.expires_ms,expected_subject_revision:0,
    funding:[{source_lot_id:'LOT-PAY-1',transfer_lot_id:'SALE-1',amount_minor:30},{source_lot_id:'LOT-PAY-2',transfer_lot_id:'SALE-2',amount_minor:10}]};
  const invalid={...fact,funding:[{...fact.funding[0],amount_minor:9},{...fact.funding[1],amount_minor:31}]};
  assert.throws(()=>buy(shop,invalid),/insufficient/);assert.equal(r.read(),second);
  const staged=stageEffect(shop,fact),{buyer,...shopRecord}=staged.state;
  const purchaseReceipt={causal_event_id:fact.causal_event_id,own_effect:staged.own_effect};
  assert.deepEqual(purchaseReceipt.own_effect,{kind:'purchase',item_id:'FIX-ITEM',quantity:1,currency:'CR',unit_price_minor:40,clean_spent_minor:40,dirty_spent_minor:0});
  const after={...n,accounts:{...n.accounts,worker:buyer}};
  const pack=(revision,npc,purchase,purchase_receipt)=>JSON.stringify({format:'world-reference-v1',...identity,revision,npc,purchase,purchase_receipt});
  const third=pack(3,after,shopRecord,purchaseReceipt),other=open();assert.equal(other.read(),second);
  assert.equal(r.compareAndSwap(second,third),true);assert.equal(other.compareAndSwap(second,third),false);
  r.close();other.close();const recovered=open(),saved=JSON.parse(recovered.read());
  assert.equal(recovered.read(),third);assert.equal(Object.hasOwn(saved.purchase,'buyer'),false);
  const projection={...saved.purchase,buyer:saved.npc.accounts.worker};
  assert.deepEqual(own(projection,n.actor_id),{clean_minor:20,dirty_minor:0});
  assert.equal(saved.purchase.offer.stock,2);assert.equal(saved.purchase.inventory[0].quantity,1);
  assert.deepEqual(stageEffect(projection,fact),{state:projection,replayed:true,own_effect:null});
  assert.deepEqual(saved.purchase_receipt,purchaseReceipt);
  // Reconstruct the historical before-state from the fixed admitted opening and
  // the actual ordered wage facts, not from the current (later) wallet balance.
  const beforePurchase=()=>{
    const one=stageM1aPayment(stageM1aWork(fresh(),a.wf).state,a.pf).state;
    return stageM1aPayment(stageM1aWork(one,b.wf).state,b.pf).state;
  };
  const verifyReceipt=record=>{
    const replay=stageEffect({...shop,buyer:beforePurchase().accounts.worker},fact);
    assert.deepEqual(record.purchase_receipt,{causal_event_id:fact.causal_event_id,own_effect:replay.own_effect});
    const {buyer,...history}=replay.state;assert.deepEqual(record.purchase,history);
    return replay;
  };
  assert.deepEqual(verifyReceipt(saved).state.buyer,saved.npc.accounts.worker);
  // Work/pay again from the one current worker account, not the old payroll copy.
  const c=stage(saved.npc,opening+120000,opening+180000,'3',100);
  const fourth=pack(4,c.state,saved.purchase,saved.purchase_receipt);assert.equal(recovered.compareAndSwap(third,fourth),true);
  recovered.close();const last=open(),final=JSON.parse(last.read());
  const accounts=[final.npc.accounts.employer,final.npc.accounts.worker,final.purchase.seller];
  const lots=accounts.flatMap(a=>a.lots);assert.equal(new Set(lots.map(l=>l.id)).size,lots.length);
  assert.equal(lots.reduce((sum,l)=>sum+l.amount_minor,0),100);
  assert.equal(final.npc.agreement.paid_minor,90);assert.equal(balance(final.npc),50);
  assert.equal(final.purchase.seller.lots.reduce((sum,l)=>sum+l.amount_minor,0),40);
  assert.equal(final.npc.accounts.employer.lots[0].amount_minor,10);
  const current={...final.purchase,buyer:final.npc.accounts.worker};
  assert.deepEqual(stageEffect(current,fact),{state:current,replayed:true,own_effect:null});
  assert.deepEqual(final.purchase_receipt,purchaseReceipt);
  const historical=verifyReceipt(final);
  assert.deepEqual(historical.own_effect,purchaseReceipt.own_effect);
  assert.deepEqual(stageM1aPayment(stageM1aWork({...after,accounts:{...after.accounts,worker:historical.state.buyer}},c.wf).state,c.pf).state,final.npc);
  const forged=JSON.parse(last.read());forged.purchase_receipt.own_effect.clean_spent_minor=39;forged.purchase_receipt.own_effect.dirty_spent_minor=1;
  assert.throws(()=>verifyReceipt(forged)); // Same total, incorrect provenance classification.
  const missing=JSON.parse(last.read());delete missing.purchase_receipt;
  assert.throws(()=>verifyReceipt(missing));
  assert.equal(last.read(),fourth);
});
