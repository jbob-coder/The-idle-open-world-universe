// Synthetic economic acceptance only. No canonical stock, accounts or game activation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openDurableWorldStore} from './durable_world_store.mjs';
import {stageM1aPurchaseCandidate as buy,projectM1aOwnBalanceCandidate as own,stageM1aPurchaseWithOwnEffectCandidate as stageEffect} from './m1a_purchase_stage_candidate.mjs';
const fresh=()=>({version:'m1a-purchase-stage-review-v3',world_id:'M1A-FIX',epoch_id:'E1',revision:0,now_ms:1000,buyer:{id:'FIX-BUYER',owner_id:'FIX-P',lots:[{id:'FIX-CASH',class:'clean',amount_minor:250,origin_kind:'synthetic_test',origin_event_id:'FIX-ORIGIN'}]},seller:{id:'FIX-SELLER',owner_id:'FIX-SHOP',lots:[]},buyer_location_id:'FIX-STORE',buyer_in_transit:false,offer:{id:'FIX-OFFER',version:1,seller_account_id:'FIX-SELLER',location_id:'FIX-STORE',item_id:'FIX-WATER',unit_price_minor:100,currency:'CR',expires_ms:2000,stock:2,open:true},inventory:[],processed:{}});
const fact=(s,{source_lot_id='FIX-CASH',transfer_lot_id='LOT-1',...patch}={})=>({world_id:s.world_id,epoch_id:s.epoch_id,causal_event_id:'PURCHASE-1',actor_id:s.buyer.owner_id,buyer_account_id:s.buyer.id,seller_account_id:s.seller.id,offer_id:s.offer.id,offer_version:s.offer.version,item_id:s.offer.item_id,quantity:1,quote_unit_price_minor:s.offer.unit_price_minor,quote_currency:s.offer.currency,quote_expires_ms:s.offer.expires_ms,funding:[{source_lot_id,transfer_lot_id,amount_minor:Math.min(Number.MAX_SAFE_INTEGER,(patch.quantity??1)*s.offer.unit_price_minor)}],expected_subject_revision:s.revision,...patch});
const next=(s)=>fact(s,{causal_event_id:'PURCHASE-2',transfer_lot_id:'LOT-2'});
const funds=s=>[s.buyer,s.seller].flatMap(a=>a.lots).reduce((n,l)=>n+l.amount_minor,0);
function rejects(s,f,pattern){const before=JSON.stringify(s);assert.throws(()=>buy(s,f),pattern);assert.equal(JSON.stringify(s),before);}
test('atomic purchase consumes stock and transfers exact funds and inventory',()=>{
  const s=fresh(),r=buy(s,fact(s));assert.equal(r.replayed,false);assert.equal(r.state.offer.stock,1);assert.deepEqual(r.state.inventory,[{item_id:'FIX-WATER',quantity:1}]);assert.deepEqual(own(r.state,'FIX-P'),{clean_minor:150,dirty_minor:0});assert.equal(funds(r.state),250);assert.equal(s.offer.stock,2);assert.equal(s.inventory.length,0);
  assert.deepEqual(r.state.seller.lots[0],{id:'LOT-1',class:'clean',amount_minor:100,origin_kind:'synthetic_test',origin_event_id:'FIX-ORIGIN',source_lot_id:'FIX-CASH',transfer_event_id:'PURCHASE-1'});
});
test('multiple units use offer price and one stock movement',()=>{const s=fresh(),r=buy(s,fact(s,{quantity:2})).state;assert.equal(r.offer.stock,0);assert.equal(r.inventory[0].quantity,2);assert.equal(own(r,'FIX-P').clean_minor,50);assert.equal(funds(r),250);});
test('exact retry after later purchase is inert; divergent reuse rejected',()=>{const s=fresh(),f=fact(s),a=buy(s,f).state,b=buy(a,next(a)).state;assert.deepEqual(buy(b,f),{state:b,replayed:true});rejects(b,{...f,quantity:2},/divergent/);});
test('invalid actor, epoch, accounts and world cannot purchase',()=>{const s=fresh();for(const patch of [{actor_id:'OTHER'},{epoch_id:'E2'},{world_id:'OTHER'},{buyer_account_id:'OTHER'},{seller_account_id:'OTHER'}])rejects(s,fact(s,patch),/foreign/);});
test('stale quote and revision or wrong item rejected',()=>{const s=fresh();for(const patch of [{offer_id:'OTHER'},{offer_version:2},{expected_subject_revision:1},{item_id:'OTHER'}])rejects(s,fact(s,patch),/stale/);});
test('closed store, wrong location, travel and out of stock deny unchanged',()=>{for(const change of [s=>s.offer.open=false,s=>s.buyer_location_id='OTHER',s=>s.buyer_in_transit=true,s=>s.offer.stock=0]){const s=fresh();change(s);rejects(s,fact(s),/unavailable/);}});
test('insufficient funds and duplicate transfer ID deny unchanged',()=>{const s=fresh();s.buyer.lots[0].amount_minor=99;rejects(s,fact(s),/insufficient/);const a=buy(fresh(),fact(fresh())).state;rejects(a,fact(a,{causal_event_id:'PURCHASE-2',transfer_lot_id:'LOT-1'}),/duplicate/);});
test('dirty origin is preserved, not automatically rejected or exposed',()=>{const s=fresh();s.buyer.lots[0].class='dirty';const a=buy(s,fact(s)).state;assert.equal(a.seller.lots[0].class,'dirty');assert.deepEqual(own(a,'FIX-P'),{clean_minor:0,dirty_minor:150});assert.throws(()=>own(a,'FIX-SHOP'),/foreign/);assert.deepEqual(Object.keys(own(a,'FIX-P')).sort(),['clean_minor','dirty_minor']);});
test('unsafe quantities, caller price injection, reserved ID and overflow reject',()=>{const s=fresh();for(const patch of [{quantity:0},{quantity:-1},{quantity:1.5},{unit_price_minor:1},{causal_event_id:'__proto__'}])rejects(s,fact(s,patch),/invalid/);s.offer.unit_price_minor=Number.MAX_SAFE_INTEGER;rejects(s,fact(s,{quantity:2}),/overflow/);});
test('duplicate lots and aliased accounts rejected at stage boundary',()=>{const s=fresh();s.seller.lots.push({...s.buyer.lots[0]});rejects(s,fact(s),/duplicate/);const a=fresh();a.seller.owner_id=a.buyer.owner_id;rejects(a,fact(a),/distinct/);});
test('inventory overflow rejects without movement',()=>{const s=fresh();s.inventory.push({item_id:'FIX-WATER',quantity:Number.MAX_SAFE_INTEGER});rejects(s,fact(s),/overflow/);});
test('same-version price or expiry drift rejects prepared quote unchanged',()=>{const s=fresh(),f=fact(s);s.offer.unit_price_minor=200;rejects(s,f,/quote terms changed/);s.offer.unit_price_minor=100;s.offer.expires_ms=3000;rejects(s,f,/quote terms changed/);});
test('quote expires at exact fictional boundary; one millisecond earlier accepted',()=>{const s=fresh(),f=fact(s);s.now_ms=1999;assert.equal(buy(s,f).state.inventory[0].quantity,1);s.now_ms=2000;rejects(s,f,/quote expired/);s.now_ms=2001;rejects(s,f,/quote expired/);});
test('quote currency and price are mandatory, validated and fingerprinted',()=>{const s=fresh(),f=fact(s);for(const patch of [{quote_currency:'DCR'},{quote_unit_price_minor:0},{quote_unit_price_minor:1.5},{quote_expires_ms:-1}])rejects(s,{...f,...patch},/invalid/);const missing={...f};delete missing.quote_unit_price_minor;rejects(s,missing,/invalid/);rejects(s,{...f,quote_unit_price_minor:1},/quote terms changed/);});
test('legitimate later offer revision or expiry does not invalidate exact retry',()=>{const s=fresh(),f=fact(s),a=buy(s,f).state;a.offer.version=2;a.offer.unit_price_minor=200;a.now_ms=3000;assert.deepEqual(buy(a,f),{state:a,replayed:true});rejects(a,{...f,quote_unit_price_minor:200},/divergent/);rejects(a,{...f,quote_expires_ms:4000},/divergent/);});
test('old review v1 snapshot fails closed without implicit conversion',()=>{const s=fresh(),f=fact(s);s.version='m1a-purchase-stage-review-v1';rejects(s,f,/invalid purchase snapshot/);});
const split=()=>{const s=fresh();s.buyer.lots[0].amount_minor=60;s.buyer.lots.push({...s.buyer.lots[0],id:'SECOND',class:'dirty',amount_minor:70,origin_event_id:'OTHER-ORIGIN'});return s;};
const allocation=[{source_lot_id:'FIX-CASH',transfer_lot_id:'LOT-A',amount_minor:60},{source_lot_id:'SECOND',transfer_lot_id:'LOT-B',amount_minor:40}];
test('multi-lot purchase preserves each provenance and consumes stock once',()=>{const s=split(),f=fact(s,{funding:allocation}),r=buy(s,f).state;assert.equal(r.offer.stock,1);assert.equal(r.inventory[0].quantity,1);assert.equal(r.revision,1);assert.equal(funds(r),130);assert.deepEqual(own(r,'FIX-P'),{clean_minor:0,dirty_minor:30});assert.deepEqual(r.seller.lots.map(l=>[l.class,l.amount_minor,l.origin_event_id,l.source_lot_id]),[['clean',60,'FIX-ORIGIN','FIX-CASH'],['dirty',40,'OTHER-ORIGIN','SECOND']]);});
test('duplicate source or destination, foreign source, existing destination deny whole purchase',()=>{const s=split();for(const funding of [[allocation[0],{...allocation[1],source_lot_id:'FIX-CASH'}],[allocation[0],{...allocation[1],transfer_lot_id:'LOT-A'}]])rejects(s,fact(s,{funding}),/duplicate/);for(const funding of [[allocation[0],{...allocation[1],source_lot_id:'OTHER'}],[allocation[0],{...allocation[1],transfer_lot_id:'FIX-CASH'}],[allocation[0],{...allocation[1],amount_minor:71},]])rejects(s,fact(s,{funding}),/insufficient|duplicate|funding total/);});
test('underfunded, overfunded and malformed allocation fail unchanged',()=>{const s=split();for(const amount of [39,41])rejects(s,fact(s,{funding:[allocation[0],{...allocation[1],amount_minor:amount}]}),/funding total/);for(const funding of [[],[...allocation,{...allocation[0],amount_minor:0}],[{...allocation[0],amount_minor:-1}],[{...allocation[0],amount_minor:1.5}],[{...allocation[0],extra:1}],Array(33).fill(allocation[0]),Array(2)])rejects(s,fact(s,{funding}),/invalid/);});
test('insufficient individual lot fails even with exact total and adequate aggregate funds',()=>{const s=split();rejects(s,fact(s,{funding:[{...allocation[0],amount_minor:61},{...allocation[1],amount_minor:39}]}),/insufficient/);});
test('ordered allocation fingerprint permits key reorder but denies changed allocation or order',()=>{const s=split(),f=fact(s,{funding:allocation}),a=buy(s,f).state;assert.deepEqual(buy(a,{...f,funding:allocation.map(p=>({amount_minor:p.amount_minor,transfer_lot_id:p.transfer_lot_id,source_lot_id:p.source_lot_id}))}),{state:a,replayed:true});rejects(a,{...f,funding:[...allocation].reverse()},/divergent/);rejects(a,{...f,funding:[{...allocation[0],amount_minor:59},{...allocation[1],amount_minor:41}]},/divergent/);});
test('v2 snapshot and old single-lot fact fail closed',()=>{const s=fresh(),f=fact(s);rejects({...s,version:'m1a-purchase-stage-review-v2'},f,/invalid purchase snapshot/);const old={...f,source_lot_id:'FIX-CASH',transfer_lot_id:'LOT-1'};delete old.funding;rejects(s,old,/invalid purchase fact/);});
test('real reference SQLite CAS, stale competing purchase, reopen and inert retry',t=>{
 const dir=mkdtempSync(join(tmpdir(),'godseed-purchase-review-')),path=join(dir,'world.db'),identity={world_id:'M1A-FIX',seed:'purchase-test-only'},handles=[];
 t.after(()=>{for(const h of handles)h.close();rmSync(dir,{recursive:true,force:true});});
 const open=(mode='open')=>{const h=openDurableWorldStore(path,{mode,identity});handles.push(h);return h;};
 const bytes=s=>JSON.stringify({format:'world-reference-v1',...identity,revision:s.revision,purchase:s});
 const s=fresh(),f=fact(s),store=open('create'),initial=bytes(s);assert.equal(store.compareAndSwap(null,initial),true);const other=open();assert.equal(other.read(),initial);
 const a=buy(s,f).state,b=buy(s,fact(s,{quantity:2,causal_event_id:'OTHER',transfer_lot_id:'OTHER-LOT'})).state;
 assert.equal(store.compareAndSwap(initial,bytes(a)),true);assert.equal(other.compareAndSwap(initial,bytes(b)),false);store.close();other.close();
 const recovered=open(),state=JSON.parse(recovered.read()).purchase;assert.deepEqual(state,a);assert.deepEqual(buy(state,f),{state:a,replayed:true});assert.equal(recovered.read(),bytes(a));
});
test('public purchase effect is derived from the actual staged mixed payment',()=>{
 const s=split(),f=fact(s,{funding:allocation}),before=JSON.stringify(s),r=stageEffect(s,f);
 assert.deepEqual(r.state,buy(s,f).state);assert.equal(JSON.stringify(s),before);
 assert.deepEqual(r.own_effect,{kind:'purchase',item_id:'FIX-WATER',quantity:1,currency:'CR',unit_price_minor:100,clean_spent_minor:60,dirty_spent_minor:40});
 assert.equal(Object.isFrozen(r.own_effect),true);
 assert.deepEqual(own(r.state,'FIX-P'),{clean_minor:0,dirty_minor:30});
});
test('effect reports the inventory delta not prior inventory or remaining stock',()=>{
 const s=fresh();s.inventory=[{item_id:'FIX-WATER',quantity:7},{item_id:'OTHER',quantity:9}];
 const r=stageEffect(s,fact(s,{quantity:2}));assert.equal(r.own_effect.quantity,2);assert.equal(r.own_effect.clean_spent_minor,200);assert.equal(r.own_effect.dirty_spent_minor,0);
 assert.deepEqual(r.state.inventory,[{item_id:'FIX-WATER',quantity:9},{item_id:'OTHER',quantity:9}]);assert.equal(r.state.offer.stock,0);
});
test('exact retry after expiry and legitimate consumption emits no new purchase effect',()=>{
 const s=fresh(),f=fact(s),r=stageEffect(s,f);r.state.inventory=[];r.state.now_ms=3000;r.state.offer.unit_price_minor=200;r.state.offer.version=2;
 assert.deepEqual(stageEffect(r.state,f),{state:r.state,replayed:true,own_effect:null});
 assert.throws(()=>stageEffect(r.state,{...f,quantity:2}),/divergent/);
});
test('invalid or injected public effect cannot bypass economic stage',()=>{
 const s=split(),f=fact(s,{funding:allocation}),before=JSON.stringify(s);
 for(const patch of [{own_effect:{clean_spent_minor:50,dirty_spent_minor:50}},{clean_spent_minor:50},{actor_id:'OTHER'},{funding:[{...allocation[0],amount_minor:61},{...allocation[1],amount_minor:39}]}])assert.throws(()=>stageEffect(s,{...f,...patch}));
 assert.equal(JSON.stringify(s),before);assert.throws(()=>stageEffect({...s,now_ms:2000},f),/quote expired/);
});
test('native CAS publishes staged effect with its state once; conflict and reopen do not reissue',t=>{
 const dir=mkdtempSync(join(tmpdir(),'godseed-effect-review-')),path=join(dir,'world.db'),identity={world_id:'M1A-FIX',seed:'effect-test-only'},handles=[];
 t.after(()=>{for(const h of handles)h.close();rmSync(dir,{recursive:true,force:true});});
 const open=(mode='open')=>{const h=openDurableWorldStore(path,{mode,identity});handles.push(h);return h;};
 const bytes=(s,effect)=>JSON.stringify({format:'world-reference-v1',...identity,revision:s.revision,purchase:s,own_effect:effect});
 const s=split(),f=fact(s,{funding:allocation}),store=open('create'),initial=bytes(s,null);assert.equal(store.compareAndSwap(null,initial),true);
 const other=open(),a=stageEffect(s,f),b=stageEffect(s,fact(s,{causal_event_id:'OTHER',funding:allocation.map((p,i)=>({...p,transfer_lot_id:'OTHER-'+i}))}));
 const committed=bytes(a.state,a.own_effect);assert.equal(store.compareAndSwap(initial,committed),true);assert.equal(other.compareAndSwap(initial,bytes(b.state,b.own_effect)),false);
 store.close();other.close();const recovered=open(),saved=JSON.parse(recovered.read());assert.deepEqual(saved.own_effect,a.own_effect);
 assert.deepEqual(stageEffect(saved.purchase,f),{state:saved.purchase,replayed:true,own_effect:null});assert.equal(recovered.read(),committed);
});
