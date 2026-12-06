// Synthetic economic acceptance only. No canonical stock, accounts or game activation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openDurableWorldStore} from './durable_world_store.mjs';
import {stageM1aPurchaseCandidate as buy,projectM1aOwnBalanceCandidate as own} from './m1a_purchase_stage_candidate.mjs';
const fresh=()=>({version:'m1a-purchase-stage-review-v2',world_id:'M1A-FIX',epoch_id:'E1',revision:0,now_ms:1000,buyer:{id:'FIX-BUYER',owner_id:'FIX-P',lots:[{id:'FIX-CASH',class:'clean',amount_minor:250,origin_kind:'synthetic_test',origin_event_id:'FIX-ORIGIN'}]},seller:{id:'FIX-SELLER',owner_id:'FIX-SHOP',lots:[]},buyer_location_id:'FIX-STORE',buyer_in_transit:false,offer:{id:'FIX-OFFER',version:1,seller_account_id:'FIX-SELLER',location_id:'FIX-STORE',item_id:'FIX-WATER',unit_price_minor:100,currency:'CR',expires_ms:2000,stock:2,open:true},inventory:[],processed:{}});
const fact=(s,patch={})=>({world_id:s.world_id,epoch_id:s.epoch_id,causal_event_id:'PURCHASE-1',actor_id:s.buyer.owner_id,buyer_account_id:s.buyer.id,seller_account_id:s.seller.id,offer_id:s.offer.id,offer_version:s.offer.version,item_id:s.offer.item_id,quantity:1,quote_unit_price_minor:s.offer.unit_price_minor,quote_currency:s.offer.currency,quote_expires_ms:s.offer.expires_ms,source_lot_id:'FIX-CASH',transfer_lot_id:'LOT-1',expected_subject_revision:s.revision,...patch});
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
test('insufficient funds and duplicate transfer ID deny unchanged',()=>{const s=fresh();s.buyer.lots[0].amount_minor=99;rejects(s,fact(s),/insufficient/);const a=buy(fresh(),fact(fresh())).state;rejects(a,{...next(a),transfer_lot_id:'LOT-1'},/duplicate/);});
test('dirty origin is preserved, not automatically rejected or exposed',()=>{const s=fresh();s.buyer.lots[0].class='dirty';const a=buy(s,fact(s)).state;assert.equal(a.seller.lots[0].class,'dirty');assert.deepEqual(own(a,'FIX-P'),{clean_minor:0,dirty_minor:150});assert.throws(()=>own(a,'FIX-SHOP'),/foreign/);assert.deepEqual(Object.keys(own(a,'FIX-P')).sort(),['clean_minor','dirty_minor']);});
test('unsafe quantities, caller price injection, reserved ID and overflow reject',()=>{const s=fresh();for(const patch of [{quantity:0},{quantity:-1},{quantity:1.5},{unit_price_minor:1},{causal_event_id:'__proto__'}])rejects(s,fact(s,patch),/invalid/);s.offer.unit_price_minor=Number.MAX_SAFE_INTEGER;rejects(s,fact(s,{quantity:2}),/overflow/);});
test('duplicate lots and aliased accounts rejected at stage boundary',()=>{const s=fresh();s.seller.lots.push({...s.buyer.lots[0]});rejects(s,fact(s),/duplicate/);const a=fresh();a.seller.owner_id=a.buyer.owner_id;rejects(a,fact(a),/distinct/);});
test('inventory overflow rejects without movement',()=>{const s=fresh();s.inventory.push({item_id:'FIX-WATER',quantity:Number.MAX_SAFE_INTEGER});rejects(s,fact(s),/overflow/);});
test('same-version price or expiry drift rejects prepared quote unchanged',()=>{const s=fresh(),f=fact(s);s.offer.unit_price_minor=200;rejects(s,f,/quote terms changed/);s.offer.unit_price_minor=100;s.offer.expires_ms=3000;rejects(s,f,/quote terms changed/);});
test('quote expires at exact fictional boundary; one millisecond earlier accepted',()=>{const s=fresh(),f=fact(s);s.now_ms=1999;assert.equal(buy(s,f).state.inventory[0].quantity,1);s.now_ms=2000;rejects(s,f,/quote expired/);s.now_ms=2001;rejects(s,f,/quote expired/);});
test('quote currency and price are mandatory, validated and fingerprinted',()=>{const s=fresh(),f=fact(s);for(const patch of [{quote_currency:'DCR'},{quote_unit_price_minor:0},{quote_unit_price_minor:1.5},{quote_expires_ms:-1}])rejects(s,{...f,...patch},/invalid/);const missing={...f};delete missing.quote_unit_price_minor;rejects(s,missing,/invalid/);rejects(s,{...f,quote_unit_price_minor:1},/quote terms changed/);});
test('legitimate later offer revision or expiry does not invalidate exact retry',()=>{const s=fresh(),f=fact(s),a=buy(s,f).state;a.offer.version=2;a.offer.unit_price_minor=200;a.now_ms=3000;assert.deepEqual(buy(a,f),{state:a,replayed:true});rejects(a,{...f,quote_unit_price_minor:200},/divergent/);rejects(a,{...f,quote_expires_ms:4000},/divergent/);});
test('old review v1 snapshot fails closed without implicit conversion',()=>{const s=fresh(),f=fact(s);s.version='m1a-purchase-stage-review-v1';rejects(s,f,/invalid purchase snapshot/);});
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
